import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Platform,
  Image,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppColorPalette } from '../../src/theme/colors';
import { useAppTheme } from '../../src/providers/ThemeProvider';
import {
  CanopyQuadrant,
  ScannerMode,
  calculateTreeYieldEstimate,
  getWeightsStatus,
  runOnDeviceInference,
} from '../../src/services/yoloService';
import { INITIAL_TREES } from '../../src/data/walnutLifecycle';
import { useWalnutCloud } from '../../src/providers/ConvexClerkProvider';
import { LockedTabNotice } from '../../src/components/LockedTabNotice';
import { HelpButton } from '../../src/components/HelpModal';

const QUADRANTS: CanopyQuadrant[] = ['North', 'East', 'South', 'West'];

const SCANNER_PREVIEW_IMAGES: Record<ScannerMode, number> = {
  canopy: require('../../assets/scanner/canopy-preview.jpg'),
  ground: require('../../assets/scanner/ground-preview.jpg'),
  growth: require('../../assets/scanner/growth-preview.jpg'),
};

function shouldPlacePillBelow(
  mode: ScannerMode,
  idx: number,
  isSimulated: boolean
): boolean {
  if (!isSimulated) return false;
  if (mode === 'canopy') {
    return idx === 1 || idx === 2 || idx === 5;
  }
  if (mode === 'ground') {
    return idx === 5;
  }
  return false;
}

export default function CameraAiScreen() {
  const router = useRouter();
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const {
    isSignedIn,
    userProfile,
    fields,
    trees,
    recordedScans,
    recordCameraScanToStatistics,
  } = useWalnutCloud();
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<ScannerMode>('canopy');
  const [selectedTreeIndex, setSelectedTreeIndex] = useState(0);
  const [selectedFieldId, setSelectedFieldId] = useState<string>(
    fields[0]?.id ?? 'field-north-01'
  );
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    fields[0]?.quadrants[0]?.quadrantId ?? 'NW'
  );
  const [frameSeed, setFrameSeed] = useState(1);
  const [activeQuadrant, setActiveQuadrant] = useState<CanopyQuadrant>('North');
  const [quadrantCounts, setQuadrantCounts] = useState<
    Record<CanopyQuadrant, number>
  >({
    North: 64,
    East: 58,
    South: 68,
    West: 58,
  });
  const [groundPickedSession, setGroundPickedSession] = useState(42);
  const [savedScanBanner, setSavedScanBanner] = useState<string | null>(null);
  const [lastFrameUri, setLastFrameUri] = useState<string | undefined>(undefined);
  const [capturing, setCapturing] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);

  useEffect(() => {
    if (
      params.mode === 'canopy' ||
      params.mode === 'ground' ||
      params.mode === 'growth'
    ) {
      setMode(params.mode);
    }
  }, [params.mode]);

  if (!isSignedIn) {
    return (
      <LockedTabNotice
        title="Sign In Required for Camera AI"
        description="Sign in to run orchard tree scans and save yield counts to your local SQLite & cloud backup."
      />
    );
  }

  if (
    userProfile.accountType === 'wholesaler' &&
    !userProfile.enableOrchardTools
  ) {
    return <Redirect href="/(tabs)/marketplace" />;
  }

  const weightsStatus = getWeightsStatus();
  const treePool = trees.length > 0 ? trees : INITIAL_TREES;
  const activeTree = treePool[selectedTreeIndex % treePool.length];
  const activeField = fields.find((f) => f.id === selectedFieldId) ?? fields[0] ?? null;
  const activeSectionId =
    activeField?.quadrants.some((q) => q.quadrantId === selectedSectionId)
      ? selectedSectionId
      : activeField?.quadrants[0]?.quadrantId ?? 'NW';
  const inferenceResult = runOnDeviceInference(mode, lastFrameUri, frameSeed);
  const detections = inferenceResult.boxes;
  const showLiveCamera = Platform.OS !== 'web' && Boolean(permission?.granted);

  const yieldEstimate = calculateTreeYieldEstimate(
    quadrantCounts,
    activeTree.canopyDensity
  );

  const saveScanRecord = async (
    nextCounts: Record<CanopyQuadrant, number>,
    nextDetectionsCount: number,
    isSimulatedEngine: boolean
  ) => {
    if (!activeField) return;
    const est = calculateTreeYieldEstimate(
      nextCounts,
      activeField.canopyDensity
    );
    const avgDia = Number((35.6 + ((frameSeed % 5) * 0.4)).toFixed(1));
    await recordCameraScanToStatistics({
      fieldId: activeField.id,
      fieldName: activeField.name,
      quadrantId: activeSectionId,
      treeName: activeTree.name,
      variety: activeField.variety,
      mode,
      detectedInFrame: nextDetectionsCount,
      estimatedTreeNuts: est.estimatedTotalNuts,
      estimatedTreeKg: est.estimatedWeightKg,
      avgNutDiameterMm: avgDia,
    });
    const modeTag = isSimulatedEngine ? ' [Calibration Preview]' : ' [TFLite]';
    setSavedScanBanner(
      `Recorded${modeTag} to ${activeField.name} (${activeSectionId}): ${est.estimatedTotalNuts} nuts/tree (~${est.estimatedWeightKg} kg).`
    );
  };

  const handleCaptureFrame = async () => {
    if (!isSignedIn) {
      router.push('/auth');
      return;
    }
    if (capturing) return;
    setCapturing(true);
    try {
      let capturedUri: string | undefined;
      if (showLiveCamera && cameraRef.current?.takePictureAsync) {
        try {
          const photo = await cameraRef.current.takePictureAsync({
            quality: 0.4,
            skipProcessing: true,
          });
          capturedUri = photo?.uri;
          if (capturedUri) {
            setLastFrameUri(capturedUri);
          }
        } catch {
          // Keep live HUD resilient if camera snapshot throws on rapid tap
        }
      }
      const nextSeed = frameSeed + 1;
      setFrameSeed(nextSeed);
      const nextInference = runOnDeviceInference(mode, capturedUri, nextSeed);
      let nextCounts = quadrantCounts;
      if (mode === 'canopy') {
        const frameCount = nextInference.isSimulated
          ? 55 + ((nextSeed * 7) % 22)
          : nextInference.boxes.length;
        nextCounts = {
          ...quadrantCounts,
          [activeQuadrant]: frameCount,
        };
        setQuadrantCounts(nextCounts);
      } else if (mode === 'ground') {
        setGroundPickedSession((prev) => prev + nextInference.boxes.length);
      }
      await saveScanRecord(
        nextCounts,
        nextInference.boxes.length,
        nextInference.isSimulated
      );
    } finally {
      setCapturing(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Mode Switcher: Option 1 (Canopy Count) vs Option 2 (Ground Finder) vs Growth */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: '#E9F4E2' }}>
            Camera AI Scanner
          </Text>
          <HelpButton
            help={{
              title: 'Camera AI Scanner Modes',
              whatItDoes:
                'Estimates walnut counts on tree canopies, detects fallen nuts on the ground, and tracks hull/leaf health.',
              howToDoIt: [
                'Choose "1. Tree Count" for canopy quadrants (North/East/South/West), "2. Ground" for harvest pickup, or "3. Health".',
                'Point at the tree or ground and tap Capture Frame.',
              ],
              whatToExpect:
                'Detected counts update the tree yield estimate and save to your local SQLite queue.',
            }}
          />
        </View>
        <View style={styles.modeTabs}>
          <TouchableOpacity
            style={[styles.modeTab, mode === 'canopy' && styles.modeTabActive]}
            onPress={() => setMode('canopy')}
          >
            <Ionicons
              name="leaf"
              size={15}
              color={mode === 'canopy' ? Colors.walnutGreen[900] : '#FFF'}
            />
            <Text
              style={[
                styles.modeTabText,
                mode === 'canopy' && styles.modeTabTextActive,
              ]}
            >
              1. Tree Count
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.modeTab, mode === 'ground' && styles.modeTabActive]}
            onPress={() => setMode('ground')}
          >
            <Ionicons
              name="locate"
              size={15}
              color={mode === 'ground' ? Colors.walnutGreen[900] : '#FFF'}
            />
            <Text
              style={[
                styles.modeTabText,
                mode === 'ground' && styles.modeTabTextActive,
              ]}
            >
              2. Ground Picker
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.modeTab, mode === 'growth' && styles.modeTabActive]}
            onPress={() => setMode('growth')}
          >
            <Ionicons
              name="analytics"
              size={15}
              color={mode === 'growth' ? Colors.walnutGreen[900] : '#FFF'}
            />
            <Text
              style={[
                styles.modeTabText,
                mode === 'growth' && styles.modeTabTextActive,
              ]}
            >
              3. Growth Size
            </Text>
          </TouchableOpacity>
        </View>

        {/* Active Camera Mode Status Strip */}
        <View style={styles.weightStrip}>
          <Ionicons name="sparkles" size={15} color={Colors.walnutGreen[200]} />
          <Text style={styles.weightStripText}>
            {mode === 'ground'
              ? 'Ground Harvest Finder • Fallen Nut Detection'
              : mode === 'growth'
              ? 'Nut Sizing & Husk Health Check'
              : 'Canopy Yield Counter • 4-Quadrant Estimator'}
          </Text>
          <View
            style={[
              styles.simBadge,
              inferenceResult.isSimulated && styles.simBadgePreview,
            ]}
          >
            <Text style={styles.simBadgeText}>
              {inferenceResult.isSimulated ? 'CALIBRATION' : 'TFLITE LIVE'}
            </Text>
          </View>
        </View>

        {/* Camera Viewfinder / Placeholder Preview Stage with Detection Boxes */}
        <View
          style={[
            styles.viewfinder,
            !showLiveCamera && styles.viewfinderPreviewMode,
            mode === 'ground' && styles.viewfinderGround,
          ]}
        >
          {showLiveCamera ? (
            <CameraView
              ref={cameraRef}
              style={styles.absoluteFillBox}
              facing="back"
            />
          ) : null}

          {/* Background Context / Permission Prompt Hint */}
          <View style={styles.viewfinderTopOverlay}>
            <Text style={styles.viewfinderWatermark}>
              {showLiveCamera
                ? inferenceResult.engineLabel.toUpperCase()
                : 'SAMPLE PREVIEW • WAITING FOR TRAINED MODEL WEIGHTS'}{' '}
              •{' '}
              {mode === 'canopy'
                ? 'POINT AT TREE BRANCHES'
                : mode === 'ground'
                ? 'ORCHARD FLOOR VIEW'
                : 'CLOSE-UP NUT CALIBRATION'}
            </Text>
            {Platform.OS !== 'web' && !permission?.granted && (
              <TouchableOpacity
                style={styles.cameraPermBtn}
                onPress={() => void requestPermission()}
              >
                <Ionicons name="camera" size={14} color="#FFFFFF" />
                <Text style={styles.cameraPermBtnText}>
                  Enable Live Camera Feed
                </Text>
              </TouchableOpacity>
            )}
            {showLiveCamera && inferenceResult.isSimulated && (
              <Text style={styles.weightNoticeText}>
                {weightsStatus.canopyReady || weightsStatus.groundReady
                  ? 'Link native tensor runtime in EAS build for live execution'
                  : 'Waiting for exported model weights (calibration boxes shown)'}
              </Text>
            )}
          </View>

          {showLiveCamera ? (
            detections.map((box, idx) => {
              const placeBelow = shouldPlacePillBelow(
                mode,
                idx,
                inferenceResult.isSimulated
              );
              return (
                <View
                  key={box.id}
                  style={[
                    styles.bbox,
                    {
                      left: `${box.xPct}%`,
                      top: `${box.yPct}%`,
                      width: `${box.widthPct}%`,
                      height: `${box.heightPct}%`,
                      borderColor: box.color,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.bboxLabelPill,
                      placeBelow
                        ? styles.bboxLabelPillBottom
                        : styles.bboxLabelPillTop,
                      { backgroundColor: box.color },
                    ]}
                  >
                    <Text numberOfLines={1} style={styles.bboxLabelText}>
                      {box.label}
                    </Text>
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.previewStage}>
              <Image
                source={SCANNER_PREVIEW_IMAGES[mode]}
                style={styles.previewImage}
                resizeMode="cover"
                accessibilityLabel={`${mode} walnut detection sample preview`}
              />
              {detections.map((box, idx) => {
                const placeBelow = shouldPlacePillBelow(
                  mode,
                  idx,
                  inferenceResult.isSimulated
                );
                return (
                  <View
                    key={box.id}
                    style={[
                      styles.bbox,
                      {
                        left: `${box.xPct}%`,
                        top: `${box.yPct}%`,
                        width: `${box.widthPct}%`,
                        height: `${box.heightPct}%`,
                        borderColor: box.color,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.bboxLabelPill,
                        placeBelow
                          ? styles.bboxLabelPillBottom
                          : styles.bboxLabelPillTop,
                        { backgroundColor: box.color },
                      ]}
                    >
                      <Text numberOfLines={1} style={styles.bboxLabelText}>
                        {box.label}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* Bottom Viewfinder Live Telemetry Overlay */}
          <View style={styles.hudOverlayBottom}>
            <View>
              <Text style={styles.hudCountBig}>{detections.length}</Text>
              <Text style={styles.hudCountSub}>
                {mode === 'ground'
                  ? 'Fallen Walnuts Highlighted'
                  : 'Walnuts in Current Frame'}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.shutterButton}
              disabled={capturing}
              onPress={() => void handleCaptureFrame()}
            >
              <View style={styles.shutterInner} />
            </TouchableOpacity>

            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.hudRightValue}>
                {mode === 'ground'
                  ? `${groundPickedSession} Picked`
                  : `${yieldEstimate.estimatedTotalNuts} Est.`}
              </Text>
              <Text style={styles.hudCountSub}>
                {mode === 'ground'
                  ? 'Session Total'
                  : `~${yieldEstimate.estimatedWeightKg} kg Yield`}
              </Text>
            </View>
          </View>
        </View>

        {/* Mode-Specific Control Panel */}
        {mode === 'canopy' ? (
          <View style={styles.controlCard}>
            <View style={styles.controlHeader}>
              <Text style={styles.controlTitle}>
                4-Quadrant Tree Yield Estimator
              </Text>
              <TouchableOpacity
                onPress={() =>
                  setSelectedTreeIndex(
                    (prev) => (prev + 1) % treePool.length
                  )
                }
              >
                <Text style={styles.treeSwitchLink}>{activeTree.name} ▾</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.quadrantRow}>
              {QUADRANTS.map((q) => {
                const active = activeQuadrant === q;
                return (
                  <TouchableOpacity
                    key={q}
                    style={[
                      styles.quadrantBox,
                      active && styles.quadrantBoxActive,
                    ]}
                    onPress={() => setActiveQuadrant(q)}
                  >
                    <Text style={styles.quadrantLabel}>{q}</Text>
                    <Text style={styles.quadrantValue}>
                      {quadrantCounts[q]}
                    </Text>
                    <Text style={styles.quadrantSub}>nuts</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.formulaSummary}>
              <Text style={styles.formulaText}>
                Raw 4-Side Sum: <Text style={styles.bold}>{yieldEstimate.rawSum}</Text> ×
                Occlusion ({activeTree.canopyDensity}:{' '}
                <Text style={styles.bold}>×{yieldEstimate.occlusionFactor}</Text>) ={' '}
                <Text style={styles.highlightGreen}>
                  {yieldEstimate.estimatedTotalNuts} Walnuts (~
                  {yieldEstimate.estimatedWeightKg} kg)
                </Text>
              </Text>
            </View>
          </View>
        ) : mode === 'ground' ? (
          <View style={styles.controlCard}>
            <Text style={styles.controlTitle}>
              Post-Harvest Ground Nut Finder
            </Text>
            <Text style={styles.groundDesc}>
              Highlights fallen walnuts camouflaged among brown leaves, hulls,
              and grass with bright visual outlines so nothing is left behind
              after shaking.
            </Text>
            <View style={styles.groundLegendRow}>
              <View style={styles.legendItem}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: Colors.visionHud.groundClean },
                  ]}
                />
                <Text style={styles.legendText}>Clean Shell Walnut</Text>
              </View>
              <View style={styles.legendItem}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: Colors.visionHud.groundInHull },
                  ]}
                />
                <Text style={styles.legendText}>Partially Hulled / Under Leaves</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.controlCard}>
            <Text style={styles.controlTitle}>
              Visual Growth & Husk Blight Analytics
            </Text>
            <Text style={styles.groundDesc}>
              Measures nut cross-section diameter (36.8 mm) and inspects green
              husk surface for Walnut Blight or Husk Fly staining.
            </Text>
          </View>
        )}

        {/* Record & Save Scan to Target Orchard Field Block Statistics */}
        {activeField && (
          <View style={[styles.controlCard, { marginTop: 12 }]}>
            <Text style={styles.controlTitle}>
              Save Detection to Orchard Block Statistics
            </Text>
            <Text style={[styles.groundDesc, { marginBottom: 8 }]}>
              Select which field block & section receives this scan&apos;s count and yield average. Tapping the camera shutter also records automatically.
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.fieldChipRow}
            >
              {fields.map((field) => {
                const selected = field.id === activeField.id;
                return (
                  <TouchableOpacity
                    key={field.id}
                    style={[
                      styles.fieldSelectPill,
                      selected && styles.fieldSelectPillActive,
                    ]}
                    onPress={() => {
                      setSelectedFieldId(field.id);
                      if (field.quadrants[0]) {
                        setSelectedSectionId(field.quadrants[0].quadrantId);
                      }
                    }}
                  >
                    <Text
                      style={[
                        styles.fieldSelectText,
                        selected && styles.fieldSelectTextActive,
                      ]}
                    >
                      {field.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.sectionChipRow}>
              {activeField.quadrants.map((q) => {
                const selected = q.quadrantId === activeSectionId;
                return (
                  <TouchableOpacity
                    key={q.quadrantId}
                    style={[
                      styles.sectionSelectPill,
                      selected && styles.sectionSelectPillActive,
                    ]}
                    onPress={() => setSelectedSectionId(q.quadrantId)}
                  >
                    <Text
                      style={[
                        styles.sectionSelectText,
                        selected && styles.sectionSelectTextActive,
                      ]}
                    >
                      {q.quadrantId}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.recordBtn}
              onPress={() =>
                void saveScanRecord(
                  quadrantCounts,
                  detections.length,
                  inferenceResult.isSimulated
                )
              }
            >
              <Ionicons name="save-outline" size={16} color="#FFFFFF" />
              <Text style={styles.recordBtnText}>
                Record &amp; Save Scan to {activeField.name} ({activeSectionId})
              </Text>
            </TouchableOpacity>

            {savedScanBanner && (
              <View style={styles.savedBanner}>
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={Colors.walnutGreen[800]}
                />
                <Text style={styles.savedBannerText}>{savedScanBanner}</Text>
              </View>
            )}
          </View>
        )}

        {/* Recent Recorded Camera Scans History */}
        <View style={[styles.controlCard, { marginTop: 12 }]}>
          <Text style={styles.controlTitle}>
            Recorded Scan History ({recordedScans.length})
          </Text>
          {recordedScans.slice(0, 5).map((scan) => (
            <View key={scan.id} style={styles.scanHistoryRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.scanHistoryTitle}>
                  {scan.fieldName} • {scan.quadrantId}
                </Text>
                <Text style={styles.scanHistorySub}>
                  {scan.treeName} ({scan.mode}) • {scan.detectedInFrame} in frame •{' '}
                  {scan.avgNutDiameterMm} mm
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.scanHistoryVal}>
                  {scan.estimatedTreeNuts} nuts
                </Text>
                <Text style={styles.scanHistorySub}>
                  ~{scan.estimatedTreeKg} kg/tree
                </Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (Colors: AppColorPalette) =>
  StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#11180F',
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 14,
    paddingBottom: 36,
  },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: '#1E2B1B',
    borderRadius: 14,
    padding: 4,
    marginBottom: 10,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    gap: 5,
  },
  modeTabActive: {
    backgroundColor: '#CFE3C4',
  },
  modeTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D5E5CC',
  },
  modeTabTextActive: {
    color: '#1A2616',
    fontWeight: '800',
  },
  weightStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1B2718',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    marginBottom: 12,
    gap: 6,
  },
  weightStripText: {
    flex: 1,
    fontSize: 11,
    color: '#CFE3C4',
    fontFamily: 'monospace',
  },
  simBadge: {
    backgroundColor: Colors.walnutGreen[700],
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  simBadgePreview: {
    backgroundColor: '#9A6700',
  },
  simBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  viewfinder: {
    height: 360,
    backgroundColor: '#1E331A',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colors.walnutGreen[500],
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  viewfinderPreviewMode: {
    height: 'auto',
    backgroundColor: '#11180F',
    justifyContent: 'flex-start',
  },
  absoluteFillBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  previewStage: {
    width: '100%',
    maxWidth: 560,
    aspectRatio: 4 / 3,
    alignSelf: 'center',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#11180F',
  },
  previewImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  viewfinderGround: {
    backgroundColor: '#2E261B',
    borderColor: Colors.visionHud.groundClean,
  },
  viewfinderTopOverlay: {
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 6,
    zIndex: 2,
    backgroundColor: 'rgba(17, 24, 15, 0.72)',
  },
  viewfinderWatermark: {
    fontSize: 10,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.85)',
    backgroundColor: 'rgba(17, 24, 15, 0.55)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    textAlign: 'center',
    letterSpacing: 0.6,
  },
  cameraPermBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.walnutGreen[700],
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  cameraPermBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  weightNoticeText: {
    fontSize: 10,
    color: '#FDE68A',
    backgroundColor: 'rgba(17, 24, 15, 0.68)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    textAlign: 'center',
  },
  bbox: {
    position: 'absolute',
    borderWidth: 2.5,
    borderRadius: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.45,
    shadowRadius: 3,
    elevation: 3,
  },
  bboxLabelPill: {
    position: 'absolute',
    left: -2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.4,
    shadowRadius: 2,
    elevation: 4,
  },
  bboxLabelPillTop: {
    top: -19,
  },
  bboxLabelPillBottom: {
    bottom: -19,
  },
  bboxLabelText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#0F1F0D',
  },
  hudOverlayBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(17, 24, 15, 0.82)',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  hudCountBig: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.visionHud.groundClean,
  },
  hudRightValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#CFE3C4',
  },
  hudCountSub: {
    fontSize: 11,
    color: '#CFE3C4',
  },
  shutterButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: '#CFE3C4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.walnutGreen[500],
  },
  controlCard: {
    backgroundColor: Colors.walnutGreen[50],
    borderRadius: 18,
    padding: 15,
  },
  controlHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  controlTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  treeSwitchLink: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[700],
    backgroundColor: Colors.walnutGreen[200],
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  quadrantRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  quadrantBox: {
    flex: 1,
    backgroundColor: Colors.surface.card,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.surface.border,
  },
  quadrantBoxActive: {
    backgroundColor: Colors.walnutGreen[200],
    borderColor: Colors.walnutGreen[600],
    borderWidth: 1.5,
  },
  quadrantLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text.secondary,
  },
  quadrantValue: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.walnutGreen[900],
    marginVertical: 2,
  },
  quadrantSub: {
    fontSize: 10,
    color: Colors.text.muted,
  },
  formulaSummary: {
    backgroundColor: Colors.walnutGreen[100],
    padding: 10,
    borderRadius: 10,
  },
  formulaText: {
    fontSize: 12,
    color: Colors.walnutGreen[900],
    lineHeight: 18,
  },
  bold: {
    fontWeight: '800',
  },
  highlightGreen: {
    fontWeight: '900',
    color: Colors.walnutGreen[700],
  },
  groundDesc: {
    fontSize: 13,
    color: Colors.text.secondary,
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 10,
  },
  groundLegendRow: {
    flexDirection: 'row',
    gap: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.walnutGreen[900],
  },
  fieldChipRow: {
    gap: 8,
    paddingBottom: 10,
  },
  fieldSelectPill: {
    backgroundColor: Colors.surface.card,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  fieldSelectPillActive: {
    backgroundColor: Colors.walnutGreen[700],
    borderColor: Colors.walnutGreen[800],
  },
  fieldSelectText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  fieldSelectTextActive: {
    color: '#FFFFFF',
  },
  sectionChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  sectionSelectPill: {
    backgroundColor: Colors.surface.card,
    borderWidth: 1,
    borderColor: Colors.walnutShell[200],
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  sectionSelectPillActive: {
    backgroundColor: Colors.walnutGreen[200],
    borderColor: Colors.walnutGreen[600],
  },
  sectionSelectText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutShell[700],
  },
  sectionSelectTextActive: {
    color: Colors.walnutGreen[900],
  },
  recordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.walnutGreen[700],
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  recordBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  savedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    backgroundColor: Colors.walnutGreen[100],
    borderRadius: 10,
    padding: 9,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
  },
  savedBannerText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.walnutGreen[900],
  },
  scanHistoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.walnutGreen[200],
    gap: 8,
  },
  scanHistoryTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  scanHistorySub: {
    fontSize: 10,
    color: Colors.text.secondary,
    marginTop: 1,
  },
  scanHistoryVal: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[700],
  },
});

