/**
 * Content: Schema & contract validation tests for `docs/architecture/contracts/*.yaml`
 * and Layer 6 ADR-002 fail-hard ML weight manifest verification (`weights/manifest.json`).
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { parse } from 'yaml';

const ROOT = process.cwd();

function loadYaml(relPath: string): Record<string, any> {
  const fullPath = path.join(ROOT, relPath);
  const content = readFileSync(fullPath, 'utf8');
  return parse(content) as Record<string, any>;
}

test('asyncapi.yaml: valid 3.1.0 contract with ADR-001 channel & enum parity', () => {
  const doc = loadYaml('docs/architecture/contracts/asyncapi.yaml');
  assert.equal(doc.asyncapi, '3.1.0');
  assert.equal(
    doc.channels?.offlineSyncOutbox?.address,
    '/convex/sync/syncSingleOfflineRecord'
  );

  assert.deepEqual(doc.components?.schemas?.ConnectionQuality?.enum, [
    'wifi',
    '5g',
    '4g',
    '3g',
    '2g',
    'offline',
    'unknown',
  ]);
  assert.deepEqual(doc.components?.schemas?.OfflineRecordType?.enum, [
    'YOLO_SCAN',
    'CARE_LOG',
    'TUYA_SENSOR_SNAPSHOT',
    'HARVEST_BATCH',
  ]);
  assert.deepEqual(doc.components?.schemas?.SyncStatus?.enum, [
    'PENDING_UPLOAD',
    'IN_FLIGHT',
    'SYNCED',
    'NEEDS_REVIEW',
  ]);
  assert.deepEqual(doc.components?.schemas?.SyncErrorCategory?.enum, [
    'AUTH_EXPIRED',
    'OWNERSHIP_REJECTED',
    'PERMANENT_VALIDATION',
    'TRANSIENT_NETWORK',
  ]);
});

test('openapi.yaml: valid 3.1.0 contract with auth security schemes and paths', () => {
  const doc = loadYaml('docs/architecture/contracts/openapi.yaml');
  assert.equal(doc.openapi, '3.1.0');
  assert.ok(doc.components?.securitySchemes?.AdminHeaderToken);
  assert.ok(doc.components?.securitySchemes?.WorkerHeaderToken);
  assert.ok(doc.components?.securitySchemes?.BearerAuth);
  assert.ok(doc.paths && Object.keys(doc.paths).length > 0);
});

test('walnut-ml-datasets.odcs.yaml: valid ODCS v3.2.0 DataContract schemas', () => {
  const doc = loadYaml('docs/architecture/contracts/walnut-ml-datasets.odcs.yaml');
  assert.equal(doc.apiVersion, 'v3.2.0');
  assert.equal(doc.kind, 'DataContract');

  const schemaNames = (doc.schema ?? []).map((s: { name: string }) => s.name);
  assert.ok(schemaNames.includes('weights_manifest_models'));
  assert.ok(schemaNames.includes('yolo_dataset_split_integrity'));
  assert.ok(schemaNames.includes('harvestBatches'));
  assert.ok(schemaNames.includes('yoloScans'));
});

test('weights/manifest.json: Layer 6 ML safety gate enforces ADR-002 honest calibration/readiness', () => {
  const manifestPath = path.join(ROOT, 'weights/manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
    models: Record<
      string,
      {
        id: string;
        mobileFile: string;
        inputSize: number;
        confidenceThreshold: number;
        iouThreshold: number;
        ready: boolean;
        fallbackSimulation: boolean;
      }
    >;
  };

  for (const key of ['canopy', 'ground']) {
    const model = manifest.models?.[key];
    assert.ok(model, `Missing models.${key} in weights/manifest.json`);
    assert.ok(typeof model.id === 'string' && model.id.length > 0);
    assert.ok(model.inputSize > 0);
    assert.ok(model.confidenceThreshold > 0 && model.confidenceThreshold < 1);
    assert.ok(model.iouThreshold > 0 && model.iouThreshold < 1);
    assert.equal(
      model.ready,
      !model.fallbackSimulation,
      `models.${key}: ready and fallbackSimulation must be strict inverses`
    );

    if (model.ready) {
      const mobilePath = path.join(ROOT, model.mobileFile);
      assert.ok(existsSync(mobilePath), `Missing exported mobile weight: ${model.mobileFile}`);
      assert.ok(statSync(mobilePath).size > 0, `Empty exported mobile weight: ${model.mobileFile}`);
    }
  }
});
