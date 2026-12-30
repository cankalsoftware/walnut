/**
 * Content: Pure EP-05 Harvest Lot CSV export builder with OWASP formula-injection escaping.
 * Zero runtime, service, UI, or platform imports (enforced by dependency-cruiser).
 * Functions: escapeCsvCell(value), buildHarvestLotsCsv(records, nowDate)
 */

export interface HarvestCsvRecordInput {
  id: string;
  recordType: string;
  title: string;
  createdAtMs: number;
  syncStatus: string;
  syncedAtMs?: number;
  orchardFieldId?: string;
  payloadJson?: string;
}

interface ParsedHarvestPayload {
  lotCode?: string;
  variety?: string;
  weightKg?: number;
  moisturePct?: number;
  hullSplitPct?: number;
  notes?: string;
}

const CSV_HEADER =
  'localRecordId,lotCode,orchardFieldId,variety,weightKg,moisturePct,hullSplitPct,syncStatus,capturedAtIso,syncedAtIso,notes';

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Escapes a CSV cell using RFC 4180 quoting and neutralizes spreadsheet formula injection.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const raw = String(value);
  const neutralized = FORMULA_PREFIX_RE.test(raw.trimStart())
    ? `'${raw}`
    : raw;
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

function formatIso(ms?: number): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return '';
  try {
    return new Date(ms).toISOString();
  } catch {
    return '';
  }
}

function parseHarvestPayload(payloadJson?: string): ParsedHarvestPayload {
  if (!payloadJson) return {};
  try {
    const parsed = JSON.parse(payloadJson) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as ParsedHarvestPayload;
    }
    return {};
  } catch {
    return {};
  }
}

function formatDateStamp(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Exports all `HARVEST_BATCH` records in deterministic FIFO (`createdAtMs ASC`) order.
 */
export function buildHarvestLotsCsv(
  records: readonly HarvestCsvRecordInput[],
  nowDate: Date = new Date()
): { csv: string; rowCount: number; filename: string } {
  const harvestRows = records
    .filter((r) => r.recordType === 'HARVEST_BATCH')
    .slice()
    .sort((a, b) => a.createdAtMs - b.createdAtMs);

  const lines = [CSV_HEADER];

  for (const row of harvestRows) {
    const payload = parseHarvestPayload(row.payloadJson);
    const cells = [
      row.id,
      payload.lotCode ?? '',
      row.orchardFieldId ?? '',
      payload.variety ?? '',
      payload.weightKg ?? '',
      payload.moisturePct ?? '',
      payload.hullSplitPct ?? '',
      row.syncStatus,
      formatIso(row.createdAtMs),
      formatIso(row.syncedAtMs),
      payload.notes ?? row.title,
    ];
    lines.push(cells.map(escapeCsvCell).join(','));
  }

  return {
    csv: `${lines.join('\r\n')}\r\n`,
    rowCount: harvestRows.length,
    filename: `walnutiq-harvest-lots-${formatDateStamp(nowDate)}.csv`,
  };
}

export interface CloudHarvestBatchInput {
  localRecordId: string;
  lotCode: string;
  orchardFieldId?: string;
  variety: string;
  weightKg: number;
  moisturePct?: number;
  hullSplitPct?: number;
  notes?: string;
  capturedAtMs: number;
  syncedAtMs: number;
}

/**
 * Authoritative EP-05 Harvest Lot CSV export built strictly from synced cloud
 * database rows (`convex/sync.ts` `listMyHarvestBatches`), sorted FIFO by `capturedAtMs ASC`.
 */
export function buildCloudHarvestLotsCsv(
  batches: readonly CloudHarvestBatchInput[],
  nowDate: Date = new Date()
): { csv: string; rowCount: number; filename: string } {
  const ordered = batches
    .slice()
    .sort((a, b) => a.capturedAtMs - b.capturedAtMs);

  const lines = [CSV_HEADER];

  for (const row of ordered) {
    const cells = [
      row.localRecordId,
      row.lotCode,
      row.orchardFieldId ?? '',
      row.variety,
      row.weightKg,
      row.moisturePct ?? '',
      row.hullSplitPct ?? '',
      'SYNCED',
      formatIso(row.capturedAtMs),
      formatIso(row.syncedAtMs),
      row.notes ?? '',
    ];
    lines.push(cells.map(escapeCsvCell).join(','));
  }

  return {
    csv: `${lines.join('\r\n')}\r\n`,
    rowCount: ordered.length,
    filename: `walnutiq-harvest-lots-${formatDateStamp(nowDate)}.csv`,
  };
}
