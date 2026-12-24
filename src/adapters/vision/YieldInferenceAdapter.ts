/**
 * Content: Concrete DIP adapter implementing `YieldInferencePort`.
 * Isolates optional native `.tflite` / `.onnx` vision runtimes, weight manifest checks,
 * and ADR-002 honest `CALIBRATION` preview fallbacks behind a clean replaceable boundary.
 */

import type {
  InferenceFrameRequest,
  InferenceFrameResult,
  NativeVisionRunner,
  ScannerMode,
  VisionWeightsManifest,
  VisionWeightsStatus,
  YoloBoundingBox,
  YieldInferencePort,
} from '../../domain/vision/YieldInferencePort';

export interface VisionHudColorPalette {
  canopyHealthy: string;
  canopyHullSplit: string;
  groundClean: string;
  groundInHull: string;
}

const DEFAULT_HUD_PALETTE: VisionHudColorPalette = {
  canopyHealthy: '#00E676',
  canopyHullSplit: '#FFAB00',
  groundClean: '#CCFF00',
  groundInHull: '#FFD600',
};

function hasSupportedWeightExtension(mobileFile: string): boolean {
  return mobileFile.endsWith('.tflite') || mobileFile.endsWith('.onnx');
}

export class YieldInferenceAdapter implements YieldInferencePort {
  private readonly manifest: VisionWeightsManifest;
  private readonly palette: VisionHudColorPalette;
  private nativeRunner: NativeVisionRunner | null;

  constructor(
    manifest: VisionWeightsManifest,
    nativeRunner: NativeVisionRunner | null = null,
    palette: VisionHudColorPalette = DEFAULT_HUD_PALETTE
  ) {
    this.manifest = manifest;
    this.nativeRunner = nativeRunner;
    this.palette = palette;
  }

  setNativeRunner(runner: NativeVisionRunner | null): void {
    this.nativeRunner = runner;
  }

  isProductionModelReady(mode: ScannerMode): boolean {
    const modelEntry =
      mode === 'ground'
        ? this.manifest.models.ground
        : this.manifest.models.canopy;
    return Boolean(
      modelEntry.ready &&
        !modelEntry.fallbackSimulation &&
        modelEntry.mobileFile &&
        hasSupportedWeightExtension(modelEntry.mobileFile)
    );
  }

  getWeightsStatus(): VisionWeightsStatus {
    return {
      version: this.manifest.version,
      canopyModel: this.manifest.models.canopy,
      groundModel: this.manifest.models.ground,
      canopyReady: this.isProductionModelReady('canopy'),
      groundReady: this.isProductionModelReady('ground'),
    };
  }

  runSimulatedCalibrationBoxes(
    mode: ScannerMode,
    frameSeed: number
  ): YoloBoundingBox[] {
    if (mode === 'canopy') {
      const baseBoxes: Omit<YoloBoundingBox, 'id'>[] = [
        { xPct: 18, yPct: 22, widthPct: 11, heightPct: 9, className: 'walnut_green', label: 'Walnut 94%', confidence: 0.94, color: this.palette.canopyHealthy, estimatedDiameterMm: 36.2 },
        { xPct: 32, yPct: 26, widthPct: 10, heightPct: 8.5, className: 'walnut_green', label: 'Walnut 91%', confidence: 0.91, color: this.palette.canopyHealthy, estimatedDiameterMm: 35.8 },
        { xPct: 58, yPct: 19, widthPct: 12, heightPct: 10, className: 'walnut_hull_split', label: 'Hull Split 89%', confidence: 0.89, color: this.palette.canopyHullSplit, estimatedDiameterMm: 37.5 },
        { xPct: 71, yPct: 34, widthPct: 10, heightPct: 8.5, className: 'walnut_green', label: 'Walnut 92%', confidence: 0.92, color: this.palette.canopyHealthy, estimatedDiameterMm: 36.0 },
        { xPct: 24, yPct: 48, widthPct: 11.5, heightPct: 9.5, className: 'walnut_green', label: 'Walnut 88%', confidence: 0.88, color: this.palette.canopyHealthy, estimatedDiameterMm: 36.9 },
        { xPct: 46, yPct: 44, widthPct: 11, heightPct: 9, className: 'walnut_hull_split', label: 'Hull Split 95%', confidence: 0.95, color: this.palette.canopyHullSplit, estimatedDiameterMm: 38.0 },
        { xPct: 65, yPct: 56, widthPct: 9.5, heightPct: 8, className: 'walnut_green', label: 'Walnut 86%', confidence: 0.86, color: this.palette.canopyHealthy, estimatedDiameterMm: 34.7 },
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
        { xPct: 15, yPct: 30, widthPct: 12, heightPct: 10, className: 'walnut_in_shell', label: 'Ground Nut 96%', confidence: 0.96, color: this.palette.groundClean },
        { xPct: 28, yPct: 35, widthPct: 11, heightPct: 9, className: 'walnut_in_shell', label: 'Ground Nut 92%', confidence: 0.92, color: this.palette.groundClean },
        { xPct: 22, yPct: 44, widthPct: 12, heightPct: 10, className: 'walnut_in_hull', label: 'In-Hull 89%', confidence: 0.89, color: this.palette.groundInHull },
        { xPct: 62, yPct: 28, widthPct: 11, heightPct: 9, className: 'walnut_in_shell', label: 'Ground Nut 94%', confidence: 0.94, color: this.palette.groundClean },
        { xPct: 74, yPct: 52, widthPct: 12.5, heightPct: 10.5, className: 'walnut_in_shell', label: 'Ground Nut 97%', confidence: 0.97, color: this.palette.groundClean },
        { xPct: 48, yPct: 64, widthPct: 11, heightPct: 9, className: 'walnut_in_hull', label: 'Under Leaves 85%', confidence: 0.85, color: this.palette.groundInHull },
      ];
      return groundBoxes.map((b, idx) => ({
        ...b,
        id: `ground-${frameSeed}-${idx}`,
        xPct: b.xPct + ((frameSeed + idx) % 3) - 1,
      }));
    }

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
        color: this.palette.canopyHealthy,
        estimatedDiameterMm: 36.8,
      },
    ];
  }

  detectFrame(request: InferenceFrameRequest): InferenceFrameResult {
    const { mode, frameUri, frameSeed } = request;
    const modelEntry =
      mode === 'ground'
        ? this.manifest.models.ground
        : this.manifest.models.canopy;
    const modelReady = this.isProductionModelReady(mode);

    if (modelReady && this.nativeRunner?.runSync) {
      try {
        const nativeBoxes = this.nativeRunner.runSync({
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
            modelVersion: this.manifest.version,
            engineLabel: modelEntry.mobileFile.endsWith('.onnx')
              ? 'On-Device ONNX'
              : 'On-Device TFLite',
            capturedFrameUri: frameUri,
          };
        }
      } catch {
        // Fall through cleanly to explicit ADR-002 calibration preview state below
      }
    }

    return {
      boxes: this.runSimulatedCalibrationBoxes(mode, frameSeed),
      isSimulated: true,
      modelReady,
      modelId: modelEntry.id,
      modelVersion: this.manifest.version,
      engineLabel: modelReady
        ? 'Native Runtime Pending'
        : 'Calibration Preview (Weights Pending)',
      capturedFrameUri: frameUri,
    };
  }
}
