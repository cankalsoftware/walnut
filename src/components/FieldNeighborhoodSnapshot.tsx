import React, { useMemo, useState } from 'react';
import {
  Image,
  LayoutChangeEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppColorPalette } from '../theme/colors';
import { useAppTheme } from '../providers/ThemeProvider';
import { BoundaryPin } from '../utils/orchardGeometry';
import { useWalnutCloud } from '../providers/ConvexClerkProvider';
import {
  buildMapTileUrl,
  getMapProviderMeta,
  latLngToTileFraction,
} from '../utils/mapTileProviders';

interface FieldNeighborhoodSnapshotProps {
  centerLat: number;
  centerLng: number;
  pins?: BoundaryPin[];
  locationName: string;
  areaHectares: number;
  areaM2?: number;
  onPressOpenMap?: () => void;
  compact?: boolean;
}

const NEIGHBORHOOD_ZOOM = 15; // 2 levels out from close-up z17 = 4x zoomed out to show neighbor fields
const TILE_SIZE_PX = 220;

export function FieldNeighborhoodSnapshot({
  centerLat,
  centerLng,
  pins = [],
  locationName,
  areaHectares,
  areaM2,
  onPressOpenMap,
  compact = false,
}: FieldNeighborhoodSnapshotProps) {
  const { mapProvider, adminGoogleMapsApiKey } = useWalnutCloud();
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const [viewportWidth, setViewportWidth] = useState(320);
  const [googleStaticFailed, setGoogleStaticFailed] = useState(false);

  const viewportHeight = compact ? 150 : 185;
  const providerMeta = getMapProviderMeta(mapProvider);
  const googleApiKey =
    adminGoogleMapsApiKey ||
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ||
    '';
  const safeAreaM2 = areaM2 ?? Math.round((areaHectares || 0) * 10000);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 40 && Math.abs(w - viewportWidth) > 4) {
      setViewportWidth(w);
    }
  };

  // Web Mercator 3x3 mosaic of zoom-15 tiles centered pixel-exact on field
  const tileMosaic = useMemo(() => {
    const { tx, ty, n } = latLngToTileFraction(
      centerLat,
      centerLng,
      NEIGHBORHOOD_ZOOM
    );
    const baseX = Math.floor(tx);
    const baseY = Math.floor(ty);
    const fracX = tx - baseX;
    const fracY = ty - baseY;

    const tiles: Array<{ key: string; url: string; row: number; col: number }> =
      [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xIdx = (((baseX + dx) % n) + n) % n;
        const yIdx = Math.max(0, Math.min(n - 1, baseY + dy));
        tiles.push({
          key: `${mapProvider}-${NEIGHBORHOOD_ZOOM}-${xIdx}-${yIdx}`,
          url: buildMapTileUrl(mapProvider, NEIGHBORHOOD_ZOOM, xIdx, yIdx),
          row: dy + 1,
          col: dx + 1,
        });
      }
    }

    const leftOffset = viewportWidth / 2 - (1 + fracX) * TILE_SIZE_PX;
    const topOffset = viewportHeight / 2 - (1 + fracY) * TILE_SIZE_PX;

    const projectedPins = pins.map((pin, idx) => {
      const pFrac = latLngToTileFraction(
        pin.latitude,
        pin.longitude,
        NEIGHBORHOOD_ZOOM
      );
      const px = viewportWidth / 2 + (pFrac.tx - tx) * TILE_SIZE_PX;
      const py = viewportHeight / 2 + (pFrac.ty - ty) * TILE_SIZE_PX;
      return {
        idx,
        px,
        py,
        label: pin.label ?? `Corner ${idx + 1}`,
      };
    });

    return {
      tiles,
      leftOffset,
      topOffset,
      projectedPins,
    };
  }, [mapProvider, centerLat, centerLng, pins, viewportWidth, viewportHeight]);

  // Bounding highlight box around projected pins
  const highlightBox = useMemo(() => {
    const valid = tileMosaic.projectedPins;
    if (valid.length < 3) {
      return {
        left: viewportWidth / 2 - 18,
        top: viewportHeight / 2 - 18,
        width: 36,
        height: 36,
      };
    }
    const xs = valid.map((p) => p.px);
    const ys = valid.map((p) => p.py);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const w = Math.max(24, maxX - minX);
    const h = Math.max(24, maxY - minY);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    return {
      left: cx - w / 2,
      top: cy - h / 2,
      width: w,
      height: h,
    };
  }, [tileMosaic.projectedPins, viewportWidth, viewportHeight]);

  const googleStaticUrl = useMemo(() => {
    if (mapProvider !== 'google_hybrid' || !googleApiKey || googleStaticFailed) {
      return null;
    }
    const pathCoords =
      pins.length >= 3
        ? [...pins, pins[0]]
            .map((p) => `${p.latitude.toFixed(6)},${p.longitude.toFixed(6)}`)
            .join('|')
        : '';
    const pathParam = pathCoords
      ? `&path=color:0x4CAF50FF|weight:3|fillcolor:0x6B9E5855|${encodeURIComponent(pathCoords)}`
      : '';
    return `https://maps.googleapis.com/maps/api/staticmap?center=${centerLat.toFixed(6)},${centerLng.toFixed(6)}&zoom=${NEIGHBORHOOD_ZOOM}&size=640x360&scale=2&maptype=hybrid${pathParam}&markers=color:green|label:F|${centerLat.toFixed(6)},${centerLng.toFixed(6)}&key=${encodeURIComponent(googleApiKey)}`;
  }, [mapProvider, googleApiKey, googleStaticFailed, centerLat, centerLng, pins]);

  const Wrapper: React.ComponentType<any> = onPressOpenMap
    ? TouchableOpacity
    : View;

  return (
    <Wrapper
      style={styles.card}
      onPress={onPressOpenMap}
      activeOpacity={0.9}
    >
      <View style={styles.topHeader}>
        <View style={styles.namePill}>
          <Ionicons name="location" size={13} color="#FFFFFF" />
          <Text style={styles.namePillText} numberOfLines={1}>
            {locationName || 'Named Orchard Location'}
          </Text>
        </View>
        <View style={styles.zoomBadge}>
          <Text style={styles.zoomBadgeText}>
            4× Neighbor Fields • {providerMeta.shortLabel}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.mapViewport,
          {
            height: viewportHeight,
            backgroundColor:
              mapProvider === 'esri_satellite' || mapProvider === 'google_hybrid'
                ? '#2E3B27'
                : '#E7EDE2',
          },
        ]}
        onLayout={handleLayout}
      >
        {googleStaticUrl ? (
          <Image
            source={{ uri: googleStaticUrl }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            onError={() => setGoogleStaticFailed(true)}
          />
        ) : (
          <View
            style={{
              position: 'absolute',
              left: tileMosaic.leftOffset,
              top: tileMosaic.topOffset,
              width: TILE_SIZE_PX * 3,
              height: TILE_SIZE_PX * 3,
            }}
          >
            {tileMosaic.tiles.map((t) => (
              <Image
                key={t.key}
                source={{ uri: t.url }}
                style={{
                  position: 'absolute',
                  left: t.col * TILE_SIZE_PX,
                  top: t.row * TILE_SIZE_PX,
                  width: TILE_SIZE_PX,
                  height: TILE_SIZE_PX,
                }}
                resizeMode="cover"
              />
            ))}
          </View>
        )}

        {/* Highlighted Pinned Field Footprint in Center of Neighboring Fields */}
        {!googleStaticUrl && (
          <>
            <View
              pointerEvents="none"
              style={[
                styles.fieldOverlayBox,
                {
                  left: highlightBox.left,
                  top: highlightBox.top,
                  width: highlightBox.width,
                  height: highlightBox.height,
                },
              ]}
            />
            {tileMosaic.projectedPins.map((p) => (
              <View
                key={`dot-${p.idx}`}
                pointerEvents="none"
                style={[
                  styles.pinDot,
                  { left: p.px - 4, top: p.py - 4 },
                ]}
              />
            ))}
            <View
              pointerEvents="none"
              style={[
                styles.centerPinTag,
                {
                  left: Math.max(
                    8,
                    Math.min(viewportWidth - 130, viewportWidth / 2 - 52)
                  ),
                  top: Math.max(8, highlightBox.top - 26),
                },
              ]}
            >
              <Text style={styles.centerPinTagText} numberOfLines={1}>
                📍 {locationName || 'My Field'}
              </Text>
            </View>
          </>
        )}

        {/* Compass Badge */}
        <View style={styles.compassBadge}>
          <Ionicons name="compass-outline" size={12} color="#FFFFFF" />
          <Text style={styles.compassText}>N</Text>
        </View>

        {/* Bottom Snapshot Info Strip */}
        <View style={styles.bottomOverlay}>
          <Text style={styles.bottomAreaText}>
            {areaHectares} ha ({safeAreaM2.toLocaleString()} m²) • Weather Synced
          </Text>
          {onPressOpenMap && (
            <View style={styles.adjustTag}>
              <Ionicons name="map-outline" size={12} color="#FFFFFF" />
              <Text style={styles.adjustTagText}>Adjust Pins</Text>
            </View>
          )}
        </View>
      </View>
    </Wrapper>
  );
}

const createStyles = (Colors: AppColorPalette) =>
  StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    backgroundColor: Colors.surface.cardTinted,
    overflow: 'hidden',
    marginBottom: 10,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: '#294A1F',
    flexWrap: 'wrap',
  },
  namePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  namePillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  zoomBadge: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  zoomBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#ECF7E5',
  },
  mapViewport: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  fieldOverlayBox: {
    position: 'absolute',
    borderWidth: 2.5,
    borderColor: '#FFD54F',
    backgroundColor: 'rgba(107, 158, 88, 0.34)',
    borderRadius: 4,
  },
  pinDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4ADE80',
    borderWidth: 1.5,
    borderColor: '#052E16',
  },
  centerPinTag: {
    position: 'absolute',
    backgroundColor: 'rgba(20, 42, 18, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#FFD54F',
  },
  centerPinTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  compassBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(17, 24, 15, 0.72)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  compassText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  bottomOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: 'rgba(17, 28, 15, 0.78)',
  },
  bottomAreaText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  adjustTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.walnutGreen[600],
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  adjustTagText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
