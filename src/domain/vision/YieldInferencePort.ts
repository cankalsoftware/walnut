/**
 * Content: Pure DIP port & domain types isolating vision inference runtimes (.tflite / ONNX)
 * from WalnutIQ's core orchard domain, yield math, and React Native UI.
 */

export type ScannerMode = 'canopy' | 'ground' | 'growth';
export type CanopyQuadrant = 'North' | 'East' | 'South' | 'West';
export type CanopyDensity = 'open' | 'standard' | 'dense';

export interface RawDetectionBox {
  id: string;
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
  className: string;
  label: string;
  confidence: number;
  color?: string;
  estimatedDiameterMm?: number;
}

export interface YoloBoundingBox extends RawDetectionBox {
  color: string;
}

export interface QuadrantScanRecord {
  quadrant: CanopyQuadrant;
  detectedCount: number;
  hullSplitCount: number;
  capturedAt: string;
}

export interface VisionModelManifestEntry {
  id: string;
  ready: boolean;
  fallbackSimulation: boolean;
  mobileFile: string;
  inputSize: number;
  confidenceThreshold: number;
  iouThreshold: number;
  occlusionMultipliers?: Partial<Record<CanopyDensity, number>>;
}

export interface VisionWeightsManifest {
  version: string;
  models: {
    canopy: VisionModelManifestEntry;
    ground: VisionModelManifestEntry;
  };
}

export interface InferenceFrameRequest {
  mode: ScannerMode;
  frameUri?: string;
  frameSeed: number;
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

export interface VisionWeightsStatus {
  version: string;
  canopyModel: VisionModelManifestEntry;
  groundModel: VisionModelManifestEntry;
  canopyReady: boolean;
  groundReady: boolean;
}

export interface NativeVisionRunner {
  runSync?: (args: {
    mode: ScannerMode;
    frameUri?: string;
    mobileFile: string;
    inputSize: number;
    confidenceThreshold: number;
    iouThreshold: number;
  }) => YoloBoundingBox[] | null;
}

export interface YieldInferencePort {
  isProductionModelReady(mode: ScannerMode): boolean;
  getWeightsStatus(): VisionWeightsStatus;
  detectFrame(request: InferenceFrameRequest): InferenceFrameResult;
}
