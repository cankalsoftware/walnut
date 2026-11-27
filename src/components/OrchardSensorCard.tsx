import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppColorPalette } from '../theme/colors';
import { useAppTheme } from '../providers/ThemeProvider';
import {
  buildSensorEducationHelp,
  evaluateAlertLevelColors,
  evaluateSensorHealthColor,
  TuyaSensorNode,
} from '../data/walnutLifecycle';
import { HelpButton } from './HelpModal';

function adaptAlertColorsForTheme(
  v: ReturnType<typeof evaluateAlertLevelColors>,
  isDark: boolean
) {
  if (!isDark) return v;
  if (v.level === 'danger') {
    return {
      ...v,
      bgColor: '#2D1416',
      pillBg: '#3D1A1D',
      borderColor: '#991B1B',
      textColor: '#FCA5A5',
      accentColor: '#F87171',
    };
  }
  if (v.level === 'watch') {
    return {
      ...v,
      bgColor: '#2B200F',
      pillBg: '#3B2B13',
      borderColor: '#92400E',
      textColor: '#FCD34D',
      accentColor: '#FBBF24',
    };
  }
  return {
    ...v,
    bgColor: '#13261A',
    pillBg: '#193322',
    borderColor: '#166534',
    textColor: '#86EFAC',
    accentColor: '#4ADE80',
  };
}

export function SensorColorLegend() {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  return (
    <View style={styles.legendBar}>
      <View style={styles.legendItem}>
        <View style={[styles.legendDot, { backgroundColor: '#15803D' }]} />
        <Text style={styles.legendText}>Good (Optimal)</Text>
      </View>
      <View style={styles.legendItem}>
        <View style={[styles.legendDot, { backgroundColor: '#D97706' }]} />
        <Text style={styles.legendText}>Watch (Adjust Soon)</Text>
      </View>
      <View style={styles.legendItem}>
        <View style={[styles.legendDot, { backgroundColor: '#DC2626' }]} />
        <Text style={styles.legendText}>Danger (Act Now)</Text>
      </View>
    </View>
  );
}

export function OrchardSensorCard({
  sensor,
  showControls = false,
  onToggleDisplay,
  onSetTestStatus,
  onPressCard,
}: {
  sensor: TuyaSensorNode;
  showControls?: boolean;
  onToggleDisplay?: (id: string) => void;
  onSetTestStatus?: (id: string, status: TuyaSensorNode['statusLabel']) => void;
  onPressCard?: () => void;
}) {
  const { colors: Colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const visual = adaptAlertColorsForTheme(evaluateSensorHealthColor(sensor), isDark);
  const forecastVisual = adaptAlertColorsForTheme(
    evaluateAlertLevelColors(sensor.fourteenDayForecast.level),
    isDark
  );
  const helpContent = buildSensorEducationHelp(sensor);

  const quickEducationLine =
    visual.level === 'danger'
      ? `Danger action: ${sensor.educationGuide.howToReduce}`
      : visual.level === 'watch'
        ? `Watch guidance: ${sensor.educationGuide.howToReduce}`
        : `Within expected date target (${sensor.expectedForDateDisplay}). Keep monitoring.`;

  const CardWrapper: React.ComponentType<any> = onPressCard
    ? TouchableOpacity
    : View;

  return (
    <CardWrapper
      style={[
        styles.card,
        {
          borderColor: visual.borderColor,
          borderLeftColor: visual.accentColor,
        },
      ]}
      onPress={onPressCard}
      activeOpacity={0.85}
    >
      {/* Header Row: Icon + Title + Color Level Pill + ? Grower Guide */}
      <View style={styles.headerRow}>
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: visual.pillBg },
          ]}
        >
          <Ionicons
            name={sensor.iconName as any}
            size={18}
            color={visual.accentColor}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.sensorLabel}>{sensor.label}</Text>
          <Text style={styles.sensorModel} numberOfLines={1}>
            {sensor.deviceModel}
          </Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: visual.pillBg, borderColor: visual.borderColor },
          ]}
        >
          <View
            style={[styles.statusDot, { backgroundColor: visual.accentColor }]}
          />
          <Text style={[styles.statusBadgeText, { color: visual.textColor }]}>
            {visual.shortText}
          </Text>
        </View>
        <HelpButton help={helpContent} size={18} />
      </View>

      {/* Two-Half Comparison Row: Left = Current Device Reading | Right = Expected for Today's Date */}
      <View style={styles.splitRow}>
        {/* Left Half: Current Reading */}
        <View
          style={[
            styles.halfBox,
            {
              backgroundColor: visual.bgColor,
              borderColor: visual.borderColor,
            },
          ]}
        >
          <Text style={styles.halfCaption}>CURRENT READING</Text>
          <Text style={[styles.currentValue, { color: visual.textColor }]}>
            {sensor.valueDisplay}
          </Text>
          <Text style={styles.halfSub} numberOfLines={2}>
            {sensor.subValueDisplay}
          </Text>
        </View>

        {/* Right Half: Average Expected for Date */}
        <View style={styles.expectedHalfBox}>
          <Text style={styles.halfCaption}>EXPECTED FOR DATE</Text>
          <Text style={styles.expectedValue}>
            {sensor.expectedForDateDisplay}
          </Text>
          <Text style={styles.halfSub} numberOfLines={2}>
            {sensor.expectedSeasonContext}
          </Text>
        </View>
      </View>

      {/* Color-Coded Education Quick Guidance Strip */}
      <View
        style={[
          styles.educationTipStrip,
          { backgroundColor: visual.bgColor, borderColor: visual.borderColor },
        ]}
      >
        <Ionicons
          name={
            visual.level === 'danger'
              ? 'warning'
              : visual.level === 'watch'
                ? 'alert-circle'
                : 'school-outline'
          }
          size={14}
          color={visual.accentColor}
        />
        <Text
          style={[styles.educationTipText, { color: visual.textColor }]}
          numberOfLines={2}
        >
          {quickEducationLine} Tap ? to learn how to raise/lower.
        </Text>
      </View>

      {/* 14-Day Forecast Prediction Warning Banner */}
      <View
        style={[
          styles.forecastBanner,
          {
            backgroundColor: forecastVisual.bgColor,
            borderColor: forecastVisual.borderColor,
          },
        ]}
      >
        <View style={styles.forecastTitleRow}>
          <Ionicons
            name="calendar-outline"
            size={13}
            color={forecastVisual.accentColor}
          />
          <Text
            style={[
              styles.forecastHeadline,
              { color: forecastVisual.textColor },
            ]}
          >
            {sensor.fourteenDayForecast.headline}
          </Text>
        </View>
        <Text
          style={[styles.forecastActionText, { color: forecastVisual.textColor }]}
        >
          {sensor.fourteenDayForecast.growerAction}
        </Text>
      </View>

      {/* Optional Settings & Test Level Controls (shown on Sensor Settings page) */}
      {showControls && (
        <View style={styles.controlsFooter}>
          {onSetTestStatus && (
            <View style={styles.testLevelGroup}>
              <Text style={styles.testLevelLbl}>Test Level:</Text>
              {(
                [
                  { status: 'Optimal' as const, label: 'Good', color: '#15803D' },
                  { status: 'Watch' as const, label: 'Watch', color: '#D97706' },
                  { status: 'Alert' as const, label: 'Danger', color: '#DC2626' },
                ] as const
              ).map((opt) => {
                const active = sensor.statusLabel === opt.status;
                return (
                  <TouchableOpacity
                    key={opt.status}
                    style={[
                      styles.testLevelChip,
                      active && {
                        backgroundColor: opt.color,
                        borderColor: opt.color,
                      },
                    ]}
                    onPress={() => onSetTestStatus(sensor.id, opt.status)}
                  >
                    <Text
                      style={[
                        styles.testLevelChipText,
                        active && { color: '#FFFFFF' },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
          {onToggleDisplay && (
            <View style={styles.switchWrap}>
              <Text style={styles.switchLbl}>Front Screen</Text>
              <Switch
                value={sensor.enabledOnFrontDisplay}
                onValueChange={() => onToggleDisplay(sensor.id)}
                trackColor={{
                  false: '#CBD5C0',
                  true: Colors.walnutGreen[500],
                }}
              />
            </View>
          )}
        </View>
      )}
    </CardWrapper>
  );
}

const createStyles = (Colors: AppColorPalette) =>
  StyleSheet.create({
  legendBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    backgroundColor: Colors.walnutGreen[50],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  card: {
    backgroundColor: Colors.surface.card,
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 12,
    marginBottom: 10,
    gap: 9,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sensorLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  sensorModel: {
    fontSize: 10,
    color: Colors.text.secondary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '900',
  },
  splitRow: {
    flexDirection: 'row',
    gap: 8,
  },
  halfBox: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    padding: 9,
  },
  expectedHalfBox: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    backgroundColor: Colors.surface.cardTinted,
    padding: 9,
  },
  halfCaption: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.text.secondary,
    letterSpacing: 0.3,
  },
  currentValue: {
    fontSize: 19,
    fontWeight: '900',
    marginTop: 2,
  },
  expectedValue: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.walnutGreen[900],
    marginTop: 4,
  },
  halfSub: {
    fontSize: 10,
    color: Colors.text.secondary,
    marginTop: 3,
    lineHeight: 13,
  },
  educationTipStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  educationTipText: {
    flex: 1,
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 14,
  },
  forecastBanner: {
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 7,
    gap: 3,
  },
  forecastTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  forecastHeadline: {
    flex: 1,
    fontSize: 11,
    fontWeight: '800',
  },
  forecastActionText: {
    fontSize: 10,
    fontWeight: '600',
    lineHeight: 14,
  },
  controlsFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.walnutGreen[100],
  },
  testLevelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  testLevelLbl: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.text.secondary,
    marginRight: 2,
  },
  testLevelChip: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    backgroundColor: Colors.surface.card,
  },
  testLevelChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  switchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  switchLbl: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.text.secondary,
  },
});
