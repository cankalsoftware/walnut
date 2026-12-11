import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { AppColorPalette } from '../theme/colors';
import { useAppTheme } from '../providers/ThemeProvider';
import { computeExpectedOrchardBlockYield } from '../data/walnutLifecycle';
import {
  OrchardFieldBlock,
  QuadrantSample,
  useWalnutCloud,
} from '../providers/ConvexClerkProvider';

function formatAreaConversions(areaHa: number) {
  const safeHa = Number.isFinite(areaHa) && areaHa > 0 ? areaHa : 0;
  const acres = safeHa * 2.47105;
  const sqMeters = Math.round(safeHa * 10000);
  const sqKm = safeHa * 0.01;
  const sqFeet = Math.round(safeHa * 107639.1);
  const sqMiles = safeHa * 0.003861;
  return {
    acresText: acres.toFixed(2),
    sqMetersText: sqMeters.toLocaleString(),
    sqKmText: sqKm.toFixed(4),
    sqFeetText: sqFeet.toLocaleString(),
    sqMilesText: sqMiles.toFixed(5),
  };
}

const AREA_UNITS_HELP = {
  title: 'Hectare (ha) vs. Acre Land Measurements',
  whatItDoes:
    'Explains land area units across Metric (m², km²) and Imperial (ft², mi²) systems so growers worldwide can enter exact orchard block sizes.',
  howToDoIt: [
    '1 Hectare (ha) = a 100m × 100m square = 10,000 m² = 0.01 km² = 2.471 acres = 107,639 ft² = 0.003861 mi².',
    '1 Acre (ac) = 0.4047 ha = 4,047 m² = 0.004047 km² = 43,560 ft² = 0.001563 mi² (1/640 mi²).',
    'Quick convert from Acres to Hectares: divide your acres by 2.471 (e.g. 5 acres ÷ 2.471 = 2.02 ha).',
  ],
  whatToExpect:
    'Orchard density (5m × 5m = 400 trees/ha ≈ 162 trees/acre) and expected block yield recalculate live when you update area.',
};
import {
  BoundaryPin,
  buildFieldSections,
  computePolygonMetrics,
  computeTreeSpacingGuidance,
  DEFAULT_TREE_SPACING_METERS,
  MAX_TREES_PER_SECTION,
} from '../utils/orchardGeometry';
import { HelpButton } from './HelpModal';
import { FieldGoogleMapPicker } from './FieldGoogleMapPicker';
import { FieldNeighborhoodSnapshot } from './FieldNeighborhoodSnapshot';
import {
  downloadOfflineMapPackForField,
  loadFieldOfflineMapPack,
} from '../services/offlineMapCacheService';

const VARIETIES: OrchardFieldBlock['variety'][] = [
  'Chandler',
  'Howard',
  'Hartley',
  'Tulare',
  'Franquette',
];

const BASE_QUADRANT_NAMES: Record<string, string> = {
  NW: 'North-West',
  NE: 'North-East',
  SW: 'South-West',
  SE: 'South-East',
};

function formatSectionTitle(quadrantId: string): string {
  const [base, sub] = quadrantId.split('-');
  const baseName = BASE_QUADRANT_NAMES[base] ?? quadrantId;
  if (sub) {
    return `${baseName} • Area ${sub} (14×14)`;
  }
  return `${baseName} (${base})`;
}

export function OrchardFieldsSection() {
  const router = useRouter();
  const { colors: Colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, isDark), [Colors, isDark]);
  const {
    isSignedIn,
    fields,
    recordedScans,
    addOrchardField,
    updateOrchardField,
    updateQuadrantSample,
    attachQuadrantEvidenceBlob,
    liveWeather,
    isFetchingWeather,
    refreshOrchardLiveWeather,
    updateCareSetup,
    mapProvider,
  } = useWalnutCloud();

  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const selectedField = selectedFieldId
    ? fields.find((f) => f.id === selectedFieldId) ?? null
    : null;

  // Add / Edit Field Modal state
  const [fieldModalVisible, setFieldModalVisible] = useState(false);
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [fName, setFName] = useState('');
  const [fLocationName, setFLocationName] = useState('');
  const [fVariety, setFVariety] =
    useState<OrchardFieldBlock['variety']>('Chandler');
  const [fTreeCount, setFTreeCount] = useState('100');
  const [fAreaHa, setFAreaHa] = useState('2.0');
  const [fPlantedYear, setFPlantedYear] = useState('2020');
  const [fSeasonYear, setFSeasonYear] = useState(
    String(new Date().getFullYear())
  );
  const [fDensity, setFDensity] =
    useState<OrchardFieldBlock['canopyDensity']>('standard');
  const [fCenterLat, setFCenterLat] = useState<number | undefined>(38.5449);
  const [fCenterLng, setFCenterLng] = useState<number | undefined>(-121.7405);
  const [fBoundaryPins, setFBoundaryPins] = useState<BoundaryPin[]>([]);
  const [fNote, setFNote] = useState('');
  const [allowOfflineMapDownload, setAllowOfflineMapDownload] = useState(true);
  const [downloadingMapFieldId, setDownloadingMapFieldId] = useState<string | null>(
    null
  );
  const [offlineMapVersion, setOfflineMapVersion] = useState(0);

  // Quadrant Editor Modal state
  const [editingQuadrant, setEditingQuadrant] = useState<QuadrantSample | null>(
    null
  );
  const [qTreeLabel, setQTreeLabel] = useState('');
  const [qNuts, setQNuts] = useState('0');
  const [qKg, setQKg] = useState('0');
  const [qNote, setQNote] = useState('');

  // Visual Satellite Boundary Pinning & Auto-Split Modal state
  const [mapModalVisible, setMapModalVisible] = useState(false);
  const [mapSourceMode, setMapSourceMode] = useState<'card' | 'modal'>('card');
  const [activePins, setActivePins] = useState<BoundaryPin[]>([]);
  const [pinLocationName, setPinLocationName] = useState('');

  const openAddField = () => {
    setEditingFieldId(null);
    setFName(`Field Block #${fields.length + 1}`);
    setFLocationName(`Tavas ${fields.length + 1}`);
    setFVariety('Chandler');
    setFTreeCount('100');
    setFAreaHa('2.0');
    setFPlantedYear('2020');
    setFSeasonYear(String(new Date().getFullYear()));
    setFDensity('standard');
    setFCenterLat(38.5449);
    setFCenterLng(-121.7405);
    setFBoundaryPins([]);
    setFNote('');
    setAllowOfflineMapDownload(true);
    setFieldModalVisible(true);
  };

  const openEditField = (field: OrchardFieldBlock) => {
    setEditingFieldId(field.id);
    setFName(field.name);
    setFLocationName(field.locationName || field.name);
    setFVariety(field.variety);
    setFTreeCount(String(field.treeCount));
    setFAreaHa(String(field.areaHectares));
    setFPlantedYear(String(field.plantedYear));
    setFSeasonYear(String(field.seasonYear));
    setFDensity(field.canopyDensity);
    setFCenterLat(field.latitude);
    setFCenterLng(field.longitude);
    setFBoundaryPins(field.boundaryPins ?? []);
    setFNote(field.fieldNote);
    setAllowOfflineMapDownload(true);
    setFieldModalVisible(true);
  };

  const handleSaveField = async () => {
    const cleanLocationName =
      fLocationName.trim() || fName.trim() || 'Orchard Field Location';
    const payload = {
      name: fName.trim() || 'Orchard Field Block',
      locationName: cleanLocationName,
      variety: fVariety,
      treeCount: Math.max(1, parseInt(fTreeCount, 10) || 1),
      areaHectares: Math.max(0.1, parseFloat(fAreaHa) || 1),
      plantedYear: parseInt(fPlantedYear, 10) || 2020,
      seasonYear: parseInt(fSeasonYear, 10) || new Date().getFullYear(),
      canopyDensity: fDensity,
      latitude: fCenterLat,
      longitude: fCenterLng,
      boundaryPins: fBoundaryPins.length >= 3 ? fBoundaryPins : undefined,
      fieldNote: fNote.trim(),
    };
    let savedFieldId = editingFieldId;
    if (editingFieldId) {
      await updateOrchardField(editingFieldId, payload);
    } else {
      savedFieldId = await addOrchardField(payload);
      setSelectedFieldId(savedFieldId);
    }
    updateCareSetup({ locationZone: cleanLocationName });
    if (fCenterLat !== undefined && fCenterLng !== undefined) {
      void refreshOrchardLiveWeather({
        latitude: fCenterLat,
        longitude: fCenterLng,
        query: cleanLocationName,
      });
    } else {
      void refreshOrchardLiveWeather({ query: cleanLocationName });
    }
    setFieldModalVisible(false);

    if (
      allowOfflineMapDownload &&
      savedFieldId &&
      fCenterLat !== undefined &&
      fCenterLng !== undefined
    ) {
      setDownloadingMapFieldId(savedFieldId);
      const packRes = await downloadOfflineMapPackForField({
        fieldId: savedFieldId,
        locationName: cleanLocationName,
        centerLat: fCenterLat,
        centerLng: fCenterLng,
        provider: mapProvider,
      });
      setDownloadingMapFieldId(null);
      if (packRes.ok) {
        setOfflineMapVersion((v) => v + 1);
      }
    }
  };

  const requestAndDownloadOfflineMap = (field: OrchardFieldBlock) => {
    const lat = field.latitude;
    const lng = field.longitude;
    if (lat === undefined || lng === undefined) {
      Alert.alert(
        'Pin Field Location First',
        'Set your orchard field corners on the free satellite map before caching tiles offline.'
      );
      return;
    }
    Alert.alert(
      'Save Free Map for Offline Field Use?',
      `Download ~18 free map tiles for "${field.locationName || field.name}" onto this phone? Field maps will work with zero cellular signal, and field records sync to Convex once a connection is available.`,
      [
        { text: 'Not Now', style: 'cancel' },
        {
          text: 'Download Map',
          onPress: () => {
            void (async () => {
              setDownloadingMapFieldId(field.id);
              const res = await downloadOfflineMapPackForField({
                fieldId: field.id,
                locationName: field.locationName || field.name,
                centerLat: lat,
                centerLng: lng,
                provider: mapProvider,
              });
              setDownloadingMapFieldId(null);
              if (res.ok) {
                setOfflineMapVersion((v) => v + 1);
              }
              Alert.alert(
                res.ok ? 'Offline Field Map Ready' : 'Offline Map Pending Signal',
                res.message
              );
            })();
          },
        },
      ]
    );
  };

  const openQuadrantModal = (q: QuadrantSample) => {
    setEditingQuadrant(q);
    setQTreeLabel(q.sampledTreeLabel);
    setQNuts(String(q.scannedNutsPerTree));
    setQKg(String(q.estimatedWeightKgPerTree));
    setQNote(q.note);
  };

  const handleSaveQuadrant = async () => {
    if (!selectedField || !editingQuadrant) return;
    const nuts = Math.max(0, parseInt(qNuts, 10) || 0);
    const kg = Math.max(
      0,
      parseFloat(qKg) || Number((nuts * 0.013).toFixed(1))
    );
    await updateQuadrantSample(selectedField.id, editingQuadrant.quadrantId, {
      sampledTreeLabel: qTreeLabel.trim() || `${editingQuadrant.quadrantId} Sample Tree`,
      scannedNutsPerTree: nuts,
      estimatedWeightKgPerTree: kg,
      note: qNote.trim(),
    });
    setEditingQuadrant(null);
  };

  const handleAttachEvidence = async () => {
    if (!selectedField || !editingQuadrant) return;
    const sampleBlobUri = `evidence://${selectedField.id}/${editingQuadrant.quadrantId}/${Date.now()}.jpg`;
    await attachQuadrantEvidenceBlob(
      selectedField.id,
      editingQuadrant.quadrantId,
      sampleBlobUri
    );
    Alert.alert(
      'Evidence Recorded',
      `Saved insurance/evidence photo record for ${formatSectionTitle(editingQuadrant.quadrantId)} (queued in SQLite & Convex Blob Storage).`
    );
    setEditingQuadrant((prev) =>
      prev ? { ...prev, evidenceCount: prev.evidenceCount + 1 } : null
    );
  };

  const openGoogleMapsPinModalFromCard = (field: OrchardFieldBlock) => {
    setMapSourceMode('card');
    setPinLocationName(field.locationName || field.name);
    setActivePins(field.boundaryPins ?? []);
    setMapModalVisible(true);
  };

  const openGoogleMapsPinModalFromForm = () => {
    setMapSourceMode('modal');
    setPinLocationName(fLocationName.trim() || fName.trim() || 'Tavas 1');
    setActivePins(fBoundaryPins);
    setMapModalVisible(true);
  };

  const mapMetrics = computePolygonMetrics(activePins);

  const handleSyncFieldWeather = async (field: OrchardFieldBlock) => {
    const locLabel = field.locationName || field.name;
    updateCareSetup({ locationZone: locLabel });
    if (field.latitude !== undefined && field.longitude !== undefined) {
      await refreshOrchardLiveWeather({
        latitude: field.latitude,
        longitude: field.longitude,
        query: locLabel,
      });
    } else {
      await refreshOrchardLiveWeather({ query: locLabel });
    }
    Alert.alert(
      'Weather & Notifications Linked',
      `14-day frost, rain, heat, and Bell care alerts now use "${locLabel}".`
    );
  };

  const handleApplyMapPins = async () => {
    if (!mapMetrics || activePins.length < 3) {
      Alert.alert(
        'Drop at Least 3 Corner Pins',
        'Tap on the satellite map to drop at least 3 corners around your walnut field so we can measure the area and lock weather alerts.'
      );
      return;
    }

    const chosenLocationName =
      pinLocationName.trim() ||
      (mapSourceMode === 'modal'
        ? fName.trim() || 'My Orchard Field'
        : selectedField?.locationName ||
          selectedField?.name ||
          'My Orchard Field');

    if (mapSourceMode === 'modal') {
      setFLocationName(chosenLocationName);
      setFCenterLat(mapMetrics.centerLat);
      setFCenterLng(mapMetrics.centerLng);
      setFBoundaryPins(activePins);
      setFAreaHa(String(mapMetrics.areaHectares));
      setMapModalVisible(false);
      return;
    }

    if (!selectedField) return;
    const nextSections = buildFieldSections(
      selectedField.treeCount,
      selectedField.quadrants
    );
    await updateOrchardField(selectedField.id, {
      locationName: chosenLocationName,
      latitude: mapMetrics.centerLat,
      longitude: mapMetrics.centerLng,
      areaHectares: mapMetrics.areaHectares,
      boundaryPins: activePins,
      treeSpacingMeters:
        selectedField.treeSpacingMeters ?? DEFAULT_TREE_SPACING_METERS,
      quadrants: nextSections,
    });

    updateCareSetup({ locationZone: chosenLocationName });
    void refreshOrchardLiveWeather({
      latitude: mapMetrics.centerLat,
      longitude: mapMetrics.centerLng,
      query: chosenLocationName,
    });

    setMapModalVisible(false);
    Alert.alert(
      'Location Pinned & Weather Synced',
      `"${chosenLocationName}" mapped at ${mapMetrics.areaHectares} ha (${mapMetrics.areaM2.toLocaleString()} m²), split into ${nextSections.length} sections, and linked to live weather alerts.`
    );
  };

  const fieldSpacingGuidance = selectedField
    ? computeTreeSpacingGuidance(
        selectedField.areaHectares,
        selectedField.treeCount,
        selectedField.treeSpacingMeters ?? DEFAULT_TREE_SPACING_METERS
      )
    : null;

  // Compute 4-quadrant annual yield estimate for selected field
  const sampledQuadrants =
    selectedField?.quadrants.filter((q) => q.scannedNutsPerTree > 0) ?? [];
  const avgNutsPerTree =
    sampledQuadrants.length > 0
      ? Math.round(
          sampledQuadrants.reduce((acc, q) => acc + q.scannedNutsPerTree, 0) /
            sampledQuadrants.length
        )
      : 0;
  const avgKgPerTree =
    sampledQuadrants.length > 0
      ? sampledQuadrants.reduce((acc, q) => acc + q.estimatedWeightKgPerTree, 0) /
        sampledQuadrants.length
      : 0;
  const estFieldNuts = selectedField
    ? avgNutsPerTree * selectedField.treeCount
    : 0;
  const estFieldKg = selectedField
    ? Math.round(avgKgPerTree * selectedField.treeCount)
    : 0;

  const expectedYield = selectedField
    ? computeExpectedOrchardBlockYield({
        plantedYear: selectedField.plantedYear,
        seasonYear: selectedField.seasonYear,
        treeCount: selectedField.treeCount,
        areaHectares: selectedField.areaHectares,
        variety: selectedField.variety,
        canopyDensity: selectedField.canopyDensity,
      })
    : null;

  const selectedAreaConversions = selectedField
    ? formatAreaConversions(selectedField.areaHectares)
    : null;

  const fieldRecordedScans = selectedField
    ? recordedScans.filter((s) => s.fieldId === selectedField.id)
    : [];

  const modalAreaConversions = formatAreaConversions(parseFloat(fAreaHa) || 0);

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={styles.sectionTitle}>
            {isSignedIn ? 'Orchard Field Blocks' : 'Demo Orchard Field Blocks'}
          </Text>
          <HelpButton
            help={{
              title: 'Grouped Field Blocks & 4-Quadrant Yield Estimation',
              whatItDoes:
                'Groups walnut trees into manageable orchard blocks instead of tracking tree-by-tree, and guides you to sample 4+ random trees (NW, NE, SW, SE) for annual yield estimation.',
              howToDoIt: [
                'Tap "+ Add Field" or "Edit" on any field block to set Tree Count, Area (ha), Planted Year, and Google Maps GPS Pin.',
                'Tap any quadrant (NW, NE, SW, SE) in the 2x2 Field Grid to log a random tree scan, save seasonal notes, or attach insurance evidence photo blobs.',
              ],
              whatToExpect:
                'Annual field yield is automatically estimated from your 4-quadrant average multiplied by total trees in the block.',
            }}
          />
        </View>
        <TouchableOpacity onPress={openAddField}>
          <Text style={styles.sectionLink}>+ Add Field</Text>
        </TouchableOpacity>
      </View>

      {/* Horizontal Field Block Selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.fieldChipRow}
      >
        {fields.map((field) => {
          const active = selectedField?.id === field.id;
          return (
            <TouchableOpacity
              key={field.id}
              style={[styles.fieldChip, active && styles.fieldChipActive]}
              onPress={() =>
                setSelectedFieldId((prev) =>
                  prev === field.id ? null : field.id
                )
              }
            >
              <View style={styles.fieldChipTopRow}>
                <Text
                  style={[
                    styles.fieldChipTitle,
                    active && styles.fieldChipTitleActive,
                  ]}
                >
                  {field.name}
                </Text>
                <Ionicons
                  name={active ? 'chevron-up' : 'chevron-down'}
                  size={15}
                  color={
                    active ? Colors.walnutGreen[800] : Colors.walnutShell[500]
                  }
                />
              </View>
              <Text style={styles.fieldChipMeta}>
                {field.treeCount} trees • {field.areaHectares} ha •{' '}
                {field.seasonYear}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Selected Field Details + 4-Quadrant Square Grid */}
      {selectedField && (
        <View style={styles.fieldCard}>
          <View style={styles.fieldHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldTitle}>{selectedField.name}</Text>
              <View style={styles.fieldSubtitleRow}>
                <Text style={styles.fieldSubtitle}>
                  {selectedField.variety} • {selectedField.treeCount} Trees •{' '}
                  {selectedField.areaHectares} ha ({selectedAreaConversions?.acresText} ac) • Planted{' '}
                  {selectedField.plantedYear} • Age {expectedYield?.treeAgeYears ?? 1} yrs
                </Text>
                <HelpButton help={AREA_UNITS_HELP} />
              </View>
              {selectedAreaConversions && (
                <Text style={styles.areaConvLine}>
                  Area Conversions: {selectedAreaConversions.sqMetersText} m² •{' '}
                  {selectedAreaConversions.sqKmText} km² •{' '}
                  {selectedAreaConversions.sqFeetText} ft² •{' '}
                  {selectedAreaConversions.sqMilesText} mi²
                </Text>
              )}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <TouchableOpacity
                style={styles.editBtn}
                onPress={() => openEditField(selectedField)}
              >
                <Ionicons
                  name="create-outline"
                  size={15}
                  color={Colors.walnutGreen[800]}
                />
                <Text style={styles.editBtnText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityLabel="Collapse Field Block"
                style={styles.collapseFieldBtn}
                onPress={() => setSelectedFieldId(null)}
              >
                <Ionicons
                  name="chevron-up"
                  size={16}
                  color={Colors.walnutGreen[800]}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Visual Location Name, Live Weather Sync & 4x Neighbor Snapshot */}
          <View style={styles.mapBar}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.mapCoordText}>
                {selectedField.latitude !== undefined &&
                selectedField.longitude !== undefined
                  ? `📍 Saved Place: ${selectedField.locationName || selectedField.name}`
                  : '📍 No satellite location pinned yet — tap Pin on Map'}
              </Text>
              <Text style={styles.weatherLinkSub}>
                {liveWeather
                  ? `Weather Alerts Synced (${liveWeather.locationLabel}): ${liveWeather.conditionSummary}`
                  : 'Tap Sync Weather Alerts to link 14-day rain, frost & heat warnings to this field.'}
              </Text>
              {selectedField.fieldNote ? (
                <Text style={styles.fieldNoteText}>
                  Note: {selectedField.fieldNote}
                </Text>
              ) : null}
            </View>
            <TouchableOpacity
              style={styles.mapBtn}
              onPress={() => openGoogleMapsPinModalFromCard(selectedField)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="map-outline" size={16} color="#FFFFFF" />
              <Text style={styles.mapBtnText}>Pin &amp; Split Map</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.syncWeatherFieldBtn}
            onPress={() => void handleSyncFieldWeather(selectedField)}
          >
            <Ionicons name="partly-sunny" size={16} color={Colors.walnutGreen[900]} />
            <Text style={styles.syncWeatherFieldBtnText}>
              {isFetchingWeather
                ? 'Syncing 14-Day Weather Alerts...'
                : `Sync Weather & Bell Notifications to "${selectedField.locationName || selectedField.name}"`}
            </Text>
          </TouchableOpacity>

          {selectedField.latitude !== undefined &&
            selectedField.longitude !== undefined && (
              <>
                <FieldNeighborhoodSnapshot
                  fieldId={selectedField.id}
                  offlinePackVersion={offlineMapVersion}
                  centerLat={selectedField.latitude}
                  centerLng={selectedField.longitude}
                  pins={selectedField.boundaryPins}
                  locationName={selectedField.locationName || selectedField.name}
                  areaHectares={selectedField.areaHectares}
                  onPressOpenMap={() => openGoogleMapsPinModalFromCard(selectedField)}
                />
                <TouchableOpacity
                  style={styles.syncWeatherFieldBtn}
                  disabled={downloadingMapFieldId === selectedField.id}
                  onPress={() => requestAndDownloadOfflineMap(selectedField)}
                >
                  <Ionicons
                    name="cloud-download-outline"
                    size={16}
                    color={Colors.walnutGreen[900]}
                  />
                  <Text style={styles.syncWeatherFieldBtnText}>
                    {(() => {
                      if (downloadingMapFieldId === selectedField.id) {
                        return 'Downloading Free Offline Map Tiles...';
                      }
                      const existingPack = loadFieldOfflineMapPack(selectedField.id);
                      return existingPack
                        ? `Offline Map Saved (${existingPack.tileCount} tiles) • Tap to Refresh`
                        : 'Download Free Offline Map (For Weak Cell Signal)';
                    })()}
                  </Text>
                </TouchableOpacity>
              </>
            )}

          {/* 5m x 5m Tree Spacing Guidance */}
          {fieldSpacingGuidance && (
            <View
              style={[
                styles.spacingBanner,
                fieldSpacingGuidance.status === 'dense_warning' &&
                  styles.spacingBannerWarn,
                fieldSpacingGuidance.status === 'sparse_guidance' &&
                  styles.spacingBannerInfo,
              ]}
            >
              <Text style={styles.spacingBannerTitle}>
                5m × 5m Tree Spacing Guide • Est. Capacity:{' '}
                {fieldSpacingGuidance.possibleTrees.toLocaleString()} trees
              </Text>
              <Text style={styles.spacingBannerText}>
                {fieldSpacingGuidance.message}
              </Text>
            </View>
          )}

          {/* Expected Agronomic Yield Baseline vs. Camera-Scanned Actuals */}
          {expectedYield && (
            <View style={styles.expectedYieldCard}>
              <View style={styles.expectedHeaderRow}>
                <Text style={styles.expectedTitle}>
                  Expected Yield vs. Camera Scans
                </Text>
                <View
                  style={[
                    styles.expectedStagePill,
                    !expectedYield.isBearingAge && styles.expectedStageNonBearing,
                  ]}
                >
                  <Text style={styles.expectedStageText}>
                    {expectedYield.stageBadge}
                  </Text>
                </View>
              </View>

              <View style={styles.expectedCompareRow}>
                <View style={styles.expectedCompareBox}>
                  <Text style={styles.expectedBoxLbl}>
                    Expected ({expectedYield.treeAgeYears} yr stats)
                  </Text>
                  <Text style={styles.expectedBoxMain}>
                    {expectedYield.expectedNutsPerTree} nuts/tree
                  </Text>
                  <Text style={styles.expectedBoxSub}>
                    {expectedYield.expectedTotalNuts.toLocaleString()} nuts •{' '}
                    {expectedYield.expectedTotalKg.toLocaleString()} kg
                  </Text>
                  <Text style={styles.expectedBoxMicro}>
                    {expectedYield.expectedKgPerHectare.toLocaleString()} kg/ha •{' '}
                    {expectedYield.treesPerHectare} trees/ha
                  </Text>
                </View>

                <View style={styles.expectedCompareBoxActual}>
                  <Text style={styles.expectedBoxLbl}>
                    Actual (Camera Scans)
                  </Text>
                  <Text style={styles.expectedBoxMain}>
                    {avgNutsPerTree} nuts/tree
                  </Text>
                  <Text style={styles.expectedBoxSub}>
                    {estFieldNuts.toLocaleString()} nuts •{' '}
                    {estFieldKg.toLocaleString()} kg
                  </Text>
                  <Text style={styles.expectedBoxMicro}>
                    {sampledQuadrants.length}/{selectedField.quadrants.length}{' '}
                    sections •{' '}
                    {expectedYield.expectedTotalKg > 0
                      ? `${Math.round((estFieldKg / expectedYield.expectedTotalKg) * 100)}% of expected`
                      : expectedYield.isBearingAge
                        ? 'Scan trees to update'
                        : '0 expected (<4 yrs)'}
                  </Text>
                </View>
              </View>

              <Text style={styles.expectedNoteText}>
                {expectedYield.agronomicNote}
              </Text>

              <TouchableOpacity
                style={styles.scanUpdateBtn}
                onPress={() => router.push('/(tabs)/scanner')}
              >
                <Ionicons name="camera" size={14} color="#FFFFFF" />
                <Text style={styles.scanUpdateBtnText}>
                  Scan Trees with Camera AI to Update Actual Count & Yield →
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Annual Yield Estimate Summary */}
          <View style={styles.yieldSummaryBar}>
            <View style={styles.yieldStat}>
              <Text style={styles.yieldStatLabel}>Sections Sampled</Text>
              <Text style={styles.yieldStatVal}>
                {sampledQuadrants.length} / {selectedField.quadrants.length}
              </Text>
            </View>
            <View style={styles.yieldStat}>
              <Text style={styles.yieldStatLabel}>Avg / Tree</Text>
              <Text style={styles.yieldStatVal}>{avgNutsPerTree} nuts</Text>
            </View>
            <View style={styles.yieldStat}>
              <Text style={styles.yieldStatLabel}>Est. Annual Yield</Text>
              <Text style={styles.yieldStatVal}>
                {estFieldNuts.toLocaleString()} ({estFieldKg.toLocaleString()} kg)
              </Text>
            </View>
          </View>

          {/* 2x2 Crossed Field GUI (auto-splits into 14x14 sub-areas when section > 200 trees) */}
          <Text style={styles.gridGuideText}>
            {selectedField.quadrants.length > 4
              ? `Section > ${MAX_TREES_PER_SECTION} trees: automatically split into ${selectedField.quadrants.length} sub-areas (14×14 trees max each). Tap any area to scan a random tree, add notes, or attach insurance evidence:`
              : 'Field crossed into 4 sections (NW, NE, SW, SE). Tap a section to log a random tree scan, seasonal note, or insurance evidence photo:'}
          </Text>
          <View style={styles.squareGrid}>
            {selectedField.quadrants.map((q) => (
              <TouchableOpacity
                key={q.quadrantId}
                style={[
                  styles.quadrantBox,
                  q.scannedNutsPerTree > 0 && styles.quadrantBoxSampled,
                ]}
                onPress={() => openQuadrantModal(q)}
              >
                <View style={styles.quadrantTop}>
                  <Text style={styles.quadrantBadge}>
                    {q.quadrantId}
                    {q.allocatedTrees ? ` • ${q.allocatedTrees}t` : ''}
                  </Text>
                  <Text style={styles.quadrantEvidence}>
                    📎 {q.evidenceCount}
                  </Text>
                </View>
                <Text style={styles.quadrantTreeLabel} numberOfLines={1}>
                  {q.sampledTreeLabel}
                </Text>
                <Text style={styles.quadrantMetric}>
                  {q.scannedNutsPerTree} nuts • {q.estimatedWeightKgPerTree} kg
                </Text>
                <Text style={styles.quadrantNote} numberOfLines={2}>
                  {q.note ? q.note : 'Tap to add scan & seasonal note'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Recorded Camera Scan Statistics History for This Block */}
          <View style={styles.scanStatsBox}>
            <View style={styles.scanStatsHeader}>
              <Ionicons
                name="analytics-outline"
                size={15}
                color={Colors.walnutGreen[800]}
              />
              <Text style={styles.scanStatsTitle}>
                Recorded Camera AI Scan Statistics ({fieldRecordedScans.length})
              </Text>
            </View>
            {fieldRecordedScans.length === 0 ? (
              <Text style={styles.scanStatsEmpty}>
                No Camera AI scans saved for this block yet. Open the Camera tab to record tree or ground nut detections into this block&apos;s statistics.
              </Text>
            ) : (
              fieldRecordedScans.slice(0, 4).map((scan) => (
                <View key={scan.id} style={styles.scanStatsRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.scanStatsRowTitle}>
                      {scan.quadrantId} • {scan.treeName} ({scan.mode})
                    </Text>
                    <Text style={styles.scanStatsRowSub}>
                      {scan.detectedInFrame} detected in frame • Avg{' '}
                      {scan.avgNutDiameterMm} mm
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.scanStatsVal}>
                      {scan.estimatedTreeNuts} nuts
                    </Text>
                    <Text style={styles.scanStatsRowSub}>
                      ~{scan.estimatedTreeKg} kg/tree
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
        </View>
      )}

      {/* Add / Edit Field Modal */}
      <Modal
        visible={fieldModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFieldModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalScrollWrap}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>
                {editingFieldId ? 'Edit Orchard Field Block' : 'Add Orchard Field Block'}
              </Text>

              <Text style={styles.inputLabel}>Field / Block Name</Text>
              <TextInput
                style={styles.input}
                value={fName}
                onChangeText={setFName}
                placeholder="e.g. North Block • Chandler"
              />

              <Text style={styles.inputLabel}>Variety</Text>
              <View style={styles.pillRow}>
                {VARIETIES.map((v) => (
                  <TouchableOpacity
                    key={v}
                    style={[
                      styles.choicePill,
                      fVariety === v && styles.choicePillActive,
                    ]}
                    onPress={() => setFVariety(v)}
                  >
                    <Text
                      style={[
                        styles.choicePillText,
                        fVariety === v && styles.choicePillTextActive,
                      ]}
                    >
                      {v}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Tree Count</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={fTreeCount}
                    onChangeText={setFTreeCount}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.areaLabelRow}>
                    <Text style={[styles.inputLabel, { marginBottom: 0, marginTop: 8 }]}>
                      Area (Hectares)
                    </Text>
                    <HelpButton help={AREA_UNITS_HELP} />
                  </View>
                  <TextInput
                    style={styles.input}
                    keyboardType="decimal-pad"
                    value={fAreaHa}
                    onChangeText={setFAreaHa}
                  />
                </View>
              </View>

              <View style={styles.areaConvModalBanner}>
                <Text style={styles.areaConvModalTitle}>
                  Live Area Equivalents ({parseFloat(fAreaHa) || 0} ha ={' '}
                  {modalAreaConversions.acresText} acres)
                </Text>
                <Text style={styles.areaConvModalText}>
                  {modalAreaConversions.sqMetersText} m² •{' '}
                  {modalAreaConversions.sqKmText} km² •{' '}
                  {modalAreaConversions.sqFeetText} ft² •{' '}
                  {modalAreaConversions.sqMilesText} mi²
                </Text>
              </View>

              <View style={styles.spacingBanner}>
                <Text style={styles.spacingBannerText}>
                  {
                    computeTreeSpacingGuidance(
                      parseFloat(fAreaHa) || 1,
                      parseInt(fTreeCount, 10) || 1,
                      DEFAULT_TREE_SPACING_METERS
                    ).message
                  }
                </Text>
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Planted Year</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={fPlantedYear}
                    onChangeText={setFPlantedYear}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Season Year</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={fSeasonYear}
                    onChangeText={setFSeasonYear}
                  />
                </View>
              </View>

              <Text style={styles.inputLabel}>Canopy Density</Text>
              <View style={styles.pillRow}>
                {(['open', 'standard', 'dense'] as const).map((d) => (
                  <TouchableOpacity
                    key={d}
                    style={[
                      styles.choicePill,
                      fDensity === d && styles.choicePillActive,
                    ]}
                    onPress={() => setFDensity(d)}
                  >
                    <Text
                      style={[
                        styles.choicePillText,
                        fDensity === d && styles.choicePillTextActive,
                      ]}
                    >
                      {d.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>
                Memorable Location Name (For Grower &amp; Weather Alerts)
              </Text>
              <TextInput
                style={styles.input}
                value={fLocationName}
                onChangeText={setFLocationName}
                placeholder="e.g. Tavas 1 • Upper Creek"
              />

              <View style={styles.visualLocationBox}>
                <View style={styles.visualLocationHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.visualLocationTitle}>
                      Orchard Map Location &amp; Weather Link
                    </Text>
                    <Text style={styles.visualLocationSub}>
                      {fBoundaryPins.length >= 3
                        ? `${fBoundaryPins.length} map corners pinned • Area & 14-day weather alerts linked`
                        : 'Drop corners visually on Satellite Map — no coordinate numbers needed'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.openMapFormBtn}
                    onPress={openGoogleMapsPinModalFromForm}
                  >
                    <Ionicons name="pin" size={16} color="#FFFFFF" />
                    <Text style={styles.openMapFormBtnText}>
                      {fBoundaryPins.length >= 3 ? 'Adjust Map' : 'Drop Map Pin'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {fCenterLat !== undefined && fCenterLng !== undefined && (
                  <FieldNeighborhoodSnapshot
                    compact
                    fieldId={editingFieldId ?? undefined}
                    offlinePackVersion={offlineMapVersion}
                    centerLat={fCenterLat}
                    centerLng={fCenterLng}
                    pins={fBoundaryPins}
                    locationName={fLocationName || fName || 'My Orchard Block'}
                    areaHectares={parseFloat(fAreaHa) || 1}
                    onPressOpenMap={openGoogleMapsPinModalFromForm}
                  />
                )}

                <TouchableOpacity
                  style={styles.offlinePermRow}
                  onPress={() => setAllowOfflineMapDownload((v) => !v)}
                >
                  <Ionicons
                    name={allowOfflineMapDownload ? 'checkbox' : 'square-outline'}
                    size={20}
                    color={Colors.walnutGreen[700]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.offlinePermTitle}>
                      Download free local map for offline orchard guidance
                    </Text>
                    <Text style={styles.offlinePermSub}>
                      Caches ~18 free tiles locally so field guidance works without signal; field records sync to Convex once signal returns.
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Field / Season Notes</Text>
              <TextInput
                style={[styles.input, { minHeight: 56 }]}
                multiline
                value={fNote}
                onChangeText={setFNote}
                placeholder="Soil notes, irrigation block, or annual yield notes..."
              />

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setFieldModalVisible(false)}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveBtn}
                  onPress={() => void handleSaveField()}
                >
                  <Text style={styles.saveBtnText}>Save Field</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Quadrant Sample & Insurance Evidence Modal */}
      <Modal
        visible={Boolean(editingQuadrant)}
        transparent
        animationType="slide"
        onRequestClose={() => setEditingQuadrant(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {editingQuadrant
                ? formatSectionTitle(editingQuadrant.quadrantId)
                : 'Section Sample'}
            </Text>
            <Text style={styles.modalSubtitle}>
              Log 1 random sample tree in this quadrant, save seasonal notes, or
              store photo evidence blobs for insurance claims.
            </Text>

            <Text style={styles.inputLabel}>Sampled Tree Label</Text>
            <TextInput
              style={styles.input}
              value={qTreeLabel}
              onChangeText={setQTreeLabel}
              placeholder="e.g. Row 4, Tree #12"
            />

            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>Counted Nuts / Tree</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={qNuts}
                  onChangeText={setQNuts}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>Est. Kg / Tree</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="decimal-pad"
                  value={qKg}
                  onChangeText={setQKg}
                />
              </View>
            </View>

            <Text style={styles.inputLabel}>
              Season / Year Observation Note
            </Text>
            <TextInput
              style={[styles.input, { minHeight: 60 }]}
              multiline
              value={qNote}
              onChangeText={setQNote}
              placeholder="e.g. 2026: Heavy nut set, slight sunburn on SW limb..."
            />

            <View style={styles.evidenceRow}>
              <TouchableOpacity
                style={styles.evidenceBtn}
                onPress={() => void handleAttachEvidence()}
              >
                <Ionicons name="cloud-upload-outline" size={16} color="#FFFFFF" />
                <Text style={styles.evidenceBtnText}>
                  Save Evidence Blob ({editingQuadrant?.evidenceCount ?? 0})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.scannerBtn}
                onPress={() => {
                  setEditingQuadrant(null);
                  router.push('/(tabs)/scanner');
                }}
              >
                <Ionicons
                  name="camera-outline"
                  size={16}
                  color={Colors.walnutGreen[800]}
                />
                <Text style={styles.scannerBtnText}>AI Scanner</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setEditingQuadrant(null)}
              >
                <Text style={styles.cancelBtnText}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={() => void handleSaveQuadrant()}
              >
                <Text style={styles.saveBtnText}>Save Quadrant</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      {/* Visual Satellite Boundary Pinning & 4-Section / 14x14 Auto-Split Modal */}
      <Modal
        visible={mapModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setMapModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalScrollWrap}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>
                Pin Field on Satellite Map &amp; Calculate Area
              </Text>
              <Text style={styles.modalSubtitle}>
                Search your village or town, tap at least 3 corners around your field (minimum 3 pins), give it a name you remember (like &quot;Tavas 1&quot;), and save to link area and live weather alerts.
              </Text>

              <Text style={styles.inputLabel}>
                Memorable Location Name (e.g. Tavas 1)
              </Text>
              <TextInput
                style={styles.input}
                value={pinLocationName}
                onChangeText={setPinLocationName}
                placeholder="e.g. Tavas 1 • Next to Well"
              />

              <FieldGoogleMapPicker
                fieldId={
                  mapSourceMode === 'modal'
                    ? editingFieldId ?? undefined
                    : selectedField?.id
                }
                pins={activePins}
                onChangePins={setActivePins}
                initialCenter={{
                  latitude:
                    (mapSourceMode === 'modal'
                      ? fCenterLat
                      : selectedField?.latitude) ?? 38.5449,
                  longitude:
                    (mapSourceMode === 'modal'
                      ? fCenterLng
                      : selectedField?.longitude) ?? -121.7405,
                }}
                treeCount={
                  mapSourceMode === 'modal'
                    ? parseInt(fTreeCount, 10) || 100
                    : selectedField?.treeCount ?? 100
                }
                locationLabel={pinLocationName}
                onLocationNameSuggested={(suggested) => {
                  if (!pinLocationName.trim() || pinLocationName.startsWith('North Block')) {
                    setPinLocationName(suggested);
                  }
                }}
              />

              {/* Visual Pin Status Badges (Zero raw numbers) */}
              <View style={styles.pinStatusRow}>
                {[0, 1, 2, 3].map((idx) => {
                  const placed = Boolean(activePins[idx]);
                  const cornerNames = [
                    'Corner 1 (NW)',
                    'Corner 2 (NE)',
                    'Corner 3 (SE)',
                    'Corner 4 (SW)',
                  ];
                  return (
                    <View
                      key={idx}
                      style={[
                        styles.pinStatusChip,
                        placed && styles.pinStatusChipReady,
                      ]}
                    >
                      <Ionicons
                        name={placed ? 'checkmark-circle' : 'ellipse-outline'}
                        size={14}
                        color={placed ? (isDark ? '#4ADE80' : '#15803D') : Colors.text.muted}
                      />
                      <Text
                        style={[
                          styles.pinStatusText,
                          placed && { color: isDark ? '#86EFAC' : '#14532D' },
                        ]}
                      >
                        {cornerNames[idx]}
                      </Text>
                    </View>
                  );
                })}
                {activePins.length > 4 && (
                  <View style={[styles.pinStatusChip, styles.pinStatusChipReady]}>
                    <Text style={[styles.pinStatusText, { color: isDark ? '#86EFAC' : '#14532D' }]}>
                      +{activePins.length - 4} Extra Corner
                      {activePins.length - 4 === 1 ? '' : 's'}
                    </Text>
                  </View>
                )}
              </View>

              {/* 4x Zoomed-Out Snapshot Showing Surrounding Neighbor Fields */}
              {mapMetrics && activePins.length >= 3 && (
                <View style={{ marginTop: 10 }}>
                  <Text style={styles.inputLabel}>
                    Visual Check • 4× Zoomed-Out Neighbor Fields Snapshot
                  </Text>
                  <FieldNeighborhoodSnapshot
                    compact
                    fieldId={
                      mapSourceMode === 'modal'
                        ? editingFieldId ?? undefined
                        : selectedField?.id
                    }
                    offlinePackVersion={offlineMapVersion}
                    centerLat={mapMetrics.centerLat}
                    centerLng={mapMetrics.centerLng}
                    pins={activePins}
                    locationName={
                      pinLocationName.trim() ||
                      selectedField?.name ||
                      fName ||
                      'My Walnut Field'
                    }
                    areaHectares={mapMetrics.areaHectares}
                    areaM2={mapMetrics.areaM2}
                  />
                </View>
              )}

              {mapMetrics && activePins.length >= 3 ? (
                <View style={styles.mapPreviewBox}>
                  <Text style={styles.mapPreviewTitle}>
                    Mapped Area: {mapMetrics.areaHectares} ha (
                    {mapMetrics.areaM2.toLocaleString()} m²) •{' '}
                    {mapMetrics.widthMeters}m × {mapMetrics.heightMeters}m
                  </Text>
                  <Text style={styles.mapPreviewMeta}>
                    {computeTreeSpacingGuidance(
                      mapMetrics.areaHectares,
                      mapSourceMode === 'modal'
                        ? parseInt(fTreeCount, 10) || 100
                        : selectedField?.treeCount ?? 100,
                      DEFAULT_TREE_SPACING_METERS
                    ).message}
                  </Text>
                  <Text style={styles.mapPreviewSplit}>
                    Auto-Split Result:{' '}
                    {buildFieldSections(
                      mapSourceMode === 'modal'
                        ? parseInt(fTreeCount, 10) || 100
                        : selectedField?.treeCount ?? 100,
                      selectedField?.quadrants ?? []
                    ).length > 4
                      ? `${buildFieldSections(mapSourceMode === 'modal' ? parseInt(fTreeCount, 10) || 100 : selectedField?.treeCount ?? 100, selectedField?.quadrants ?? []).length} sub-areas (14×14 trees each, section > 200 trees)`
                      : '4 Crossed Sections (NW, NE, SW, SE)'}
                  </Text>
                </View>
              ) : (
                <Text style={styles.spacingBannerText}>
                  Drop at least 3 corner pins on the satellite map above (or tap &quot;Drop 4 Corners Here&quot;) to calculate field area and see neighbor fields.
                </Text>
              )}

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setMapModalVisible(false)}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveBtn}
                  onPress={() => void handleApplyMapPins()}
                >
                  <Text style={styles.saveBtnText}>Save Location &amp; Split</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (Colors: AppColorPalette, isDark: boolean) =>
  StyleSheet.create({
  container: { marginTop: 6, marginBottom: 14 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.walnutGreen[700],
  },
  fieldChipRow: { gap: 8, paddingBottom: 10 },
  fieldChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    backgroundColor: Colors.surface.card,
  },
  fieldChipTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  collapseFieldBtn: {
    minWidth: 42,
    minHeight: 42,
    padding: 8,
    borderRadius: 10,
    backgroundColor: Colors.walnutGreen[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldChipActive: {
    borderColor: Colors.walnutGreen[700],
    backgroundColor: Colors.walnutGreen[50],
  },
  fieldChipTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutShell[700],
  },
  fieldChipTitleActive: { color: Colors.walnutGreen[900] },
  fieldChipMeta: { fontSize: 10, color: Colors.walnutShell[500], marginTop: 2 },
  fieldCard: {
    backgroundColor: Colors.surface.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    padding: 14,
  },
  fieldHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 10,
  },
  fieldTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  fieldSubtitle: {
    fontSize: 11,
    color: Colors.walnutShell[500],
    marginTop: 2,
  },
  editBtn: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.walnutGreen[100],
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[800],
  },
  mapBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: Colors.walnutShell[50],
    borderWidth: 1,
    borderColor: Colors.walnutShell[200],
    marginBottom: 8,
  },
  mapCoordText: { fontSize: 12, fontWeight: '800', color: Colors.walnutGreen[900] },
  weatherLinkSub: {
    fontSize: 10.5,
    color: Colors.walnutGreen[800],
    fontWeight: '600',
    marginTop: 2,
    lineHeight: 14,
  },
  fieldNoteText: { fontSize: 11, color: Colors.walnutShell[500], marginTop: 2 },
  mapBtn: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.walnutGreen[700],
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  mapBtnText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  syncWeatherFieldBtn: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.walnutGreen[100],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  syncWeatherFieldBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    flexShrink: 1,
  },
  yieldSummaryBar: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  yieldStat: {
    flex: 1,
    backgroundColor: Colors.walnutGreen[50],
    borderRadius: 10,
    padding: 8,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
  },
  yieldStatLabel: { fontSize: 10, fontWeight: '700', color: Colors.walnutShell[500] },
  yieldStatVal: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    marginTop: 2,
  },
  gridGuideText: {
    fontSize: 11,
    color: Colors.walnutShell[500],
    marginBottom: 8,
  },
  squareGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quadrantBox: {
    width: '48.5%',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.walnutShell[200],
    backgroundColor: Colors.walnutShell[50],
    padding: 10,
  },
  quadrantBoxSampled: {
    borderColor: Colors.walnutGreen[600],
    backgroundColor: Colors.walnutGreen[50],
  },
  quadrantTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  quadrantBadge: {
    fontSize: 11,
    fontWeight: '900',
    color: Colors.walnutGreen[900],
  },
  quadrantEvidence: { fontSize: 11, color: Colors.walnutShell[700] },
  quadrantTreeLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.walnutGreen[800],
  },
  quadrantMetric: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutShell[700],
    marginTop: 2,
  },
  quadrantNote: {
    fontSize: 10,
    color: Colors.walnutShell[500],
    marginTop: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 28, 16, 0.55)',
    justifyContent: 'center',
    padding: 16,
  },
  modalScrollWrap: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  modalCard: {
    backgroundColor: Colors.surface.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 12,
    color: Colors.walnutShell[500],
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    marginTop: 8,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    backgroundColor: Colors.walnutGreen[50],
    color: Colors.walnutGreen[900],
  },
  twoCol: { flexDirection: 'row', gap: 10 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  choicePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.walnutShell[200],
    backgroundColor: Colors.walnutShell[50],
  },
  choicePillActive: {
    borderColor: Colors.walnutGreen[700],
    backgroundColor: Colors.walnutGreen[100],
  },
  choicePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.walnutShell[700],
  },
  choicePillTextActive: {
    color: Colors.walnutGreen[900],
    fontWeight: '800',
  },
  evidenceRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  evidenceBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.walnutShell[700],
    paddingVertical: 10,
    borderRadius: 10,
  },
  evidenceBtnText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  scannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.walnutGreen[100],
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  scannerBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[800],
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  cancelBtn: {
    minHeight: 44,
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: Colors.walnutShell[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.walnutShell[700],
  },
  saveBtn: {
    minHeight: 44,
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: Colors.walnutGreen[700],
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
  visualLocationBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    backgroundColor: Colors.walnutGreen[50],
    gap: 8,
  },
  visualLocationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  visualLocationTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  visualLocationSub: {
    fontSize: 10.5,
    color: Colors.text.secondary,
    marginTop: 2,
    lineHeight: 14,
  },
  openMapFormBtn: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.walnutGreen[700],
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  openMapFormBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  pinStatusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  pinStatusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.walnutGreen[50],
    borderWidth: 1,
    borderColor: Colors.surface.border,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  pinStatusChipReady: {
    backgroundColor: isDark ? '#13261A' : '#DCFCE7',
    borderColor: isDark ? '#166534' : '#86EFAC',
  },
  pinStatusText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: Colors.text.secondary,
  },
  spacingBanner: {
    marginTop: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: Colors.walnutGreen[50],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
  },
  spacingBannerWarn: {
    backgroundColor: isDark ? '#2B200F' : '#FFF5EB',
    borderColor: isDark ? '#92400E' : '#E8A87C',
  },
  spacingBannerInfo: {
    backgroundColor: Colors.walnutShell[50],
    borderColor: Colors.walnutShell[200],
  },
  spacingBannerTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    marginBottom: 2,
  },
  spacingBannerText: {
    fontSize: 11,
    color: Colors.walnutShell[700],
    lineHeight: 15,
  },
  launchMapsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1A73E8',
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 8,
    marginBottom: 8,
  },
  launchMapsBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  pinLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.walnutGreen[800],
    marginBottom: 2,
  },
  mapPreviewBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: Colors.walnutGreen[50],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    gap: 4,
  },
  mapPreviewTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  mapPreviewMeta: {
    fontSize: 11,
    color: Colors.walnutShell[700],
    lineHeight: 15,
  },
  mapPreviewSplit: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[800],
  },
  fieldSubtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  areaConvLine: {
    fontSize: 10,
    color: Colors.walnutGreen[800],
    fontWeight: '600',
    marginTop: 3,
  },
  areaLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  areaConvModalBanner: {
    marginTop: 8,
    padding: 9,
    borderRadius: 10,
    backgroundColor: Colors.walnutGreen[50],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
  },
  areaConvModalTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  areaConvModalText: {
    fontSize: 10,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  expectedYieldCard: {
    backgroundColor: Colors.surface.cardTinted,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    borderRadius: 12,
    padding: 11,
    marginBottom: 10,
    gap: 8,
  },
  expectedHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  expectedTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  expectedStagePill: {
    backgroundColor: Colors.walnutGreen[200],
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  expectedStageNonBearing: {
    backgroundColor: isDark ? '#451A03' : '#FEF3C7',
  },
  expectedStageText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  expectedCompareRow: {
    flexDirection: 'row',
    gap: 8,
  },
  expectedCompareBox: {
    flex: 1,
    backgroundColor: Colors.surface.card,
    borderRadius: 10,
    padding: 9,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
  },
  expectedCompareBoxActual: {
    flex: 1,
    backgroundColor: Colors.walnutGreen[100],
    borderRadius: 10,
    padding: 9,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[400],
  },
  expectedBoxLbl: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.text.secondary,
  },
  expectedBoxMain: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.walnutGreen[900],
    marginTop: 2,
  },
  expectedBoxSub: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.walnutGreen[800],
    marginTop: 2,
  },
  expectedBoxMicro: {
    fontSize: 10,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  expectedNoteText: {
    fontSize: 11,
    color: Colors.text.secondary,
    lineHeight: 15,
  },
  scanUpdateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.walnutGreen[700],
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  scanUpdateBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  scanStatsBox: {
    marginTop: 12,
    padding: 11,
    borderRadius: 12,
    backgroundColor: Colors.surface.cardTinted,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    gap: 6,
  },
  scanStatsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scanStatsTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  scanStatsEmpty: {
    fontSize: 11,
    color: Colors.text.secondary,
    lineHeight: 16,
  },
  scanStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.walnutGreen[100],
    paddingTop: 6,
  },
  scanStatsRowTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  scanStatsRowSub: {
    fontSize: 10,
    color: Colors.text.secondary,
  },
  scanStatsVal: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[700],
  },
  offlinePermRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 8,
    padding: 9,
    borderRadius: 10,
    backgroundColor: Colors.walnutGreen[50],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
  },
  offlinePermTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  offlinePermSub: {
    fontSize: 10.5,
    color: Colors.text.secondary,
    lineHeight: 14,
    marginTop: 2,
  },
});
