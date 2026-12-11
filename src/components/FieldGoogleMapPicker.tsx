import React, { useMemo, useRef, useState } from 'react';
import {
  Image,
  LayoutChangeEvent,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppColorPalette } from '../theme/colors';
import { useAppTheme } from '../providers/ThemeProvider';
import {
  BoundaryPin,
  generateRectPinsFromCenter,
  MAX_TREES_PER_SECTION,
  SUBSECTION_TREE_CAPACITY,
} from '../utils/orchardGeometry';
import { geocodeOrchardLocation } from '../services/weatherApiService';
import { useWalnutCloud } from '../providers/ConvexClerkProvider';
import {
  buildMapTileUrl,
  getMapProviderMeta,
  latLngToTileFraction,
  MAP_TILE_PROVIDERS,
  tileFractionToLatLng,
} from '../utils/mapTileProviders';
import {
  getCachedTileDataUri,
  loadFieldOfflineMapPack,
} from '../services/offlineMapCacheService';

interface FieldGoogleMapPickerProps {
  fieldId?: string;
  pins: BoundaryPin[];
  onChangePins: (pins: BoundaryPin[]) => void;
  initialCenter: { latitude: number; longitude: number };
  treeCount: number;
  locationLabel?: string;
  onLocationNameSuggested?: (name: string) => void;
}

const PIN_LABELS = [
  'Corner 1 (NW)',
  'Corner 2 (NE)',
  'Corner 3 (SE)',
  'Corner 4 (SW)',
];

const BASE_TILE_PX = 300;

function buildEdgeSegment(x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  const angleRad = Math.atan2(dy, dx);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  return {
    left: mx - length / 2,
    top: my - 1.25,
    width: length,
    angleRad,
  };
}

export function FieldGoogleMapPicker({
  fieldId,
  pins,
  onChangePins,
  initialCenter,
  treeCount,
  locationLabel,
  onLocationNameSuggested,
}: FieldGoogleMapPickerProps) {
  const { mapProvider, setMapProvider } = useWalnutCloud();
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const providerMeta = getMapProviderMeta(mapProvider);
  const cachedPack = useMemo(() => loadFieldOfflineMapPack(fieldId), [fieldId]);

  const [searchText, setSearchText] = useState(locationLabel ?? '');
  const [searching, setSearching] = useState(false);
  const [searchStatus, setSearchStatus] = useState<string | null>(null);
  const [interactionMode, setInteractionMode] = useState<'pins' | 'move'>('pins');
  const [zoom, setZoom] = useState<number>(17);
  const [viewportWidth, setViewportWidth] = useState(340);
  const viewportHeight = 290;

  const [activeCenter, setActiveCenter] = useState(() => {
    if (pins.length > 0) {
      return {
        latitude: pins.reduce((s, p) => s + p.latitude, 0) / pins.length,
        longitude: pins.reduce((s, p) => s + p.longitude, 0) / pins.length,
      };
    }
    return initialCenter;
  });

  // Live refs so multi-touch PanResponder never reads stale closures
  const centerRef = useRef(activeCenter);
  centerRef.current = activeCenter;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const pinsRef = useRef(pins);
  pinsRef.current = pins;
  const modeRef = useRef(interactionMode);
  modeRef.current = interactionMode;
  const viewportWRef = useRef(viewportWidth);
  viewportWRef.current = viewportWidth;

  const tileZoom = Math.min(18, Math.max(11, Math.round(zoom)));
  const renderedTilePx = Math.round(BASE_TILE_PX * Math.pow(2, zoom - tileZoom));
  const renderedTilePxRef = useRef(renderedTilePx);
  renderedTilePxRef.current = renderedTilePx;

  const gestureRef = useRef<{
    touchCount: number;
    startCenter: { latitude: number; longitude: number };
    startZoom: number;
    startMidX: number;
    startMidY: number;
    startPinchDist: number;
    tapX: number;
    tapY: number;
    movedSignificantly: boolean;
  }>({
    touchCount: 0,
    startCenter: activeCenter,
    startZoom: zoom,
    startMidX: 0,
    startMidY: 0,
    startPinchDist: 1,
    tapX: viewportWidth / 2,
    tapY: viewportHeight / 2,
    movedSignificantly: false,
  });

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const touches = evt.nativeEvent.touches;
          if (touches.length >= 2) {
            const [t0, t1] = [touches[0], touches[1]];
            gestureRef.current = {
              touchCount: 2,
              startCenter: centerRef.current,
              startZoom: zoomRef.current,
              startMidX: (t0.pageX + t1.pageX) / 2,
              startMidY: (t0.pageY + t1.pageY) / 2,
              startPinchDist: Math.max(
                20,
                Math.hypot(t1.pageX - t0.pageX, t1.pageY - t0.pageY)
              ),
              tapX: evt.nativeEvent.locationX ?? viewportWRef.current / 2,
              tapY: evt.nativeEvent.locationY ?? viewportHeight / 2,
              movedSignificantly: true,
            };
          } else {
            gestureRef.current = {
              touchCount: 1,
              startCenter: centerRef.current,
              startZoom: zoomRef.current,
              startMidX: touches[0]?.pageX ?? 0,
              startMidY: touches[0]?.pageY ?? 0,
              startPinchDist: 1,
              tapX: evt.nativeEvent.locationX ?? viewportWRef.current / 2,
              tapY: evt.nativeEvent.locationY ?? viewportHeight / 2,
              movedSignificantly: false,
            };
          }
        },
        onPanResponderMove: (evt, gs) => {
          const touches = evt.nativeEvent.touches;
          if (touches.length >= 2) {
            const [t0, t1] = [touches[0], touches[1]];
            const midX = (t0.pageX + t1.pageX) / 2;
            const midY = (t0.pageY + t1.pageY) / 2;
            const dist = Math.max(
              20,
              Math.hypot(t1.pageX - t0.pageX, t1.pageY - t0.pageY)
            );

            // Smoothly re-anchor baseline if user added second finger mid-gesture
            if (gestureRef.current.touchCount < 2) {
              gestureRef.current = {
                ...gestureRef.current,
                touchCount: 2,
                startCenter: centerRef.current,
                startZoom: zoomRef.current,
                startMidX: midX,
                startMidY: midY,
                startPinchDist: dist,
                movedSignificantly: true,
              };
              return;
            }

            const ratio = dist / gestureRef.current.startPinchDist;
            const nextZoom = Math.max(
              11,
              Math.min(18.5, gestureRef.current.startZoom + Math.log2(ratio))
            );
            const effTileZoom = Math.min(18, Math.max(11, Math.round(nextZoom)));
            const effTilePx =
              BASE_TILE_PX * Math.pow(2, nextZoom - effTileZoom);
            const baseFrac = latLngToTileFraction(
              gestureRef.current.startCenter.latitude,
              gestureRef.current.startCenter.longitude,
              effTileZoom
            );
            const dxPx = midX - gestureRef.current.startMidX;
            const dyPx = midY - gestureRef.current.startMidY;
            const nextCenter = tileFractionToLatLng(
              baseFrac.tx - dxPx / effTilePx,
              baseFrac.ty - dyPx / effTilePx,
              effTileZoom
            );
            setZoom(nextZoom);
            setActiveCenter(nextCenter);
            gestureRef.current.movedSignificantly = true;
            return;
          }

          // 1-finger drag pan
          const distMoved = Math.hypot(gs.dx, gs.dy);
          if (distMoved > 8) {
            gestureRef.current.movedSignificantly = true;
            const effTileZoom = Math.min(
              18,
              Math.max(11, Math.round(gestureRef.current.startZoom))
            );
            const effTilePx =
              BASE_TILE_PX * Math.pow(2, gestureRef.current.startZoom - effTileZoom);
            const baseFrac = latLngToTileFraction(
              gestureRef.current.startCenter.latitude,
              gestureRef.current.startCenter.longitude,
              effTileZoom
            );
            const nextCenter = tileFractionToLatLng(
              baseFrac.tx - gs.dx / effTilePx,
              baseFrac.ty - gs.dy / effTilePx,
              effTileZoom
            );
            setActiveCenter(nextCenter);
          }
        },
        onPanResponderRelease: () => {
          if (
            !gestureRef.current.movedSignificantly &&
            modeRef.current === 'pins'
          ) {
            const effZoom = tileZoom;
            const effPx = renderedTilePxRef.current;
            const centerFrac = latLngToTileFraction(
              centerRef.current.latitude,
              centerRef.current.longitude,
              effZoom
            );
            const dxPx = gestureRef.current.tapX - viewportWRef.current / 2;
            const dyPx = gestureRef.current.tapY - viewportHeight / 2;
            const coord = tileFractionToLatLng(
              centerFrac.tx + dxPx / effPx,
              centerFrac.ty + dyPx / effPx,
              effZoom
            );
            const currPins = pinsRef.current;
            onChangePins([
              ...currPins,
              {
                ...coord,
                label:
                  PIN_LABELS[currPins.length] ?? `Corner ${currPins.length + 1}`,
              },
            ]);
          }
          gestureRef.current.touchCount = 0;
        },
        onPanResponderTerminate: () => {
          gestureRef.current.touchCount = 0;
        },
      }),
    [tileZoom, onChangePins]
  );

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 40 && Math.abs(w - viewportWidth) > 4) {
      setViewportWidth(w);
    }
  };

  const mosaic = useMemo(() => {
    const { tx, ty, n } = latLngToTileFraction(
      activeCenter.latitude,
      activeCenter.longitude,
      tileZoom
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
        const cachedUri = getCachedTileDataUri(
          cachedPack?.tiles,
          mapProvider,
          tileZoom,
          xIdx,
          yIdx
        );
        tiles.push({
          key: `${mapProvider}-${tileZoom}-${xIdx}-${yIdx}`,
          url: cachedUri ?? buildMapTileUrl(mapProvider, tileZoom, xIdx, yIdx),
          row: dy + 1,
          col: dx + 1,
        });
      }
    }

    const leftOffset = viewportWidth / 2 - (1 + fracX) * renderedTilePx;
    const topOffset = viewportHeight / 2 - (1 + fracY) * renderedTilePx;

    const projectedPins = pins.map((pin, idx) => {
      const pFrac = latLngToTileFraction(pin.latitude, pin.longitude, tileZoom);
      const px = viewportWidth / 2 + (pFrac.tx - tx) * renderedTilePx;
      const py = viewportHeight / 2 + (pFrac.ty - ty) * renderedTilePx;
      return {
        idx,
        px,
        py,
        label: pin.label ?? PIN_LABELS[idx] ?? `Corner ${idx + 1}`,
      };
    });

    const polygonEdges =
      projectedPins.length >= 2
        ? projectedPins.map((p, i) => {
            const next = projectedPins[(i + 1) % projectedPins.length];
            return {
              key: `edge-${i}`,
              ...buildEdgeSegment(p.px, p.py, next.px, next.py),
            };
          })
        : [];

    const hasSubGrid =
      Math.ceil(Math.max(4, treeCount) / 4) > MAX_TREES_PER_SECTION;
    const subDivs = hasSubGrid
      ? Math.max(2, Math.ceil(Math.ceil(treeCount / 4) / SUBSECTION_TREE_CAPACITY))
      : 1;

    return {
      tx,
      ty,
      tiles,
      leftOffset,
      topOffset,
      projectedPins,
      polygonEdges,
      subDivs,
    };
  }, [mapProvider, cachedPack, activeCenter, tileZoom, renderedTilePx, pins, viewportWidth, treeCount]);

  const boundingRect = useMemo(() => {
    if (mosaic.projectedPins.length < 3) return null;
    const xs = mosaic.projectedPins.map((p) => p.px);
    const ys = mosaic.projectedPins.map((p) => p.py);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    return {
      left: minX,
      top: minY,
      width: Math.max(16, maxX - minX),
      height: Math.max(16, maxY - minY),
    };
  }, [mosaic.projectedPins]);

  const panByTiles = (dxTiles: number, dyTiles: number) => {
    const next = tileFractionToLatLng(
      mosaic.tx + dxTiles,
      mosaic.ty + dyTiles,
      tileZoom
    );
    setActiveCenter(next);
  };

  const handleSearchTown = async () => {
    const query = searchText.trim();
    if (query.length < 2) return;
    setSearching(true);
    setSearchStatus(null);
    const match = await geocodeOrchardLocation(query);
    setSearching(false);
    if (!match) {
      setSearchStatus('Town or village not found — try a nearby district name.');
      return;
    }
    setActiveCenter({ latitude: match.latitude, longitude: match.longitude });
    setZoom(16);
    setSearchStatus(
      `Jumped to ${match.resolvedName}. Drag or pinch to your field, then Move/Reset or Tap corners!`
    );
    onLocationNameSuggested?.(query);
  };

  const handleMoveResetFieldHere = () => {
    const starter = generateRectPinsFromCenter(
      activeCenter.latitude,
      activeCenter.longitude,
      2.0
    );
    onChangePins(starter);
  };

  return (
    <View style={styles.container}>
      {/* Village / Town Search Bar */}
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Find village or town (e.g. Tavas, Denizli)"
          placeholderTextColor={Colors.text.muted}
          returnKeyType="search"
          onSubmitEditing={() => void handleSearchTown()}
        />
        <TouchableOpacity
          style={styles.searchBtn}
          onPress={() => void handleSearchTown()}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Ionicons name="search" size={16} color="#FFFFFF" />
          <Text style={styles.searchBtnText}>{searching ? '...' : 'Find'}</Text>
        </TouchableOpacity>
      </View>

      {searchStatus && <Text style={styles.searchStatusText}>{searchStatus}</Text>}

      {/* Free Map Provider Switcher Bar */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.providerStrip}
      >
        {MAP_TILE_PROVIDERS.map((prov) => {
          const active = prov.id === mapProvider;
          return (
            <TouchableOpacity
              key={prov.id}
              style={[styles.providerPill, active && styles.providerPillActive]}
              onPress={() => setMapProvider(prov.id)}
            >
              <Text
                style={[
                  styles.providerPillText,
                  active && styles.providerPillTextActive,
                ]}
              >
                {prov.shortLabel}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Mode Switcher: Drop Pins vs Move Map Only */}
      <View style={styles.modeRow}>
        <TouchableOpacity
          style={[
            styles.modeBtn,
            interactionMode === 'pins' && styles.modeBtnActive,
          ]}
          onPress={() => setInteractionMode('pins')}
        >
          <Ionicons
            name="pin"
            size={15}
            color={interactionMode === 'pins' ? '#FFFFFF' : Colors.walnutGreen[900]}
          />
          <Text
            style={[
              styles.modeBtnText,
              interactionMode === 'pins' && styles.modeBtnTextActive,
            ]}
          >
            Tap to Drop Pins (+Drag Move)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.modeBtn,
            interactionMode === 'move' && styles.modeBtnActive,
          ]}
          onPress={() => setInteractionMode('move')}
        >
          <Ionicons
            name="hand-left"
            size={15}
            color={interactionMode === 'move' ? '#FFFFFF' : Colors.walnutGreen[900]}
          />
          <Text
            style={[
              styles.modeBtnText,
              interactionMode === 'move' && styles.modeBtnTextActive,
            ]}
          >
            Move / Pan Only
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.providerCaption}>
        Active Layer: {providerMeta.label} • Drag with 1 finger or pinch/pan with 2 fingers
      </Text>

      {/* Multi-Touch Slippy-Map Canvas (2-Finger Pinch-Zoom & Pan + 1-Finger Drag) */}
      <View
        style={[
          styles.mapFrame,
          {
            backgroundColor:
              mapProvider === 'esri_satellite' ? '#253320' : '#E7EDE2',
          },
        ]}
      >
        <View
          style={[styles.canvas, { height: viewportHeight }]}
          onLayout={handleLayout}
          {...panResponder.panHandlers}
        >
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: mosaic.leftOffset,
              top: mosaic.topOffset,
              width: renderedTilePx * 3,
              height: renderedTilePx * 3,
            }}
          >
            {mosaic.tiles.map((t) => (
              <Image
                key={t.key}
                source={{ uri: t.url }}
                style={{
                  position: 'absolute',
                  left: t.col * renderedTilePx,
                  top: t.row * renderedTilePx,
                  width: renderedTilePx,
                  height: renderedTilePx,
                }}
                resizeMode="cover"
              />
            ))}
          </View>

          <View
            pointerEvents="none"
            style={[
              styles.centerCrosshair,
              { left: viewportWidth / 2 - 9, top: viewportHeight / 2 - 9 },
            ]}
          />

          {mosaic.polygonEdges.map((edge) => (
            <View
              key={edge.key}
              pointerEvents="none"
              style={[
                styles.polyEdge,
                {
                  left: edge.left,
                  top: edge.top,
                  width: edge.width,
                  transform: [{ rotate: `${edge.angleRad}rad` }],
                },
              ]}
            />
          ))}

          {boundingRect && (
            <View
              pointerEvents="none"
              style={[
                styles.polyBox,
                {
                  left: boundingRect.left,
                  top: boundingRect.top,
                  width: boundingRect.width,
                  height: boundingRect.height,
                },
              ]}
            >
              <View style={styles.crossV} />
              <View style={styles.crossH} />
            </View>
          )}

          {mosaic.projectedPins.map((p) => (
            <View
              key={`pin-${p.idx}`}
              pointerEvents="none"
              style={[styles.pinBadge, { left: p.px - 12, top: p.py - 12 }]}
            >
              <Text style={styles.pinBadgeText}>{p.idx + 1}</Text>
            </View>
          ))}
        </View>

        <View style={styles.zoomControls}>
          <TouchableOpacity
            accessibilityLabel="Zoom In Map"
            style={styles.zoomBtn}
            onPress={() => setZoom((z) => Math.min(18.5, Number((z + 0.75).toFixed(2))))}
          >
            <Ionicons name="add" size={20} color={Colors.walnutGreen[900]} />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityLabel="Zoom Out Map"
            style={styles.zoomBtn}
            onPress={() => setZoom((z) => Math.max(11, Number((z - 0.75).toFixed(2))))}
          >
            <Ionicons name="remove" size={20} color={Colors.walnutGreen[900]} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Directional Pan Controls */}
      <View style={styles.panRow}>
        <TouchableOpacity
          style={styles.panBtn}
          onPress={() => panByTiles(-0.4, 0)}
        >
          <Ionicons name="arrow-back" size={16} color={Colors.walnutGreen[900]} />
          <Text style={styles.panBtnText}>West</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.panBtn}
          onPress={() => panByTiles(0, -0.4)}
        >
          <Ionicons name="arrow-up" size={16} color={Colors.walnutGreen[900]} />
          <Text style={styles.panBtnText}>North</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.panBtn}
          onPress={() => panByTiles(0, 0.4)}
        >
          <Ionicons name="arrow-down" size={16} color={Colors.walnutGreen[900]} />
          <Text style={styles.panBtnText}>South</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.panBtn}
          onPress={() => panByTiles(0.4, 0)}
        >
          <Ionicons name="arrow-forward" size={16} color={Colors.walnutGreen[900]} />
          <Text style={styles.panBtnText}>East</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.toolbar}>
        <Text style={styles.hintText}>
          Zoom {zoom.toFixed(1)} • {pins.length} corner(s) placed (need 3+)
        </Text>
        <View style={styles.btnRow}>
          <TouchableOpacity
            style={styles.toolBtnPrimary}
            onPress={handleMoveResetFieldHere}
          >
            <Ionicons name="locate" size={16} color="#FFFFFF" />
            <Text style={styles.toolBtnPrimaryText}>
              Move / Reset Field Here
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.toolBtn}
            onPress={() => onChangePins(pins.slice(0, -1))}
            disabled={pins.length === 0}
          >
            <Ionicons
              name="arrow-undo-outline"
              size={16}
              color={Colors.walnutGreen[800]}
            />
            <Text style={styles.toolBtnText}>Undo</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.toolBtn}
            onPress={() => onChangePins([])}
            disabled={pins.length === 0}
          >
            <Ionicons
              name="trash-outline"
              size={16}
              color={Colors.walnutShell[700]}
            />
            <Text style={styles.toolBtnText}>Clear</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const createStyles = (Colors: AppColorPalette) =>
  StyleSheet.create({
  container: {
    marginTop: 8,
    marginBottom: 8,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  searchInput: {
    flex: 1,
    minHeight: 42,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    fontSize: 13,
    backgroundColor: Colors.surface.card,
    color: Colors.walnutGreen[900],
  },
  searchBtn: {
    minHeight: 42,
    minWidth: 74,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.walnutGreen[700],
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  searchBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  searchStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.walnutGreen[800],
    marginBottom: 6,
  },
  providerStrip: {
    gap: 6,
    paddingBottom: 6,
  },
  providerPill: {
    minHeight: 40,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.walnutGreen[50],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
  providerPillActive: {
    backgroundColor: Colors.walnutGreen[700],
    borderColor: Colors.walnutGreen[800],
  },
  providerPillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  providerPillTextActive: {
    color: '#FFFFFF',
  },
  modeRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 6,
  },
  modeBtn: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 10,
    backgroundColor: Colors.walnutGreen[50],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    paddingHorizontal: 8,
  },
  modeBtnActive: {
    backgroundColor: Colors.walnutGreen[800],
    borderColor: Colors.walnutGreen[900],
  },
  modeBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  modeBtnTextActive: {
    color: '#FFFFFF',
  },
  providerCaption: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.text.secondary,
    marginBottom: 6,
  },
  mapFrame: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: Colors.walnutGreen[300],
    position: 'relative',
  },
  canvas: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  centerCrosshair: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#FFD54F',
    backgroundColor: 'rgba(20, 42, 18, 0.35)',
  },
  polyEdge: {
    position: 'absolute',
    height: 2.5,
    backgroundColor: '#22C55E',
  },
  polyBox: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(255, 213, 79, 0.7)',
    backgroundColor: 'rgba(107, 158, 88, 0.16)',
  },
  crossV: {
    position: 'absolute',
    left: '50%',
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: '#FFD54F',
  },
  crossH: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    height: 1.5,
    backgroundColor: '#FFD54F',
  },
  pinBadge: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#15803D',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  zoomControls: {
    position: 'absolute',
    right: 8,
    top: 8,
    gap: 6,
  },
  zoomBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: Colors.surface.card,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
  panRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  panBtn: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.walnutGreen[100],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    borderRadius: 9,
  },
  panBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  toolbar: {
    marginTop: 8,
    gap: 8,
  },
  hintText: {
    fontSize: 11.5,
    color: Colors.walnutShell[700],
    fontWeight: '700',
  },
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  toolBtnPrimary: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.walnutGreen[700],
  },
  toolBtnPrimaryText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  toolBtn: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.walnutGreen[50],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
  },
  toolBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.walnutGreen[900],
  },
});
