/**
 * Content: Unit tests for pure ADR-003/004 Launch-Ring flags and EP-05 Harvest Lot CSV export.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveLaunchRingFlags } from '../src/domain/contracts/launchRing.ts';
import {
  buildCloudHarvestLotsCsv,
  buildHarvestLotsCsv,
  escapeCsvCell,
} from '../src/domain/contracts/harvestCsv.ts';

test('launchRing: defaults fail-closed to phase1 and unlocks only on explicit full', () => {
  const defaultFlags = resolveLaunchRingFlags(undefined);
  assert.deepEqual(defaultFlags, {
    mode: 'phase1',
    hardwareShopEnabled: false,
    communityChatEnabled: false,
    marketplacePriceOffersEnabled: false,
    liveWeatherAndSensorsEnabled: false,
    harvestLotCsvExportEnabled: true,
    cloudSyncEnabled: true,
  });

  assert.equal(resolveLaunchRingFlags('').mode, 'phase1');
  assert.equal(resolveLaunchRingFlags('preview').mode, 'phase1');
  assert.equal(resolveLaunchRingFlags('staging').hardwareShopEnabled, false);
  assert.equal(resolveLaunchRingFlags(null).communityChatEnabled, false);

  const fullFlags = resolveLaunchRingFlags(' FULL ');
  assert.deepEqual(fullFlags, {
    mode: 'full',
    hardwareShopEnabled: true,
    communityChatEnabled: true,
    marketplacePriceOffersEnabled: true,
    liveWeatherAndSensorsEnabled: true,
    harvestLotCsvExportEnabled: true,
    cloudSyncEnabled: true,
  });

  // Kill switch disables cloud sync independently of launch ring mode
  for (const disabledVal of ['false', '0', 'OFF', 'disabled', ' false ']) {
    assert.equal(resolveLaunchRingFlags('phase1', disabledVal).cloudSyncEnabled, false);
    assert.equal(resolveLaunchRingFlags('full', disabledVal).cloudSyncEnabled, false);
  }
  assert.equal(resolveLaunchRingFlags('phase1', 'true').cloudSyncEnabled, true);
  assert.equal(resolveLaunchRingFlags('full', '1').cloudSyncEnabled, true);
});

test('escapeCsvCell: enforces RFC 4180 quoting and OWASP formula-injection neutralization', () => {
  assert.equal(escapeCsvCell(null), '');
  assert.equal(escapeCsvCell(undefined), '');
  assert.equal(escapeCsvCell('Chandler'), 'Chandler');
  assert.equal(escapeCsvCell(425.5), '425.5');
  assert.equal(escapeCsvCell('North, Block A'), '"North, Block A"');
  assert.equal(escapeCsvCell('Quote "test"'), '"Quote ""test"""');
  assert.equal(escapeCsvCell('Line1\nLine2'), '"Line1\nLine2"');

  assert.equal(escapeCsvCell('=CMD|"/C calc"!A0'), '"\'=CMD|""/C calc""!A0"');
  assert.equal(escapeCsvCell('+1+1'), "'+1+1");
  assert.equal(escapeCsvCell('-2+3'), "'-2+3");
  assert.equal(escapeCsvCell('@SUM(A1:A2)'), "'@SUM(A1:A2)");
  assert.equal(escapeCsvCell('  =1+1'), "'  =1+1");
});

test('buildHarvestLotsCsv: filters HARVEST_BATCH, sorts FIFO, and handles malformed JSON safely', () => {
  const result = buildHarvestLotsCsv(
    [
      {
        id: 'scan-1',
        recordType: 'YOLO_SCAN',
        title: 'Ignore non-harvest scan',
        createdAtMs: 500,
        syncStatus: 'SYNCED',
      },
      {
        id: 'hb-2',
        recordType: 'HARVEST_BATCH',
        title: 'Fallback title for bad JSON',
        createdAtMs: 2000,
        syncStatus: 'PENDING_UPLOAD',
        orchardFieldId: 'field-west',
        payloadJson: '{not-valid-json',
      },
      {
        id: 'hb-1',
        recordType: 'HARVEST_BATCH',
        title: 'Lot A',
        createdAtMs: 1000,
        syncStatus: 'SYNCED',
        syncedAtMs: 1500,
        orchardFieldId: 'field-north',
        payloadJson: JSON.stringify({
          lotCode: 'LOT-001',
          variety: 'Chandler',
          weightKg: 350.2,
          moisturePct: 8.1,
          hullSplitPct: 92,
          notes: '=HYPERLINK("https://evil.example"), dry',
        }),
      },
    ],
    new Date('2026-12-29T12:00:00Z')
  );

  assert.equal(result.rowCount, 2);
  assert.equal(result.filename, 'walnutiq-harvest-lots-2026-12-29.csv');
  const lines = result.csv.trimEnd().split('\r\n');
  assert.equal(lines.length, 3);
  assert.equal(
    lines[0],
    'localRecordId,lotCode,orchardFieldId,variety,weightKg,moisturePct,hullSplitPct,syncStatus,capturedAtIso,syncedAtIso,notes'
  );
  assert.equal(
    lines[1],
    'hb-1,LOT-001,field-north,Chandler,350.2,8.1,92,SYNCED,1970-01-01T00:00:01.000Z,1970-01-01T00:00:01.500Z,"\'=HYPERLINK(""https://evil.example""), dry"'
  );
  assert.equal(
    lines[2],
    'hb-2,,field-west,,,,,PENDING_UPLOAD,1970-01-01T00:00:02.000Z,,Fallback title for bad JSON'
  );
});

test('buildCloudHarvestLotsCsv: sorts authoritative cloud rows FIFO and escapes formulas', () => {
  const result = buildCloudHarvestLotsCsv(
    [
      {
        localRecordId: 'cloud-2',
        lotCode: 'LOT-02',
        variety: 'Howard',
        weightKg: 500,
        capturedAtMs: 2000,
        syncedAtMs: 3000,
        notes: 'Clean lot',
      },
      {
        localRecordId: 'cloud-1',
        lotCode: 'LOT-01',
        orchardFieldId: 'field-east',
        variety: 'Chandler',
        weightKg: 320,
        moisturePct: 7.4,
        hullSplitPct: 95,
        capturedAtMs: 1000,
        syncedAtMs: 2500,
        notes: '=SUM(A1:A2)',
      },
    ],
    new Date('2026-12-30T10:00:00Z')
  );

  assert.equal(result.rowCount, 2);
  assert.equal(result.filename, 'walnutiq-harvest-lots-2026-12-30.csv');
  const lines = result.csv.trimEnd().split('\r\n');
  assert.equal(
    lines[1],
    "cloud-1,LOT-01,field-east,Chandler,320,7.4,95,SYNCED,1970-01-01T00:00:01.000Z,1970-01-01T00:00:02.500Z,'=SUM(A1:A2)"
  );
  assert.equal(
    lines[2],
    'cloud-2,LOT-02,,Howard,500,,,SYNCED,1970-01-01T00:00:02.000Z,1970-01-01T00:00:03.000Z,Clean lot'
  );
});
