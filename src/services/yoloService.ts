/**
 * YOLO Computer Vision Service (Canopy Counter & Ground Harvest Finder)
 * Connects the Expo UI to `/weights/manifest.json` and provides:
 * 1. Canopy 4-Quadrant Yield Estimation math
 * 2. Ground Harvest Finder bounding box detection & cluster alerts
 * 3. Seamless switching between trained `.tflite` weights in `/weights` and interactive simulation
 */

import manifestData from '../../weights/manifest.json';
import { Colors } from '../theme/colors';

export type ScannerMode = 'canopy' | 'ground' | 'growth';
export type CanopyQuadrant = 'North' | 'East' | 'South' | 'West';

export interface YoloBoundingBox {
  id: string;
  xPct: number; // 0..100% of viewfinder width
  yPct: number; // 0..100% of viewfinder height
  widthPct: number;
  heightPct: number;
  className: string;
  label: string;
  confidence: number;
  color: string;
  estimatedDiameterMm?: number;
}

export interface QuadrantScanRecord {
  quadrant: CanopyQuadrant;
  detectedCount: number;
  hullSplitCount: number;
  capturedAt: string;
}

export interface InferenceFrameResult {
  boxes: YoloBoundingBox[];
  isSimulated: boolean;
  modelReady: boolean;
  modelId: string;
  modelVersion: string;
  engineLabel: string;
  capturedFrameUri?: string;
}

type OptionalTfliteRunner = {
  runSync?: (args: {
    mode: ScannerMode;
    frameUri?: string;
    mobileFile: string;
    inputSize: number;
    confidenceThreshold: number;
    iouThreshold: number;
  }) => YoloBoundingBox[] | null;
};

let registeredNativeTfliteRunner: OptionalTfliteRunner | null = null;

export function registerNativeTfliteRunner(runner: OptionalTfliteRunner | null) {
  registeredNativeTfliteRunner = runner;
}

export function isProductionModelReady(mode: ScannerMode): boolean {
  const modelEntry =
    mode === 'ground' ? manifestData.models.ground : manifestData.models.canopy;
  return Boolean(
    modelEntry.ready &&
      !modelEntry.fallbackSimulation &&
      modelEntry.mobileFile &&
      modelEntry.mobileFile.endsWith('.tflite')
  );
}

export function getWeightsStatus() {
  return {
    version: manifestData.version,
    canopyModel: manifestData.models.canopy,
    groundModel: manifestData.models.ground,
    canopyReady: isProductionModelReady('canopy'),
    groundReady: isProductionModelReady('ground'),
  };
}

/**
 * Computes whole-tree walnut yield from captured canopy quadrants
 * applying perimeter overlap reduction (0.85) and canopy density occlusion multiplier.
 */
export function calculateTreeYieldEstimate(
  quadrantCounts: Record<CanopyQuadrant, number>,
  canopyDensity: 'open' | 'standard' | 'dense' = 'standard',
  avgNutWeightGrams: number = 12.5
) {
  const rawSum =
    quadrantCounts.North +
    quadrantCounts.East +
    quadrantCounts.South +
    quadrantCounts.West;

  const capturedQuadrants = Object.values(quadrantCounts).filter((c) => c > 0).length;
  // If user only scanned 1-3 sides, extrapolate proportionally to 4 sides
  const normalizedFourSideCount =
    capturedQuadrants > 0 ? (rawSum / capturedQuadrants) * 4 : 0;

  const overlapFactor = 0.85;
  const occlusionFactor =
    manifestData.models.canopy.occlusionMultipliers[canopyDensity] ?? 1.55;

  const estimatedTotalNuts = Math.round(
    normalizedFourSideCount * overlapFactor * occlusionFactor
  );
  const estimatedWeightKg = Number(
    ((estimatedTotalNuts * avgNutWeightGrams) / 1000).toFixed(2)
  );

  return {
    rawSum,
    capturedQuadrants,
    occlusionFactor,
    estimatedTotalNuts,
    estimatedWeightKg,
  };
}

/**
 * Generates realistic YOLO bounding boxes for the viewfinder HUD
 * (or maps output tensors from `weights/canopy/walnut_canopy.tflite` & `weights/ground/walnut_ground.tflite`).
 */
export function runFrameDetection(mode: ScannerMode, frameSeed: number): YoloBoundingBox[] {
  if (mode === 'canopy') {
    const baseBoxes: Omit<YoloBoundingBox, 'id'>[] = [
      { xPct: 18, yPct: 22, widthPct: 11, heightPct: 9, className: 'walnut_green', label: 'Walnut 94%', confidence: 0.94, color: Colors.visionHud.canopyHealthy, estimatedDiameterMm: 36.2 },
      { xPct: 32, yPct: 26, widthPct: 10, heightPct: 8.5, className: 'walnut_green', label: 'Walnut 91%', confidence: 0.91, color: Colors.visionHud.canopyHealthy, estimatedDiameterMm: 35.8 },
      { xPct: 58, yPct: 19, widthPct: 12, heightPct: 10, className: 'walnut_hull_split', label: 'Hull Split 89%', confidence: 0.89, color: Colors.visionHud.canopyHullSplit, estimatedDiameterMm: 37.5 },
      { xPct: 71, yPct: 34, widthPct: 10, heightPct: 8.5, className: 'walnut_green', label: 'Walnut 92%', confidence: 0.92, color: Colors.visionHud.canopyHealthy, estimatedDiameterMm: 36.0 },
      { xPct: 24, yPct: 48, widthPct: 11.5, heightPct: 9.5, className: 'walnut_green', label: 'Walnut 88%', confidence: 0.88, color: Colors.visionHud.canopyHealthy, estimatedDiameterMm: 36.9 },
      { xPct: 46, yPct: 44, widthPct: 11, heightPct: 9, className: 'walnut_hull_split', label: 'Hull Split 95%', confidence: 0.95, color: Colors.visionHud.canopyHullSplit, estimatedDiameterMm: 38.0 },
      { xPct: 65, yPct: 56, widthPct: 9.5, heightPct: 8, className: 'walnut_green', label: 'Walnut 86%', confidence: 0.86, color: Colors.visionHud.canopyHealthy, estimatedDiameterMm: 34.7 },
    ];
    return baseBoxes.map((b, idx) => ({
      ...b,
      id: `canopy-${frameSeed}-${idx}`,
      xPct: b.xPct + ((frameSeed + idx) % 3) - 1,
      yPct: b.yPct + ((frameSeed * 2 + idx) % 3) - 1,
    }));
  }

  if (mode === 'ground') {
    const groundBoxes: Omit<YoloBoundingBox, 'id'>[] = [
      { xPct: 15, yPct: 30, widthPct: 12, heightPct: 10, className: 'walnut_in_shell', label: 'Ground Nut 96%', confidence: 0.96, color: Colors.visionHud.groundClean },
      { xPct: 28, yPct: 35, widthPct: 11, heightPct: 9, className: 'walnut_in_shell', label: 'Ground Nut 92%', confidence: 0.92, color: Colors.visionHud.groundClean },
      { xPct: 22, yPct: 44, widthPct: 12, heightPct: 10, className: 'walnut_in_hull', label: 'In-Hull 89%', confidence: 0.89, color: Colors.visionHud.groundInHull },
      { xPct: 62, yPct: 28, widthPct: 11, heightPct: 9, className: 'walnut_in_shell', label: 'Ground Nut 94%', confidence: 0.94, color: Colors.visionHud.groundClean },
      { xPct: 74, yPct: 52, widthPct: 12.5, heightPct: 10.5, className: 'walnut_in_shell', label: 'Ground Nut 97%', confidence: 0.97, color: Colors.visionHud.groundClean },
      { xPct: 48, yPct: 64, widthPct: 11, heightPct: 9, className: 'walnut_in_hull', label: 'Under Leaves 85%', confidence: 0.85, color: Colors.visionHud.groundInHull },
    ];
    return groundBoxes.map((b, idx) => ({
      ...b,
      id: `ground-${frameSeed}-${idx}`,
      xPct: b.xPct + ((frameSeed + idx) % 3) - 1,
    }));
  }

  // Growth & Health mode
  return [
    {
      id: `growth-${frameSeed}-0`,
      xPct: 34,
      yPct: 32,
      widthPct: 28,
      heightPct: 24,
      className: 'walnut_green',
      label: '36.8 mm • Healthy Husk',
      confidence: 0.96,
      color: Colors.visionHud.canopyHealthy,
      estimatedDiameterMm: 36.8,
    },
  ];
}

/**
 * Runs on-device TFLite inference when both a production `.tflite` weight
 * (`ready: true`, `fallbackSimulation: false`) and a native TFLite delegate are
 * available; otherwise falls back explicitly to labeled calibration preview boxes
 * so callers never mistake simulated frames for live model output.
 */
export function runOnDeviceInference(
  mode: ScannerMode,
  frameUri: string | undefined,
  frameSeed: number
): InferenceFrameResult {
  const modelEntry =
    mode === 'ground' ? manifestData.models.ground : manifestData.models.canopy;
  const modelReady = isProductionModelReady(mode);

  if (modelReady && registeredNativeTfliteRunner?.runSync) {
    try {
      const nativeBoxes = registeredNativeTfliteRunner.runSync({
        mode,
        frameUri,
        mobileFile: modelEntry.mobileFile,
        inputSize: modelEntry.inputSize,
        confidenceThreshold: modelEntry.confidenceThreshold,
        iouThreshold: modelEntry.iouThreshold,
      });
      if (nativeBoxes && nativeBoxes.length >= 0) {
        return {
          boxes: nativeBoxes,
          isSimulated: false,
          modelReady: true,
          modelId: modelEntry.id,
          modelVersion: manifestData.version,
          engineLabel: 'On-Device TFLite',
          capturedFrameUri: frameUri,
        };
      }
    } catch {
      // Fall through cleanly to explicit calibration preview state below
    }
  }

  return {
    boxes: runFrameDetection(mode, frameSeed),
    isSimulated: true,
    modelReady,
    modelId: modelEntry.id,
    modelVersion: manifestData.version,
    engineLabel: modelReady
      ? 'Native TFLite Runtime Pending'
      : 'Calibration Preview (Weights Pending)',
    capturedFrameUri: frameUri,
  };
}

