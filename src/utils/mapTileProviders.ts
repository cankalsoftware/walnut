export type MapTileProviderId =
  | 'esri_satellite'
  | 'osm_standard'
  | 'openfreemap'
  | 'opentopomap';

export interface MapTileProviderInfo {
  id: MapTileProviderId;
  shortLabel: string;
  label: string;
  description: string;
  requiresKey: boolean;
  attribution: string;
}

export const OPENFREEMAP_VECTOR_STYLE_URL =
  'https://tiles.openfreemap.org/styles/liberty';

export const MAP_TILE_PROVIDERS: MapTileProviderInfo[] = [
  {
    id: 'esri_satellite',
    shortLabel: 'Satellite (Free)',
    label: 'Esri World Imagery (Free Satellite • No Key)',
    description:
      'High-resolution aerial satellite photos to see tree rows & field borders with zero API key.',
    requiresKey: false,
    attribution: 'Esri, Maxar, Earthstar Geographics',
  },
  {
    id: 'openfreemap',
    shortLabel: 'OpenFreeMap (Free)',
    label: 'OpenFreeMap (100% Free Vector / Open Map • No Key)',
    description:
      'Free OpenFreeMap Liberty vector style on Web & OSM HOT raster tiles on mobile — zero API key or limits.',
    requiresKey: false,
    attribution: '© OpenFreeMap / © OpenStreetMap contributors',
  },
  {
    id: 'osm_standard',
    shortLabel: 'OSMaps (Free)',
    label: 'OpenStreetMap / OSMaps (Free Roads & Villages • No Key)',
    description:
      'Community-mapped rural roads, farm tracks, village names & parcels with zero API key.',
    requiresKey: false,
    attribution: '© OpenStreetMap contributors',
  },
  {
    id: 'opentopomap',
    shortLabel: 'Topo Slope (Free)',
    label: 'OpenTopoMap (Free Terrain & Contours • No Key)',
    description:
      'Shows hillside elevation contours, ridges & drainage valleys for irrigation planning (zero key).',
    requiresKey: false,
    attribution: '© OpenTopoMap (CC-BY-SA)',
  },
];

export function normalizeMapProviderId(
  raw?: string | null
): MapTileProviderId {
  switch (raw) {
    case 'esri_satellite':
    case 'osm_standard':
    case 'openfreemap':
    case 'opentopomap':
      return raw;
    default:
      return 'esri_satellite';
  }
}

export function getMapProviderMeta(
  provider: MapTileProviderId
): MapTileProviderInfo {
  return (
    MAP_TILE_PROVIDERS.find((p) => p.id === provider) ?? MAP_TILE_PROVIDERS[0]
  );
}

export function buildMapTileUrl(
  provider: MapTileProviderId,
  z: number,
  x: number,
  y: number
): string {
  switch (provider) {
    case 'osm_standard':
      return `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
    case 'openfreemap':
      return `https://a.tile.openstreetmap.fr/hot/${z}/${x}/${y}.png`;
    case 'opentopomap':
      return `https://a.tile.opentopomap.org/${z}/${x}/${y}.png`;
    case 'esri_satellite':
    default:
      return `https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
  }
}

export function latLngToTileFraction(lat: number, lng: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const clampedLat = Math.max(-85, Math.min(85, lat));
  const latRad = (clampedLat * Math.PI) / 180;
  const tx = ((lng + 180) / 360) * n;
  const ty =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { tx, ty, n };
}

export interface OfflineTileCoord {
  key: string;
  z: number;
  x: number;
  y: number;
  url: string;
}

export interface OfflineMapPackTileMap {
  [tileKey: string]: string;
}

export function buildOfflineTileKey(
  provider: MapTileProviderId,
  z: number,
  x: number,
  y: number
): string {
  return `${provider}:${z}:${x}:${y}`;
}

/**
 * Computes a compact fair-use set of free map tiles for a single orchard block:
 * 3x3 grid at z15 (neighborhood view) + 3x3 grid at z17 (close-up pin view) = max 18 tiles.
 */
export function computeFieldOfflineTileCoords(
  centerLat: number,
  centerLng: number,
  provider: MapTileProviderId,
  zooms: number[] = [15, 17]
): OfflineTileCoord[] {
  const safeProvider = normalizeMapProviderId(provider);
  const coords: OfflineTileCoord[] = [];
  const seen = new Set<string>();

  for (const rawZoom of zooms) {
    const z = Math.min(18, Math.max(11, Math.round(rawZoom)));
    const { tx, ty, n } = latLngToTileFraction(centerLat, centerLng, z);
    const cx = Math.floor(tx);
    const cy = Math.floor(ty);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const x = (((cx + dx) % n) + n) % n;
        const y = Math.max(0, Math.min(n - 1, cy + dy));
        const key = buildOfflineTileKey(safeProvider, z, x, y);
        if (seen.has(key)) continue;
        seen.add(key);
        coords.push({
          key,
          z,
          x,
          y,
          url: buildMapTileUrl(safeProvider, z, x, y),
        });
      }
    }
  }
  return coords;
}

export function getCachedTileDataUri(
  tiles: OfflineMapPackTileMap | null | undefined,
  provider: MapTileProviderId,
  z: number,
  x: number,
  y: number
): string | null {
  if (!tiles) return null;
  const key = buildOfflineTileKey(normalizeMapProviderId(provider), z, x, y);
  return tiles[key] ?? null;
}

export function tileFractionToLatLng(tx: number, ty: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const longitude = (tx / n) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * ty) / n)));
  const latitude = (latRad * 180) / Math.PI;
  return {
    latitude: Number(latitude.toFixed(6)),
    longitude: Number(longitude.toFixed(6)),
  };
}
