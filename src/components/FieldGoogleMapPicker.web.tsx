import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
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
} from '../utils/orchardGeometry';
import { geocodeOrchardLocation } from '../services/weatherApiService';
import { useWalnutCloud } from '../providers/ConvexClerkProvider';
import {
  getMapProviderMeta,
  MAP_TILE_PROVIDERS,
  OPENFREEMAP_VECTOR_STYLE_URL,
} from '../utils/mapTileProviders';

interface FieldGoogleMapPickerProps {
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

function buildMapLibreHtml(params: {
  initialCenter: { latitude: number; longitude: number };
  initialZoom: number;
  initialProvider: string;
}): string {
  const safeLat = Number(params.initialCenter.latitude) || 38.5449;
  const safeLng = Number(params.initialCenter.longitude) || -121.7405;
  const safeZoom = Number(params.initialZoom) || 16.5;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=5,user-scalable=yes" />
<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" />
<script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
<style>
  html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; font-family: system-ui, -apple-system, sans-serif; background: #e8efe2; }
  .corner-pin {
    width: 26px; height: 26px; border-radius: 13px;
    background: #15803d; color: #ffffff; font-size: 11px; font-weight: 900;
    border: 2px solid #ffffff; box-shadow: 0 2px 6px rgba(0,0,0,0.38);
    display: flex; align-items: center; justify-content: center;
    cursor: grab; user-select: none;
  }
  .corner-pin:active { cursor: grabbing; background: #166534; }
  .center-reticle {
    position: fixed; left: 50%; top: 50%; width: 18px; height: 18px;
    margin-left: -9px; margin-top: -9px; border-radius: 9px;
    border: 2px solid #ffd54f; background: rgba(20,42,18,0.28);
    pointer-events: none; z-index: 5;
  }
  #fallback { display: none; padding: 18px; color: #1a2616; font-size: 13px; font-weight: 700; text-align: center; }
</style>
</head>
<body>
<div id="map"></div>
<div class="center-reticle" title="Map center"></div>
<div id="fallback">Interactive MapLibre GL engine loading... check network access if tiles are blocked.</div>
<script>
(function() {
  if (typeof maplibregl === 'undefined') {
    document.getElementById('map').style.display = 'none';
    document.getElementById('fallback').style.display = 'block';
    return;
  }

  function makeRasterStyle(tiles, maxzoom) {
    return {
      version: 8,
      sources: {
        rasterTiles: {
          type: 'raster',
          tiles: tiles,
          tileSize: 256,
          maxzoom: maxzoom || 19
        }
      },
      layers: [
        { id: 'raster-layer', type: 'raster', source: 'rasterTiles' }
      ]
    };
  }

  function getStyleForProvider(provider) {
    if (provider === 'openfreemap') return '${OPENFREEMAP_VECTOR_STYLE_URL}';
    if (provider === 'osm_standard') return makeRasterStyle(['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], 19);
    if (provider === 'opentopomap') return makeRasterStyle(['https://a.tile.opentopomap.org/{z}/{x}/{y}.png'], 17);
    if (provider === 'google_hybrid') return makeRasterStyle(['https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}'], 19);
    return makeRasterStyle(['https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], 19);
  }

  var state = {
    provider: '${params.initialProvider}',
    pins: [],
    interactionMode: 'pins',
    lastFlySeq: 0
  };
  var markers = [];

  var map = new maplibregl.Map({
    container: 'map',
    style: getStyleForProvider(state.provider),
    center: [${safeLng}, ${safeLat}],
    zoom: ${safeZoom},
    attributionControl: true
  });

  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  // Ensure 1-finger pan, 2-finger pinch zoom & rotate disabled for effortless agricultural panning
  map.dragRotate.disable();
  map.touchZoomRotate.enable();
  map.touchZoomRotate.disableRotation();

  function buildGeoJson() {
    var polyFeatures = [];
    var crossFeatures = [];
    if (state.pins.length >= 3) {
      var ring = state.pins.map(function(p) { return [p.longitude, p.latitude]; });
      ring.push([state.pins[0].longitude, state.pins[0].latitude]);
      polyFeatures.push({
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [ring] }
      });

      var lats = state.pins.map(function(p) { return p.latitude; });
      var lngs = state.pins.map(function(p) { return p.longitude; });
      var minLat = Math.min.apply(null, lats);
      var maxLat = Math.max.apply(null, lats);
      var minLng = Math.min.apply(null, lngs);
      var maxLng = Math.max.apply(null, lngs);
      var midLat = (minLat + maxLat) / 2;
      var midLng = (minLng + maxLng) / 2;
      crossFeatures.push(
        { type: 'Feature', geometry: { type: 'LineString', coordinates: [[midLng, minLat], [midLng, maxLat]] } },
        { type: 'Feature', geometry: { type: 'LineString', coordinates: [[minLng, midLat], [maxLng, midLat]] } }
      );
    }
    return {
      poly: { type: 'FeatureCollection', features: polyFeatures },
      cross: { type: 'FeatureCollection', features: crossFeatures }
    };
  }

  function syncOverlaySources() {
    if (!map.isStyleLoaded()) return;
    var gj = buildGeoJson();
    if (!map.getSource('field-poly')) {
      map.addSource('field-poly', { type: 'geojson', data: gj.poly });
      map.addLayer({
        id: 'field-poly-fill',
        type: 'fill',
        source: 'field-poly',
        paint: { 'fill-color': '#22c55e', 'fill-opacity': 0.28 }
      });
      map.addLayer({
        id: 'field-poly-line',
        type: 'line',
        source: 'field-poly',
        paint: { 'line-color': '#16a34a', 'line-width': 3 }
      });
    } else {
      map.getSource('field-poly').setData(gj.poly);
    }

    if (!map.getSource('field-cross')) {
      map.addSource('field-cross', { type: 'geojson', data: gj.cross });
      map.addLayer({
        id: 'field-cross-line',
        type: 'line',
        source: 'field-cross',
        paint: { 'line-color': '#ffd54f', 'line-width': 2, 'line-dasharray': [3, 2] }
      });
    } else {
      map.getSource('field-cross').setData(gj.cross);
    }
  }

  function rebuildMarkers() {
    markers.forEach(function(m) { m.remove(); });
    markers = state.pins.map(function(pin, idx) {
      var el = document.createElement('div');
      el.className = 'corner-pin';
      el.textContent = String(idx + 1);
      el.title = (pin.label || ('Corner ' + (idx + 1))) + ' (drag to move)';
      var marker = new maplibregl.Marker({ element: el, draggable: true })
        .setLngLat([pin.longitude, pin.latitude])
        .addTo(map);
      marker.on('dragend', function() {
        var ll = marker.getLngLat();
        var next = state.pins.map(function(p, i) {
          if (i !== idx) return p;
          return {
            latitude: Number(ll.lat.toFixed(6)),
            longitude: Number(ll.lng.toFixed(6)),
            label: p.label
          };
        });
        state.pins = next;
        syncOverlaySources();
        window.parent.postMessage({ type: 'PINS_CHANGED', pins: next }, '*');
      });
      return marker;
    });
    syncOverlaySources();
  }

  map.on('load', function() {
    rebuildMarkers();
    window.parent.postMessage({ type: 'MAP_READY' }, '*');
  });

  map.on('style.load', function() {
    syncOverlaySources();
  });

  map.on('moveend', function() {
    var c = map.getCenter();
    window.parent.postMessage({
      type: 'CAMERA_CHANGED',
      center: { latitude: Number(c.lat.toFixed(6)), longitude: Number(c.lng.toFixed(6)) },
      zoom: Number(map.getZoom().toFixed(2))
    }, '*');
  });

  map.on('click', function(e) {
    if (state.interactionMode !== 'pins') return;
    var labels = ['Corner 1 (NW)', 'Corner 2 (NE)', 'Corner 3 (SE)', 'Corner 4 (SW)'];
    var nextPin = {
      latitude: Number(e.lngLat.lat.toFixed(6)),
      longitude: Number(e.lngLat.lng.toFixed(6)),
      label: labels[state.pins.length] || ('Corner ' + (state.pins.length + 1))
    };
    state.pins = state.pins.concat([nextPin]);
    rebuildMarkers();
    window.parent.postMessage({ type: 'PINS_CHANGED', pins: state.pins }, '*');
  });

  window.addEventListener('message', function(ev) {
    var data = ev.data || {};
    if (data.type !== 'SET_STATE') return;
    if (data.provider && data.provider !== state.provider) {
      state.provider = data.provider;
      map.setStyle(getStyleForProvider(state.provider));
    }
    if (data.interactionMode) {
      state.interactionMode = data.interactionMode;
      map.getCanvas().style.cursor = state.interactionMode === 'pins' ? 'crosshair' : 'grab';
    }
    if (Array.isArray(data.pins)) {
      if (JSON.stringify(data.pins) !== JSON.stringify(state.pins)) {
        state.pins = data.pins;
        rebuildMarkers();
      }
    }
    if (typeof data.flySeq === 'number' && data.flySeq > state.lastFlySeq && data.center) {
      state.lastFlySeq = data.flySeq;
      map.flyTo({
        center: [data.center.longitude, data.center.latitude],
        zoom: data.zoom || map.getZoom(),
        essential: true,
        duration: 500
      });
    }
  });
})();
</script>
</body>
</html>`;
}

export function FieldGoogleMapPicker({
  pins,
  onChangePins,
  initialCenter,
  locationLabel,
  onLocationNameSuggested,
}: FieldGoogleMapPickerProps) {
  const { mapProvider, setMapProvider } = useWalnutCloud();
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const providerMeta = getMapProviderMeta(mapProvider);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const pinsCallbackRef = useRef(onChangePins);
  pinsCallbackRef.current = onChangePins;

  const [searchText, setSearchText] = useState(locationLabel ?? '');
  const [searching, setSearching] = useState(false);
  const [searchStatus, setSearchStatus] = useState<string | null>(null);
  const [interactionMode, setInteractionMode] = useState<'pins' | 'move'>('pins');
  const [flySeq, setFlySeq] = useState(0);

  const [cameraCenter, setCameraCenter] = useState(() => {
    if (pins.length > 0) {
      return {
        latitude: pins.reduce((s, p) => s + p.latitude, 0) / pins.length,
        longitude: pins.reduce((s, p) => s + p.longitude, 0) / pins.length,
      };
    }
    return initialCenter;
  });
  const [cameraZoom, setCameraZoom] = useState(pins.length > 0 ? 16.5 : 15.5);

  const mapHtml = useMemo(
    () =>
      buildMapLibreHtml({
        initialCenter: cameraCenter,
        initialZoom: cameraZoom,
        initialProvider: mapProvider,
      }),
    []
  );

  const syncIframeState = (extraFly?: {
    center: { latitude: number; longitude: number };
    zoom: number;
    seq: number;
  }) => {
    iframeRef.current?.contentWindow?.postMessage(
      {
        type: 'SET_STATE',
        provider: mapProvider,
        pins: pins.map((p, i) => ({
          latitude: p.latitude,
          longitude: p.longitude,
          label: p.label ?? PIN_LABELS[i] ?? `Corner ${i + 1}`,
        })),
        interactionMode,
        ...(extraFly
          ? {
              center: extraFly.center,
              zoom: extraFly.zoom,
              flySeq: extraFly.seq,
            }
          : {}),
      },
      '*'
    );
  };

  useEffect(() => {
    syncIframeState();
  }, [mapProvider, pins, interactionMode]);

  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      const msg = ev.data as
        | { type?: string; pins?: BoundaryPin[]; center?: { latitude: number; longitude: number }; zoom?: number }
        | undefined;
      if (!msg || !msg.type) return;
      if (msg.type === 'MAP_READY') {
        syncIframeState();
      } else if (msg.type === 'PINS_CHANGED' && Array.isArray(msg.pins)) {
        pinsCallbackRef.current(msg.pins);
      } else if (msg.type === 'CAMERA_CHANGED' && msg.center) {
        setCameraCenter(msg.center);
        if (typeof msg.zoom === 'number') setCameraZoom(msg.zoom);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [mapProvider, pins, interactionMode]);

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
    const nextCenter = { latitude: match.latitude, longitude: match.longitude };
    const nextSeq = flySeq + 1;
    setFlySeq(nextSeq);
    setCameraCenter(nextCenter);
    setCameraZoom(16);
    syncIframeState({ center: nextCenter, zoom: 16, seq: nextSeq });
    setSearchStatus(
      `Moved map to ${match.resolvedName}. Drag/zoom with 2 fingers or mouse, then Move/Reset or Tap corners!`
    );
    onLocationNameSuggested?.(query);
  };

  const handleMoveResetFieldHere = () => {
    const starter = generateRectPinsFromCenter(
      cameraCenter.latitude,
      cameraCenter.longitude,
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

      {/* Mode Switcher: Drop/Drag Pins vs Move Map Only */}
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
            Drop &amp; Drag Pins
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
            Move Map Only
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.providerCaption}>
        Active Layer: {providerMeta.label} • Drag/pinch to pan &amp; zoom, drag pins to move corners
      </Text>

      {/* MapLibre GL JS Interactive Viewport (Free OpenFreeMap Vector + Free Raster Layers) */}
      <View style={styles.mapFrame}>
        {React.createElement('iframe', {
          ref: iframeRef,
          srcDoc: mapHtml,
          title: 'WalnutIQ Interactive Orchard Map',
          sandbox: 'allow-scripts allow-same-origin',
          style: {
            width: '100%',
            height: 310,
            border: 'none',
            display: 'block',
          },
        })}
      </View>

      <View style={styles.toolbar}>
        <Text style={styles.hintText}>
          Zoom {cameraZoom.toFixed(1)} • {pins.length} corner(s) placed (need 3+) • Drag any numbered green pin to adjust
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
    height: 310,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: Colors.walnutGreen[300],
    backgroundColor: '#E7EDE2',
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
