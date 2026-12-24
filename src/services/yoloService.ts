/**
 * Content: Thin backward-compatible vision facade delegating to pure domain math
 * (`src/domain/vision/yieldMath.ts`) and the replaceable DIP adapter
 * (`src/adapters/vision/YieldInferenceAdapter.ts`).
 */

import manifestData from '../../weights/manifest.json';
import { Colors } from '../theme/colors';
import { YieldInferenceAdapter } from '../adapters/vision/YieldInferenceAdapter';
import { calculateTreeYieldEstimate as calculatePureTreeYieldEstimate } from '../domain/vision/yieldMath';
import type {
  CanopyDensity,
  CanopyQuadrant,
  InferenceFrameResult,
  NativeVisionRunner,
  QuadrantScanRecord,
  ScannerMode,
  YoloBoundingBox,
} from '../domain/vision/YieldInferencePort';

export type {
  CanopyDensity,
  CanopyQuadrant,
  InferenceFrameResult,
  NativeVisionRunner,
  QuadrantScanRecord,
  ScannerMode,
  YoloBoundingBox,
};

export { YieldInferenceAdapter };

export const defaultVisionAdapter = new YieldInferenceAdapter(
  manifestData,
  null,
  Colors.visionHud
);

export function registerNativeTfliteRunner(runner: NativeVisionRunner | null) {
  defaultVisionAdapter.setNativeRunner(runner);
}

export function isProductionModelReady(mode: ScannerMode): boolean {
  return defaultVisionAdapter.isProductionModelReady(mode);
}

export function getWeightsStatus() {
  return defaultVisionAdapter.getWeightsStatus();
}

export function calculateTreeYieldEstimate(
  quadrantCounts: Record<CanopyQuadrant, number>,
  canopyDensity: CanopyDensity = 'standard',
  avgNutWeightGrams: number = 12.5
) {
  return calculatePureTreeYieldEstimate(
    quadrantCounts,
    canopyDensity,
    avgNutWeightGrams,
    manifestData.models.canopy.occlusionMultipliers
  );
}

export function runFrameDetection(
  mode: ScannerMode,
  frameSeed: number
): YoloBoundingBox[] {
  return defaultVisionAdapter.runSimulatedCalibrationBoxes(mode, frameSeed);
}

export function runOnDeviceInference(
  mode: ScannerMode,
  frameUri: string | undefined,
  frameSeed: number
): InferenceFrameResult {
  return defaultVisionAdapter.detectFrame({ mode, frameUri, frameSeed });
}
