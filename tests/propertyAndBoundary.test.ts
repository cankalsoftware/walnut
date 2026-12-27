/**
 * Content: Property-based (fast-check), 3-value BVA, pairwise, Unicode/CRLF fuzzing,
 * and non-monotonic clock tests for WalnutIQ pure domain & ADR-001 offline sync.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import * as fc from 'fast-check';
import {
  HARVEST_MOISTURE_DRY_SAFE_MAX_PCT,
  HARVEST_MOISTURE_MAX_PCT,
  HARVEST_MOISTURE_MIN_PCT,
  HARVEST_MOISTURE_MOLD_RISK_PCT,
  SOIL_MOISTURE_DRY_ALERT_PCT,
  SOIL_MOISTURE_MAX_PCT,
  SOIL_MOISTURE_MIN_PCT,
  SOIL_MOISTURE_SATURATED_ALERT_PCT,
  parseOptionalHarvestMoistureInput,
  validateHarvestMoisturePct,
  validateSoilMoisturePct,
} from '../src/domain/contracts/moisture.ts';
import { calculateTreeYieldEstimate } from '../src/domain/vision/yieldMath.ts';
import {
  FOURTEEN_DAYS_MS,
  computePayloadHash,
  generateOfflineRecordId,
  purgeExpiredSyncedCache,
  runSequentialSyncQueue,
  type ConnectionQuality,
  type LocalCachedRecord,
  type SyncStatus,
} from '../src/services/offlineSyncService.ts';

test('3-value BVA: validateHarvestMoisturePct exact boundaries', () => {
  const cases: Array<[number, boolean, string?]> = [
    [-0.01, false],
    [0, false],
    [0.01, true, 'dry_safe'],
    [7.99, true, 'dry_safe'],
    [8, true, 'dry_safe'],
    [8.01, true, 'borderline'],
    [9.99, true, 'borderline'],
    [10, true, 'borderline'],
    [10.01, true, 'mold_risk'],
    [99.99, true, 'mold_risk'],
    [100, true, 'mold_risk'],
    [100.01, false],
    [Number.NaN, false],
    [Number.POSITIVE_INFINITY, false],
    [Number.NEGATIVE_INFINITY, false],
  ];

  for (const [input, expectedValid, expectedBand] of cases) {
    const result = validateHarvestMoisturePct(input);
    assert.equal(result.valid, expectedValid, `value=${input}`);
    if (result.valid) {
      assert.equal(result.value, input);
      assert.equal(result.storageBand, expectedBand, `value=${input}`);
    }
  }
});

test('property (fast-check): validateHarvestMoisturePct range & band monotonicity', () => {
  fc.assert(
    fc.property(
      fc.double({ min: -1000, max: 1000, noNaN: false, noDefaultInfinity: false }),
      (value) => {
        const res = validateHarvestMoisturePct(value);
        const shouldBeValid =
          Number.isFinite(value) &&
          value > HARVEST_MOISTURE_MIN_PCT &&
          value <= HARVEST_MOISTURE_MAX_PCT;

        assert.equal(res.valid, shouldBeValid);
        if (res.valid) {
          if (value > HARVEST_MOISTURE_MOLD_RISK_PCT) {
            assert.equal(res.storageBand, 'mold_risk');
          } else if (value > HARVEST_MOISTURE_DRY_SAFE_MAX_PCT) {
            assert.equal(res.storageBand, 'borderline');
          } else {
            assert.equal(res.storageBand, 'dry_safe');
          }
        }
      }
    ),
    { numRuns: 300 }
  );
});

test('fuzz: parseOptionalHarvestMoistureInput trims whitespace and rejects Unicode/CRLF/out-of-range', () => {
  assert.equal(parseOptionalHarvestMoistureInput('  8.5  ').value, 8.5);
  assert.equal(parseOptionalHarvestMoistureInput('   ').value, undefined);
  assert.equal(parseOptionalHarvestMoistureInput('\t\n').value, undefined);

  const rejectedStrings = [
    '7.5\r\nBcc:evil@example.invalid',
    '7.5\u0000',
    'çğşüöı',
    'walnut-8',
    '8%',
    '0',
    '-1',
    '100.01',
    'NaN',
    'Infinity',
  ];
  for (const raw of rejectedStrings) {
    const res = parseOptionalHarvestMoistureInput(raw);
    assert.equal(res.value, undefined, `Expected rejection for ${JSON.stringify(raw)}`);
    assert.equal(typeof res.error, 'string', `Expected error message for ${JSON.stringify(raw)}`);
  }
});

test('3-value BVA & property: validateSoilMoisturePct boundaries', () => {
  const cases: Array<[number, boolean, string?]> = [
    [-1, false],
    [0, true, 'dry'],
    [1, true, 'dry'],
    [54, true, 'dry'],
    [55, true, 'dry'],
    [56, true, 'optimal'],
    [75, true, 'optimal'],
    [76, true, 'saturated'],
    [99, true, 'saturated'],
    [100, true, 'saturated'],
    [101, false],
  ];
  for (const [input, expectedValid, expectedBand] of cases) {
    const res = validateSoilMoisturePct(input);
    assert.equal(res.valid, expectedValid, `soil=${input}`);
    if (expectedValid) {
      assert.equal(res.band, expectedBand, `soil=${input}`);
    }
  }

  fc.assert(
    fc.property(fc.double({ min: -500, max: 500, noNaN: false }), (value) => {
      const res = validateSoilMoisturePct(value);
      const shouldBeValid =
        Number.isFinite(value) &&
        value >= SOIL_MOISTURE_MIN_PCT &&
        value <= SOIL_MOISTURE_MAX_PCT;
      assert.equal(res.valid, shouldBeValid);
      if (res.valid) {
        if (value <= SOIL_MOISTURE_DRY_ALERT_PCT) {
          assert.equal(res.band, 'dry');
        } else if (value >= SOIL_MOISTURE_SATURATED_ALERT_PCT) {
          assert.equal(res.band, 'saturated');
        } else {
          assert.equal(res.band, 'optimal');
        }
      }
    }),
    { numRuns: 250 }
  );
});

test('pairwise & property: calculateTreeYieldEstimate across densities and quadrant counts', () => {
  const densities: Array<'open' | 'standard' | 'dense'> = ['open', 'standard', 'dense'];
  const quadrantSets = [
    { North: 0, East: 0, South: 0, West: 0 },
    { North: 12, East: 0, South: 0, West: 0 },
    { North: 12, East: 18, South: 0, West: 0 },
    { North: 12, East: 18, South: 25, West: 0 },
    { North: 12, East: 18, South: 25, West: 15 },
  ];

  for (const density of densities) {
    for (const quads of quadrantSets) {
      const res = calculateTreeYieldEstimate(quads, density, 12.5);
      assert.ok(res.rawSum >= 0);
      assert.ok(res.estimatedTotalNuts >= 0);
      assert.ok(res.estimatedWeightKg >= 0);
      assert.ok(res.capturedQuadrants >= 0 && res.capturedQuadrants <= 4);
    }
  }

  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 500 }),
      fc.integer({ min: 0, max: 500 }),
      fc.integer({ min: 0, max: 500 }),
      fc.integer({ min: 0, max: 500 }),
      fc.constantFrom<'open' | 'standard' | 'dense'>('open', 'standard', 'dense'),
      fc.double({ min: 1, max: 30, noNaN: true }),
      (North, East, South, West, density, avgNutWeightG) => {
        const res = calculateTreeYieldEstimate(
          { North, East, South, West },
          density,
          avgNutWeightG
        );
        assert.ok(Number.isFinite(res.estimatedTotalNuts));
        assert.ok(Number.isFinite(res.estimatedWeightKg));
        assert.ok(res.estimatedTotalNuts >= 0);
        assert.ok(res.estimatedWeightKg >= 0);
        assert.equal(res.rawSum, North + East + South + West);
      }
    ),
    { numRuns: 200 }
  );
});

test('property: computePayloadHash format/determinism and rapid ID uniqueness', () => {
  fc.assert(
    fc.property(fc.string(), (payload) => {
      const h1 = computePayloadHash(payload);
      const h2 = computePayloadHash(payload);
      assert.equal(h1, h2);
      assert.match(h1, /^fnv1a_[0-9a-f]{8}$/);
    }),
    { numRuns: 200 }
  );

  const ids = new Set<string>();
  for (let i = 0; i < 500; i += 1) {
    ids.add(generateOfflineRecordId('batch'));
  }
  assert.equal(ids.size, 500);
});

test('property (non-monotonic device clocks): purgeExpiredSyncedCache never purges unsynced rows', () => {
  const statusArb = fc.constantFrom<SyncStatus>(
    'PENDING_UPLOAD',
    'IN_FLIGHT',
    'SYNCED',
    'NEEDS_REVIEW'
  );
  const recordArb: fc.Arbitrary<LocalCachedRecord> = fc.record({
    id: fc.uuid(),
    recordType: fc.constantFrom('YOLO_SCAN', 'CARE_LOG', 'TUYA_SENSOR_SNAPSHOT', 'HARVEST_BATCH'),
    title: fc.string({ minLength: 1, maxLength: 30 }),
    sizeKb: fc.integer({ min: 0, max: 5000 }),
    createdAtMs: fc.integer({ min: 0, max: 4_000_000_000_000 }),
    syncStatus: statusArb,
    syncedAtMs: fc.option(fc.integer({ min: 0, max: 4_000_000_000_000 }), { nil: undefined }),
  });

  fc.assert(
    fc.property(
      fc.array(recordArb, { maxLength: 20 }),
      fc.integer({ min: 0, max: 4_000_000_000_000 }),
      (records, nowMs) => {
        const { retained, purgedCount } = purgeExpiredSyncedCache(records, nowMs);
        assert.equal(retained.length + purgedCount, records.length);

        for (const rec of retained) {
          if (rec.syncStatus === 'SYNCED' && rec.syncedAtMs !== undefined) {
            assert.ok(nowMs - rec.syncedAtMs <= FOURTEEN_DAYS_MS);
          }
        }
        const expectedPurged = records.filter(
          (r) =>
            r.syncStatus === 'SYNCED' &&
            r.syncedAtMs !== undefined &&
            nowMs - r.syncedAtMs > FOURTEEN_DAYS_MS
        ).length;
        assert.equal(purgedCount, expectedPurged);
      }
    ),
    { numRuns: 200 }
  );
});

test('property (fast-check): runSequentialSyncQueue FIFO ordering & strong-signal gate', async () => {
  const qualityArb = fc.constantFrom<ConnectionQuality>(
    'wifi',
    '5g',
    '4g',
    '3g',
    '2g',
    'offline',
    'unknown'
  );

  await fc.assert(
    fc.asyncProperty(
      fc.array(fc.integer({ min: 1, max: 1_000_000 }), { minLength: 0, maxLength: 12 }),
      qualityArb,
      async (timestamps, quality) => {
        const uniqueTs = timestamps.map((t, i) => t * 100 + i);
        const rows = new Map<string, LocalCachedRecord>(
          uniqueTs.map((ts, idx) => [
            `rec-${idx}`,
            {
              id: `rec-${idx}`,
              recordType: 'HARVEST_BATCH',
              title: `Batch ${idx}`,
              sizeKb: 10,
              createdAtMs: ts,
              syncStatus: 'PENDING_UPLOAD',
            },
          ])
        );

        let active = 0;
        let maxActive = 0;
        const order: number[] = [];

        const summary = await runSequentialSyncQueue({
          getConnectionQuality: () => quality,
          recoverStaleInFlight: () => {},
          getNextPendingRecord: () => {
            const next = Array.from(rows.values())
              .filter((r) => r.syncStatus === 'PENDING_UPLOAD')
              .sort((a, b) => a.createdAtMs - b.createdAtMs)[0];
            return next ? { ...next } : null;
          },
          countPendingRecords: () =>
            Array.from(rows.values()).filter((r) => r.syncStatus === 'PENDING_UPLOAD').length,
          markInFlight: (id, attemptId, nowMs) => {
            const r = rows.get(id);
            if (r) {
              r.syncStatus = 'IN_FLIGHT';
              r.syncAttemptId = attemptId;
              r.attemptStartedAtMs = nowMs;
            }
          },
          uploadSingleRecord: async (rec) => {
            active += 1;
            maxActive = Math.max(maxActive, active);
            order.push(rec.createdAtMs);
            await Promise.resolve();
            active -= 1;
            return {
              localRecordId: rec.id,
              syncStatus: 'SYNCED',
              syncedAtMs: rec.createdAtMs + 1000,
            };
          },
          markSynced: (id, syncedAtMs) => {
            const r = rows.get(id);
            if (r) {
              r.syncStatus = 'SYNCED';
              r.syncedAtMs = syncedAtMs;
            }
          },
          markPendingRetry: () => {},
          markNeedsReview: () => {},
        });

        assert.ok(maxActive <= 1, 'Must never upload concurrently');
        const isStrong = quality === 'wifi' || quality === '5g' || quality === '4g';
        if (isStrong) {
          assert.equal(summary.syncedCount, uniqueTs.length);
          const sortedExpected = [...uniqueTs].sort((a, b) => a - b);
          assert.deepEqual(order, sortedExpected);
        } else {
          assert.equal(summary.syncedCount, 0);
          assert.equal(order.length, 0);
        }
      }
    ),
    { numRuns: 60 }
  );
});
