import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppColorPalette } from '../theme/colors';
import { useAppTheme } from '../providers/ThemeProvider';
import {
  CareTask,
  CareVisualGuideType,
  DEFAULT_DUMMY_GUIDES_BY_TYPE,
  getWeatherAdaptiveTaskAdvice,
  inferVisualGuideType,
  resolveCareTaskDummyGuide,
} from '../data/walnutLifecycle';
import { useWalnutCloud } from '../providers/ConvexClerkProvider';

const GUIDE_IMAGES: Record<CareVisualGuideType, number> = {
  pruning: require('../../assets/guides/walnut_pruning_guide.jpg'),
  winter_manure_kp: require('../../assets/guides/walnut_fertilizer_guide.jpg'),
  fertilizer_npk: require('../../assets/guides/walnut_fertilizer_guide.jpg'),
  irrigation_30_90: require('../../assets/guides/walnut_irrigation_guide.jpg'),
  winter_whitewash: require('../../assets/guides/walnut_whitewash_harvest_guide.jpg'),
  harvest_hullsplit: require('../../assets/guides/walnut_whitewash_harvest_guide.jpg'),
};

const GUIDE_TOPICS: Array<{
  type: CareVisualGuideType;
  label: string;
  icon: string;
}> = [
  { type: 'pruning', label: 'Pruning', icon: 'cut-outline' },
  { type: 'winter_manure_kp', label: 'Winter Manure & K-P', icon: 'leaf-outline' },
  { type: 'fertilizer_npk', label: 'Fertilizer N-K-Zn-B', icon: 'flask-outline' },
  { type: 'irrigation_30_90', label: 'Water 30/90cm', icon: 'water-outline' },
  { type: 'winter_whitewash', label: 'Whitewash & Chill', icon: 'snow-outline' },
  { type: 'harvest_hullsplit', label: 'Harvest & Dry', icon: 'basket-outline' },
];

const WEATHER_STATUS_STYLE_LIGHT = {
  go: {
    bg: '#F0FDF4',
    border: '#86EFAC',
    text: '#166534',
    badgeBg: '#15803D',
    icon: 'checkmark-circle' as const,
  },
  caution: {
    bg: '#FFFBEB',
    border: '#FCD34D',
    text: '#92400E',
    badgeBg: '#D97706',
    icon: 'alert-circle' as const,
  },
  hold: {
    bg: '#FEF2F2',
    border: '#FCA5A5',
    text: '#991B1B',
    badgeBg: '#DC2626',
    icon: 'hand-left' as const,
  },
};

const WEATHER_STATUS_STYLE_DARK = {
  go: {
    bg: '#13261A',
    border: '#166534',
    text: '#86EFAC',
    badgeBg: '#15803D',
    icon: 'checkmark-circle' as const,
  },
  caution: {
    bg: '#2B200F',
    border: '#92400E',
    text: '#FCD34D',
    badgeBg: '#D97706',
    icon: 'alert-circle' as const,
  },
  hold: {
    bg: '#2D1416',
    border: '#991B1B',
    text: '#FCA5A5',
    badgeBg: '#DC2626',
    icon: 'hand-left' as const,
  },
};

export function CareVisualGuideModal({
  visible,
  task,
  initialGuideType = 'pruning',
  onClose,
}: {
  visible: boolean;
  task: CareTask | null;
  initialGuideType?: CareVisualGuideType;
  onClose: () => void;
}) {
  const { liveWeather, careSetup } = useWalnutCloud();
  const { colors: Colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, isDark), [Colors, isDark]);
  const [selectedType, setSelectedType] =
    useState<CareVisualGuideType>(initialGuideType);

  useEffect(() => {
    if (task) {
      setSelectedType(inferVisualGuideType(task));
    } else {
      setSelectedType(initialGuideType);
    }
  }, [task, initialGuideType, visible]);

  const activeGuide =
    task && inferVisualGuideType(task) === selectedType
      ? resolveCareTaskDummyGuide(task)
      : DEFAULT_DUMMY_GUIDES_BY_TYPE[selectedType];

  const advice = task
    ? getWeatherAdaptiveTaskAdvice(task, liveWeather, careSetup.soilType)
    : getWeatherAdaptiveTaskAdvice(
        {
          id: `handbook-${selectedType}`,
          title: activeGuide.title,
          category:
            selectedType === 'pruning'
              ? 'pruning'
              : selectedType === 'irrigation_30_90'
                ? 'watering'
                : selectedType === 'harvest_hullsplit'
                  ? 'harvest'
                  : selectedType === 'fertilizer_npk' ||
                      selectedType === 'winter_manure_kp'
                    ? 'feeding'
                    : 'winter',
          visualGuideType: selectedType,
          seasonYear: 2026,
          treeAgeYear: 7,
          treeStageTitle: 'Chandler Reference',
          sortOrderDate: '2026-11-22',
          seasonLabel: 'Annual',
          monthRange: 'Year-Round',
          dueDateLabel: 'Annual Repeat',
          countdownLabel: '',
          cycleIntervalLabel: '',
          completed: false,
          pushNotificationEnabled: true,
          priority: 'high',
          description: '',
          dosageOrTip: '',
        },
        liveWeather,
        careSetup.soilType
      );

  const adviceColors = (
    isDark ? WEATHER_STATUS_STYLE_DARK : WEATHER_STATUS_STYLE_LIGHT
  )[advice.status];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>
                CHANDLER GROWER GUIDE • STEP-BY-STEP
              </Text>
              <Text style={styles.title}>{activeGuide.title}</Text>
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.closeBtnText}>Close</Text>
            </TouchableOpacity>
          </View>

          {/* Topic Switcher Tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.topicStrip}
          >
            {GUIDE_TOPICS.map((item) => {
              const active = item.type === selectedType;
              return (
                <TouchableOpacity
                  key={item.type}
                  style={[styles.topicPill, active && styles.topicPillActive]}
                  onPress={() => setSelectedType(item.type)}
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                >
                  <Ionicons
                    name={item.icon as any}
                    size={13}
                    color={active ? '#FFFFFF' : Colors.walnutGreen[900]}
                  />
                  <Text
                    style={[
                      styles.topicPillText,
                      active && styles.topicPillTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={{ paddingBottom: 24 }}
            showsVerticalScrollIndicator={false}
          >
            {/* Live Weather-Adaptive Suggestion Banner */}
            <View
              style={[
                styles.weatherBox,
                {
                  backgroundColor: adviceColors.bg,
                  borderColor: adviceColors.border,
                },
              ]}
            >
              <View style={styles.weatherHeaderRow}>
                <View
                  style={[
                    styles.weatherBadge,
                    { backgroundColor: adviceColors.badgeBg },
                  ]}
                >
                  <Ionicons name={adviceColors.icon} size={13} color="#FFFFFF" />
                  <Text style={styles.weatherBadgeText}>{advice.badge}</Text>
                </View>
                {liveWeather && (
                  <Text style={styles.weatherMetaText}>
                    {liveWeather.locationLabel} • {liveWeather.conditionSummary}
                  </Text>
                )}
              </View>
              <Text style={[styles.weatherText, { color: adviceColors.text }]}>
                {advice.recommendation}
              </Text>
            </View>

            {/* Visual Illustrated Diagram */}
            <View style={styles.diagramCard}>
              <Text style={styles.sectionHeader}>
                Visual Illustration Guide
              </Text>
              <Image
                source={GUIDE_IMAGES[selectedType]}
                style={styles.diagramImage}
                resizeMode="contain"
              />
              {selectedType === 'winter_whitewash' && (
                <Text style={styles.diagramCaption}>
                  Left illustration: Coat South/Southwest trunk bark with 50/50 white water-based latex paint to reflect afternoon sun rays and prevent winter freeze cracking.
                </Text>
              )}
              {selectedType === 'harvest_hullsplit' && (
                <Text style={styles.diagramCaption}>
                  Right illustration: Harvest at 80% green hull split, de-hull &amp; wash within 24 hours, and warm-air dry strictly below 43°C (110°F) down to 8% moisture.
                </Text>
              )}
              {selectedType === 'winter_manure_kp' && (
                <View style={styles.fourSplitBar}>
                  <Text style={styles.fourSplitTitle}>
                    Winter Aged Manure + K &amp; P Window (Post-Harvest -&gt; Pre-Spring Cutoff):
                  </Text>
                  <View style={styles.fourSplitRow}>
                    {[
                      'Nov/Dec Base',
                      'Jan Mid-Winter',
                      'Mid-Feb CUTOFF',
                      'May Start N',
                    ].map((slot) => (
                      <View
                        key={slot}
                        style={[
                          styles.fourSplitCell,
                          slot.includes('CUTOFF') && { backgroundColor: '#B45309' },
                        ]}
                      >
                        <Text style={styles.fourSplitCellText}>{slot}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
              {selectedType === 'fertilizer_npk' && (
                <View style={styles.fourSplitBar}>
                  <Text style={styles.fourSplitTitle}>
                    Monthly Nitrogen Cycle (Start May -&gt; Final Cutoff Mid-Aug):
                  </Text>
                  <View style={styles.fourSplitRow}>
                    {['May 25%', 'Jun 25%', 'Jul 25%', 'Aug STOP'].map((slot) => (
                      <View key={slot} style={styles.fourSplitCell}>
                        <Text style={styles.fourSplitCellText}>{slot}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
              {selectedType === 'irrigation_30_90' && (
                <View style={styles.fourSplitBar}>
                  <Text style={styles.fourSplitTitle}>
                    Monthly Water Repeat (Start May -&gt; Final Stop Mid-Sept):
                  </Text>
                  <View style={styles.fourSplitRow}>
                    {[
                      'May Start',
                      'Jun 2x/14d',
                      'Jul 3x/10d',
                      'Aug 3x/10d',
                      'Sep STOP',
                    ].map((slot) => (
                      <View
                        key={slot}
                        style={[
                          styles.fourSplitCell,
                          slot.includes('STOP') && { backgroundColor: '#B45309' },
                        ]}
                      >
                        <Text style={styles.fourSplitCellText}>{slot}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>

            {/* 1. WHAT (Plain English) */}
            <View style={styles.infoSection}>
              <Text style={styles.whatBadge}>WHAT IS THIS?</Text>
              <Text style={styles.bodyText}>
                {activeGuide.whatPlainEnglish}
              </Text>
            </View>

            {/* 2. WHY (Importance to Tree & Nuts) */}
            <View style={styles.infoSection}>
              <Text style={styles.whyBadge}>WHY DO WE DO IT?</Text>
              <Text style={styles.bodyText}>{activeGuide.whyItMatters}</Text>
            </View>

            {/* 3. WHEN & REPEAT CYCLE */}
            <View style={styles.whenBox}>
              <Text style={styles.whenBadge}>
                WHEN &amp; REPEAT SCHEDULE (START -&gt; REPEAT -&gt; STOP)
              </Text>
              <Text style={styles.whenText}>
                {activeGuide.whenAndRepeatCycle}
              </Text>
            </View>

            {/* 4. HOW — STEP-BY-STEP */}
            <View style={styles.actContainer}>
              <Text style={styles.actTitle}>HOW TO DO IT STEP-BY-STEP</Text>

              {/* 1 — CHECK BEFORE STARTING */}
              <View style={styles.actStepCard}>
                <View style={styles.actStepBadge}>
                  <Text style={styles.actStepBadgeText}>
                    1. CHECK BEFORE STARTING (Tree, Soil &amp; Weather)
                  </Text>
                </View>
                {activeGuide.actAssess.map((line, i) => (
                  <View key={i} style={styles.bulletRow}>
                    <Ionicons
                      name="eye-outline"
                      size={14}
                      color={Colors.walnutGreen[800]}
                      style={{ marginTop: 2 }}
                    />
                    <Text style={styles.bulletText}>{line}</Text>
                  </View>
                ))}
              </View>

              {/* 2 — HOW MUCH & HOW LONG */}
              <View style={styles.actStepCard}>
                <View
                  style={[styles.actStepBadge, { backgroundColor: '#1D4ED8' }]}
                >
                  <Text style={styles.actStepBadgeText}>
                    2. HOW MUCH &amp; HOW LONG (By Tree Age &amp; Weather)
                  </Text>
                </View>
                {activeGuide.actCalculate.map((line, i) => (
                  <View key={i} style={styles.bulletRow}>
                    <Ionicons
                      name="calculator-outline"
                      size={14}
                      color="#1D4ED8"
                      style={{ marginTop: 2 }}
                    />
                    <Text style={styles.bulletText}>{line}</Text>
                  </View>
                ))}
              </View>

              {/* 3 — STEP-BY-STEP IN THE ORCHARD */}
              <View style={styles.actStepCard}>
                <View
                  style={[
                    styles.actStepBadge,
                    { backgroundColor: Colors.walnutGreen[700] },
                  ]}
                >
                  <Text style={styles.actStepBadgeText}>
                    3. STEP-BY-STEP IN THE ORCHARD
                  </Text>
                </View>
                {activeGuide.actTakeAction.map((line, i) => (
                  <View key={i} style={styles.bulletRow}>
                    <Ionicons
                      name="checkmark-circle"
                      size={15}
                      color={Colors.walnutGreen[700]}
                      style={{ marginTop: 2 }}
                    />
                    <Text style={styles.bulletText}>{line}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Target Benchmark Strip */}
            <View style={styles.targetBox}>
              <Text style={styles.targetLabel}>UC DAVIS / CHANDLER TARGET</Text>
              <Text style={styles.targetValue}>
                {activeGuide.leafOrSoilTarget}
              </Text>
            </View>

            {/* Common Mistakes to Avoid */}
            <View style={styles.mistakesBox}>
              <Text style={styles.mistakesHeader}>
                MISTAKES TO AVOID (Protect Trees &amp; Yield)
              </Text>
              {activeGuide.mistakesToAvoid.map((line, i) => (
                <View key={i} style={styles.bulletRow}>
                  <Ionicons
                    name="close-circle"
                    size={15}
                    color="#DC2626"
                    style={{ marginTop: 2 }}
                  />
                  <Text style={[styles.bulletText, { color: isDark ? '#FCA5A5' : '#7F1D1D' }]}>
                    {line}
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (Colors: AppColorPalette, isDark: boolean) =>
  StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 28, 16, 0.58)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
    maxHeight: '92%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.walnutGreen[700],
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    marginTop: 2,
  },
  closeBtn: {
    minHeight: 44,
    minWidth: 68,
    backgroundColor: Colors.walnutGreen[100],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  topicStrip: {
    gap: 8,
    paddingBottom: 10,
  },
  topicPill: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.walnutGreen[50],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  topicPillActive: {
    backgroundColor: Colors.walnutGreen[700],
    borderColor: Colors.walnutGreen[800],
  },
  topicPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  topicPillTextActive: {
    color: '#FFFFFF',
  },
  scrollBody: {
    flexGrow: 0,
  },
  weatherBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
    marginBottom: 12,
    gap: 6,
  },
  weatherHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  weatherBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  weatherBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  weatherMetaText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.text.secondary,
  },
  weatherText: {
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 17,
  },
  diagramCard: {
    backgroundColor: Colors.surface.cardTinted,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    borderRadius: 14,
    padding: 10,
    marginBottom: 12,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  diagramImage: {
    width: '100%',
    height: 205,
    borderRadius: 10,
    marginTop: 6,
  },
  diagramCaption: {
    fontSize: 11,
    color: Colors.text.secondary,
    marginTop: 6,
    lineHeight: 16,
  },
  fourSplitBar: {
    marginTop: 8,
    backgroundColor: Colors.walnutGreen[50],
    borderRadius: 10,
    padding: 8,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
  },
  fourSplitTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    marginBottom: 6,
  },
  fourSplitRow: {
    flexDirection: 'row',
    gap: 4,
  },
  fourSplitCell: {
    flex: 1,
    backgroundColor: Colors.walnutGreen[700],
    borderRadius: 7,
    paddingVertical: 5,
    paddingHorizontal: 3,
    alignItems: 'center',
  },
  fourSplitCellText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  infoSection: {
    backgroundColor: Colors.surface.card,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    gap: 5,
  },
  whatBadge: {
    fontSize: 11,
    fontWeight: '900',
    color: Colors.walnutGreen[800],
    letterSpacing: 0.4,
  },
  whyBadge: {
    fontSize: 11,
    fontWeight: '900',
    color: Colors.walnutShell[700],
    letterSpacing: 0.4,
  },
  whenBox: {
    backgroundColor: isDark ? '#2B200F' : '#FFFBEB',
    borderWidth: 1,
    borderColor: isDark ? '#92400E' : '#FCD34D',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    gap: 5,
  },
  whenBadge: {
    fontSize: 11,
    fontWeight: '900',
    color: isDark ? '#FCD34D' : '#92400E',
    letterSpacing: 0.3,
  },
  whenText: {
    fontSize: 12,
    fontWeight: '700',
    color: isDark ? '#FEF3C7' : '#78350F',
    lineHeight: 18,
  },
  bodyText: {
    fontSize: 12.5,
    color: Colors.walnutGreen[900],
    lineHeight: 19,
  },
  actContainer: {
    gap: 9,
    marginBottom: 12,
  },
  actTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: Colors.walnutGreen[900],
    letterSpacing: 0.4,
  },
  actStepCard: {
    backgroundColor: Colors.surface.cardTinted,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    borderRadius: 12,
    padding: 11,
    gap: 6,
  },
  actStepBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.walnutShell[700],
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    marginBottom: 2,
  },
  actStepBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  bulletText: {
    flex: 1,
    fontSize: 12,
    color: Colors.text.secondary,
    lineHeight: 18,
  },
  targetBox: {
    backgroundColor: Colors.walnutGreen[100],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[400],
    borderRadius: 12,
    padding: 11,
    marginBottom: 10,
  },
  targetLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.walnutGreen[800],
    letterSpacing: 0.4,
  },
  targetValue: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    marginTop: 3,
    lineHeight: 17,
  },
  mistakesBox: {
    backgroundColor: isDark ? '#2D1416' : '#FEF2F2',
    borderWidth: 1,
    borderColor: isDark ? '#991B1B' : '#FCA5A5',
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  mistakesHeader: {
    fontSize: 12,
    fontWeight: '900',
    color: isDark ? '#FCA5A5' : '#991B1B',
  },
});
