import assert from 'node:assert/strict';
import test from 'node:test';
import { YieldInferenceAdapter } from '../src/adapters/vision/YieldInferenceAdapter.ts';
import { calculateTreeYieldEstimate } from '../src/domain/vision/yieldMath.ts';
import type {
  NativeVisionRunner,
  VisionWeightsManifest,
} from '../src/domain/vision/YieldInferencePort.ts';

const baseManifest: VisionWeightsManifest = {
  version: '1.0.0-test',
  models: {
    canopy: {
      id: 'walnut_canopy',
      ready: false,
      fallbackSimulation: true,
      mobileFile: 'weights/canopy/walnut_canopy.tflite',
      inputSize: 640,
      confidenceThreshold: 0.35,
      iouThreshold: 0.45,
      occlusionMultipliers: { open: 1.25, standard: 1.55, dense: 1.85 },
    },
    ground: {
      id: 'walnut_ground',
      ready: false,
      fallbackSimulation: true,
      mobileFile: 'weights/ground/walnut_ground.tflite',
      inputSize: 640,
      confidenceThreshold: 0.35,
      iouThreshold: 0.45,
    },
  },
};

test('calculateTreeYieldEstimate computes 4-quadrant and partial-quadrant yields accurately', () => {
  const full = calculateTreeYieldEstimate(
    { North: 50, East: 50, South: 50, West: 50 },
    'standard',
    12.5
  );
  assert.equal(full.rawSum, 200);
  assert.equal(full.capturedQuadrants, 4);
  assert.equal(full.estimatedTotalNuts, Math.round(200 * 0.85 * 1.55));
  assert.equal(
    full.estimatedWeightKg,
    Number(((full.estimatedTotalNuts * 12.5) / 1000).toFixed(2))
  );

  const partial = calculateTreeYieldEstimate(
    { North: 50, East: 0, South: 50, West: 0 },
    'dense',
    12.5
  );
  assert.equal(partial.capturedQuadrants, 2);
  assert.equal(partial.estimatedTotalNuts, Math.round(200 * 0.85 * 1.85));
});

test('YieldInferenceAdapter enforces ADR-002 calibration honesty when weights are not ready', () => {
  let runnerCalled = false;
  const mockRunner: NativeVisionRunner = {
    runSync: () => {
      runnerCalled = true;
      return [];
    },
  };
  const adapter = new YieldInferenceAdapter(baseManifest, mockRunner);
  const result = adapter.detectFrame({ mode: 'canopy', frameSeed: 1 });

  assert.equal(runnerCalled, false);
  assert.equal(result.isSimulated, true);
  assert.equal(result.modelReady, false);
  assert.match(result.engineLabel, /Calibration Preview/i);
  assert.ok(result.boxes.length > 0);
});

test('YieldInferenceAdapter runs injected TFLite or ONNX runner when manifest is ready', () => {
  const readyManifest: VisionWeightsManifest = {
    ...baseManifest,
    models: {
      ...baseManifest.models,
      canopy: {
        ...baseManifest.models.canopy,
        ready: true,
        fallbackSimulation: false,
        mobileFile: 'weights/canopy/walnut_canopy.onnx',
      },
    },
  };
  const mockBox = {
    id: 'mock-1',
    xPct: 10,
    yPct: 10,
    widthPct: 12,
    heightPct: 12,
    className: 'walnut_green',
    label: 'Walnut 91%',
    confidence: 0.91,
    color: '#00E676',
  };
  const adapter = new YieldInferenceAdapter(readyManifest, {
    runSync: () => [mockBox],
  });
  const result = adapter.detectFrame({ mode: 'canopy', frameSeed: 2 });

  assert.equal(result.isSimulated, false);
  assert.equal(result.modelReady, true);
  assert.equal(result.engineLabel, 'On-Device ONNX');
  assert.deepEqual(result.boxes, [mockBox]);
});

test('YieldInferenceAdapter degrades safely to calibration preview if native runner throws', () => {
  const readyManifest: VisionWeightsManifest = {
    ...baseManifest,
    models: {
      ...baseManifest.models,
      canopy: {
        ...baseManifest.models.canopy,
        ready: true,
        fallbackSimulation: false,
      },
    },
  };
  const adapter = new YieldInferenceAdapter(readyManifest, {
    runSync: () => {
      throw new Error('delegate init failed');
    },
  });
  const result = adapter.detectFrame({ mode: 'canopy', frameSeed: 3 });

  assert.equal(result.isSimulated, true);
  assert.equal(result.modelReady, true);
  assert.match(result.engineLabel, /Native Runtime Pending/i);
  assert.ok(result.boxes.length > 0);
});
