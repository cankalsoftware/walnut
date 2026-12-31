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
    const jitter = (offset: number) =>
      frameSeed <= 1 ? 0 : (((frameSeed + offset) % 3) - 1) * 0.4;

    if (mode === 'canopy') {
      const baseBoxes: Omit<YoloBoundingBox, 'id'>[] = [
        { xPct: 15.8, yPct: 43.5, widthPct: 8.5, heightPct: 10.0, className: 'walnut_green', label: 'Walnut 94%', confidence: 0.94, color: this.palette.canopyHealthy, estimatedDiameterMm: 36.2 },
        { xPct: 20.8, yPct: 50.8, widthPct: 7.8, heightPct: 10.5, className: 'walnut_hull_split', label: 'Hull Split 91%', confidence: 0.91, color: this.palette.canopyHullSplit, estimatedDiameterMm: 37.5 },
        { xPct: 49.0, yPct: 61.0, widthPct: 7.5, heightPct: 10.6, className: 'walnut_green', label: 'Walnut 90%', confidence: 0.90, color: this.palette.canopyHealthy, estimatedDiameterMm: 35.4 },
        { xPct: 53.7, yPct: 54.0, widthPct: 7.8, heightPct: 10.2, className: 'walnut_hull_split', label: 'Hull Split 89%', confidence: 0.89, color: this.palette.canopyHullSplit, estimatedDiameterMm: 37.8 },
        { xPct: 64.5, yPct: 46.8, widthPct: 8.2, heightPct: 10.2, className: 'walnut_green', label: 'Walnut 96%', confidence: 0.96, color: this.palette.canopyHealthy, estimatedDiameterMm: 36.6 },
        { xPct: 70.8, yPct: 51.8, widthPct: 8.8, heightPct: 10.8, className: 'walnut_green', label: 'Walnut 92%', confidence: 0.92, color: this.palette.canopyHealthy, estimatedDiameterMm: 36.0 },
      ];
      return baseBoxes.map((b, idx) => ({
        ...b,
        id: `canopy-${frameSeed}-${idx}`,
        xPct: b.xPct + jitter(idx),
        yPct: b.yPct + jitter(idx + 2),
      }));
    }

    if (mode === 'ground') {
      const groundBoxes: Omit<YoloBoundingBox, 'id'>[] = [
        { xPct: 33.8, yPct: 28.2, widthPct: 8.8, heightPct: 12.2, className: 'walnut_in_shell', label: 'Ground Nut 96%', confidence: 0.96, color: this.palette.groundClean },
        { xPct: 23.0, yPct: 50.4, widthPct: 9.8, heightPct: 11.2, className: 'walnut_in_shell', label: 'Ground Nut 94%', confidence: 0.94, color: this.palette.groundClean },
        { xPct: 39.0, yPct: 51.6, widthPct: 9.4, heightPct: 11.8, className: 'walnut_in_shell', label: 'Ground Nut 92%', confidence: 0.92, color: this.palette.groundClean },
        { xPct: 53.2, yPct: 65.5, widthPct: 9.4, heightPct: 12.8, className: 'walnut_in_shell', label: 'Ground Nut 97%', confidence: 0.97, color: this.palette.groundClean },
        { xPct: 50.8, yPct: 32.5, widthPct: 12.8, heightPct: 15.0, className: 'walnut_in_hull', label: 'In-Hull 89%', confidence: 0.89, color: this.palette.groundInHull },
        { xPct: 62.5, yPct: 47.4, widthPct: 12.0, heightPct: 15.8, className: 'walnut_in_hull', label: 'Under Leaves 85%', confidence: 0.85, color: this.palette.groundInHull },
      ];
      return groundBoxes.map((b, idx) => ({
        ...b,
        id: `ground-${frameSeed}-${idx}`,
        xPct: b.xPct + jitter(idx),
        yPct: b.yPct + jitter(idx + 1),
      }));
    }

    return [
      {
        id: `growth-${frameSeed}-0`,
        xPct: 32.6 + jitter(0),
        yPct: 31.2 + jitter(1),
        widthPct: 33.6,
        heightPct: 47.2,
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
