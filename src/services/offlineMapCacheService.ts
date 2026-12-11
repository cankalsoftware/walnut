import {
  MapTileProviderId,
  OfflineMapPackTileMap,
  computeFieldOfflineTileCoords,
  getCachedTileDataUri,
  normalizeMapProviderId,
} from '../utils/mapTileProviders';
import {
  OfflineMapPackRecord,
  getOfflineMapPackInSqlite,
  saveOfflineMapPackInSqlite,
} from './sqliteCache';

export { getCachedTileDataUri };

export interface ParsedOfflineMapPack {
  fieldId: string;
  locationName: string;
  provider: MapTileProviderId;
  tileCount: number;
  downloadedAtMs: number;
  tiles: OfflineMapPackTileMap;
}

export function parseOfflineMapPack(
  record: OfflineMapPackRecord | null
): ParsedOfflineMapPack | null {
  if (!record) return null;
  try {
    const tiles = JSON.parse(record.tilesJson) as OfflineMapPackTileMap;
    return {
      fieldId: record.fieldId,
      locationName: record.locationName,
      provider: normalizeMapProviderId(record.provider),
      tileCount: record.tileCount,
      downloadedAtMs: record.downloadedAtMs,
      tiles,
    };
  } catch {
    return null;
  }
}

export function loadFieldOfflineMapPack(
  fieldId?: string | null
): ParsedOfflineMapPack | null {
  if (!fieldId) return null;
  return parseOfflineMapPack(getOfflineMapPackInSqlite(fieldId));
}

async function blobToDataUri(blob: Blob): Promise<string> {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to serialize map tile blob.'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

async function fetchTileAsDataUri(url: string): Promise<string | null> {
  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 7500) : null;
  try {
    const resp = await fetch(url, {
      signal: controller?.signal,
      headers: { Accept: 'image/png,image/jpeg,image/*,*/*' },
    });
    if (!resp.ok) return null;
    const blob = await resp.blob();
    if (!blob || blob.size === 0) return null;
    return await blobToDataUri(blob);
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Downloads up to 18 free map tiles (z15 neighborhood + z17 close-up) around
 * an orchard block and persists them locally in SQLite for zero-signal guidance.
 */
export async function downloadOfflineMapPackForField(params: {
  fieldId: string;
  locationName: string;
  centerLat: number;
  centerLng: number;
  provider: MapTileProviderId;
}): Promise<{ ok: boolean; tileCount: number; message: string }> {
  const safeProvider = normalizeMapProviderId(params.provider);
  const zooms = [15, 17];
  const coords = computeFieldOfflineTileCoords(
    params.centerLat,
    params.centerLng,
    safeProvider,
    zooms
  );

  const tiles: OfflineMapPackTileMap = {};
  for (const coord of coords) {
    const dataUri = await fetchTileAsDataUri(coord.url);
    if (dataUri) {
      tiles[coord.key] = dataUri;
    }
  }

  const tileCount = Object.keys(tiles).length;
  if (tileCount === 0) {
    return {
      ok: false,
      tileCount: 0,
      message:
        'Could not reach free tile server right now; field coordinates remain saved locally.',
    };
  }

  saveOfflineMapPackInSqlite({
    fieldId: params.fieldId,
    locationName: params.locationName,
    provider: safeProvider,
    centerLat: params.centerLat,
    centerLng: params.centerLng,
    zoomLevelsJson: JSON.stringify(zooms),
    tilesJson: JSON.stringify(tiles),
    tileCount,
    downloadedAtMs: Date.now(),
  });

  return {
    ok: true,
    tileCount,
    message: `Saved ${tileCount} free offline map tiles locally for "${params.locationName}".`,
  };
}
