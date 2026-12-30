/**
 * Content: Animated first-login & replayable How-To-Use onboarding tour modal.
 * Uses React Native Animated API (zero extra dependencies) with theme-aware mini-screen previews.
 * Functions: OnboardingTourModal()
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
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
import { useWalnutCloud } from '../providers/ConvexClerkProvider';
import {
  ONBOARDING_SLIDES,
  type OnboardingPreviewType,
} from '../domain/help/helpContent';

function MiniScreenPreview({
  type,
  pulseAnim,
  colors,
  isDark,
}: {
  type: OnboardingPreviewType;
  pulseAnim: Animated.Value;
  colors: AppColorPalette;
  isDark: boolean;
}) {
  const styles = useMemo(() => createPreviewStyles(colors, isDark), [colors, isDark]);
  const pulseScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.04],
  });
  const pulseOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1],
  });

  if (type === 'orchard') {
    return (
      <View style={styles.phoneFrame}>
        <View style={styles.topBar}>
          <Text style={styles.topBarTitle}>Orchard Blocks</Text>
          <Animated.View
            style={[
              styles.highlightPill,
              { transform: [{ scale: pulseScale }], opacity: pulseOpacity },
            ]}
          >
            <Ionicons name="cloud-offline-outline" size={12} color="#FFFFFF" />
            <Text style={styles.highlightPillText}>Offline Safe</Text>
          </Animated.View>
        </View>
        <View style={styles.mapBox}>
          <Ionicons name="map-outline" size={26} color={colors.walnutGreen[700]} />
          <Text style={styles.mapLabel}>Free Map • 18 Offline Tiles Cached</Text>
        </View>
        <View style={styles.rowCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>North Chandler Block</Text>
            <Text style={styles.rowSub}>42 trees • 4.2 ha • Local SQLite OK</Text>
          </View>
          <Ionicons name="checkmark-circle" size={20} color={colors.walnutGreen[600]} />
        </View>
      </View>
    );
  }

  if (type === 'care') {
    return (
      <View style={styles.phoneFrame}>
        <View style={styles.topBar}>
          <Text style={styles.topBarTitle}>Care Plan</Text>
          <Text style={styles.topBarMeta}>4 Live Cycles</Text>
        </View>
        <View style={styles.cycleGrid}>
          {['Winter', 'Feeding', 'Pruning', 'Watering'].map((label, idx) => (
            <Animated.View
              key={label}
              style={[
                styles.cycleChip,
                idx === 1 && styles.cycleChipActive,
                idx === 1 && { transform: [{ scale: pulseScale }], opacity: pulseOpacity },
              ]}
            >
              <Text
                style={[
                  styles.cycleChipText,
                  idx === 1 && styles.cycleChipTextActive,
                ]}
              >
                {label}
              </Text>
            </Animated.View>
          ))}
        </View>
        <View style={styles.rowCard}>
          <Ionicons name="checkbox-outline" size={20} color={colors.walnutGreen[700]} />
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Early-Spring Care Task</Text>
            <Text style={styles.rowSub}>56 dp gloved tap target • Due in 6d</Text>
          </View>
        </View>
      </View>
    );
  }

  if (type === 'sync') {
    return (
      <View style={styles.phoneFrame}>
        <View style={styles.topBar}>
          <Text style={styles.topBarTitle}>FIFO Sync Queue</Text>
          <Text style={styles.topBarMeta}>Oldest First</Text>
        </View>
        <View style={styles.fifoRow}>
          <View style={styles.fifoNode}>
            <Text style={styles.fifoText}>#1 Local</Text>
          </View>
          <Ionicons name="arrow-forward" size={16} color={colors.walnutGreen[700]} />
          <View style={styles.fifoNode}>
            <Text style={styles.fifoText}>Cloud ACK</Text>
          </View>
          <Ionicons name="arrow-forward" size={16} color={colors.walnutGreen[700]} />
          <View style={[styles.fifoNode, styles.fifoDone]}>
            <Text style={styles.fifoDoneText}>Cleared</Text>
          </View>
        </View>
        <Animated.View
          style={[
            styles.amberBanner,
            { transform: [{ scale: pulseScale }], opacity: pulseOpacity },
          ]}
        >
          <Ionicons name="warning" size={16} color="#D97706" />
          <Text style={styles.amberText}>5+ days unsynced? Warning pop-up alerts you!</Text>
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={styles.phoneFrame}>
      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}>Camera & CSV Export</Text>
        <Animated.View
          style={[
            styles.calBadge,
            { transform: [{ scale: pulseScale }], opacity: pulseOpacity },
          ]}
        >
          <Text style={styles.calBadgeText}>CALIBRATION</Text>
        </Animated.View>
      </View>
      <View style={styles.camBox}>
        <Ionicons name="scan-outline" size={28} color="#FFFFFF" />
        <Text style={styles.camLabel}>Preview estimate + manual count override</Text>
      </View>
      <View style={styles.csvBtnPreview}>
        <Ionicons name="cloud-download-outline" size={16} color="#FFFFFF" />
        <Text style={styles.csvBtnText}>Export Cloud-Only CSV (EP-05)</Text>
      </View>
    </View>
  );
}

export function OnboardingTourModal() {
  const { colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const { showOnboardingTour, closeOnboardingTour } = useWalnutCloud();
  const [stepIndex, setStepIndex] = useState(0);

  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(1 / ONBOARDING_SLIDES.length)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (showOnboardingTour) {
      setStepIndex(0);
      progressAnim.setValue(1 / ONBOARDING_SLIDES.length);
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      loop.start();
      return () => loop.stop();
    }
    return undefined;
  }, [showOnboardingTour, progressAnim, pulseAnim]);

  const animateToStep = (nextIndex: number) => {
    const direction = nextIndex > stepIndex ? 1 : -1;
    setStepIndex(nextIndex);
    fadeAnim.setValue(0);
    slideAnim.setValue(direction * 24);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: (nextIndex + 1) / ONBOARDING_SLIDES.length,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  };

  if (!showOnboardingTour) {
    return null;
  }

  const slide = ONBOARDING_SLIDES[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === ONBOARDING_SLIDES.length - 1;
  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Modal
      visible={showOnboardingTour}
      transparent
      animationType="fade"
      onRequestClose={closeOnboardingTour}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <Text style={styles.stepLabel}>
              Step {slide.stepNumber} of {ONBOARDING_SLIDES.length}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.skipBtn}
              onPress={closeOnboardingTour}
            >
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.progressTrack}>
            <Animated.View
              style={[styles.progressFill, { width: progressWidth }]}
            />
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollBody}>
            <Animated.View
              style={{
                opacity: fadeAnim,
                transform: [{ translateX: slideAnim }],
                gap: 12,
              }}
            >
              <MiniScreenPreview
                type={slide.previewType}
                pulseAnim={pulseAnim}
                colors={colors}
                isDark={isDark}
              />

              <View>
                <Text style={styles.title}>{slide.title}</Text>
                <Text style={styles.subtitle}>{slide.subtitle}</Text>
              </View>

              <View style={styles.bulletList}>
                {slide.bullets.map((bullet) => (
                  <View key={bullet} style={styles.bulletRow}>
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={colors.walnutGreen[600]}
                    />
                    <Text style={styles.bulletText}>{bullet}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.tipBox}>
                <Ionicons name="bulb-outline" size={16} color={colors.walnutGreen[800]} />
                <Text style={styles.tipText}>{slide.tip}</Text>
              </View>
            </Animated.View>
          </ScrollView>

          <View style={styles.dotsRow}>
            {ONBOARDING_SLIDES.map((s, idx) => (
              <TouchableOpacity
                key={s.id}
                accessibilityRole="button"
                accessibilityLabel={`Go to step ${idx + 1}`}
                hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
                onPress={() => animateToStep(idx)}
                style={[styles.dot, idx === stepIndex && styles.dotActive]}
              />
            ))}
          </View>

          <View style={styles.navRow}>
            <TouchableOpacity
              accessibilityRole="button"
              disabled={isFirst}
              onPress={() => animateToStep(Math.max(0, stepIndex - 1))}
              style={[styles.secondaryBtn, isFirst && styles.btnDisabled]}
            >
              <Text style={styles.secondaryBtnText}>Back</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() =>
                isLast
                  ? closeOnboardingTour()
                  : animateToStep(Math.min(ONBOARDING_SLIDES.length - 1, stepIndex + 1))
              }
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>
                {isLast ? 'Get Started' : 'Next'}
              </Text>
              <Ionicons
                name={isLast ? 'checkmark' : 'arrow-forward'}
                size={18}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createPreviewStyles = (Colors: AppColorPalette, isDark: boolean) =>
  StyleSheet.create({
    phoneFrame: {
      backgroundColor: Colors.surface.canvas,
      borderRadius: 16,
      borderWidth: 1.5,
      borderColor: Colors.walnutGreen[300],
      padding: 12,
      gap: 10,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    topBarTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    topBarMeta: {
      fontSize: 11,
      fontWeight: '700',
      color: Colors.text.secondary,
    },
    highlightPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: Colors.walnutGreen[700],
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 999,
    },
    highlightPillText: {
      fontSize: 10,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    mapBox: {
      backgroundColor: isDark ? 'rgba(107,158,88,0.18)' : Colors.walnutGreen[100],
      borderRadius: 10,
      paddingVertical: 14,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    mapLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: Colors.walnutGreen[900],
    },
    rowCard: {
      backgroundColor: Colors.surface.card,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: Colors.surface.border,
      padding: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    rowTitle: {
      fontSize: 12,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    rowSub: {
      fontSize: 11,
      color: Colors.text.secondary,
      marginTop: 1,
    },
    cycleGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    cycleChip: {
      width: '48%',
      backgroundColor: Colors.surface.card,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: Colors.surface.border,
      paddingVertical: 8,
      alignItems: 'center',
    },
    cycleChipActive: {
      backgroundColor: Colors.walnutGreen[700],
      borderColor: Colors.walnutGreen[800],
    },
    cycleChipText: {
      fontSize: 12,
      fontWeight: '700',
      color: Colors.walnutGreen[900],
    },
    cycleChipTextActive: {
      color: '#FFFFFF',
    },
    fifoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 4,
    },
    fifoNode: {
      flex: 1,
      backgroundColor: Colors.surface.card,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[300],
      paddingVertical: 10,
      alignItems: 'center',
    },
    fifoDone: {
      backgroundColor: Colors.walnutGreen[700],
      borderColor: Colors.walnutGreen[800],
    },
    fifoText: {
      fontSize: 11,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    fifoDoneText: {
      fontSize: 11,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    amberBanner: {
      backgroundColor: isDark ? 'rgba(217,119,6,0.22)' : '#FEF3C7',
      borderRadius: 10,
      borderWidth: 1,
      borderColor: '#D97706',
      padding: 9,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    amberText: {
      flex: 1,
      fontSize: 11,
      fontWeight: '700',
      color: isDark ? '#FCD34D' : '#92400E',
    },
    calBadge: {
      backgroundColor: '#D97706',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
    },
    calBadgeText: {
      fontSize: 10,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    camBox: {
      backgroundColor: '#1E2A1C',
      borderRadius: 10,
      paddingVertical: 16,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    camLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: '#E5F2DF',
    },
    csvBtnPreview: {
      backgroundColor: Colors.walnutShell[700],
      borderRadius: 10,
      paddingVertical: 9,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    csvBtnText: {
      fontSize: 12,
      fontWeight: '800',
      color: '#FFFFFF',
    },
  });

const createStyles = (Colors: AppColorPalette, isDark: boolean) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(12, 18, 12, 0.68)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 16,
    },
    card: {
      width: '100%',
      maxWidth: 440,
      maxHeight: '90%',
      backgroundColor: Colors.surface.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
      padding: 18,
      gap: 12,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    stepLabel: {
      fontSize: 12,
      fontWeight: '800',
      color: Colors.walnutGreen[800],
      textTransform: 'uppercase',
    },
    skipBtn: {
      minHeight: 40,
      paddingHorizontal: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
    skipText: {
      fontSize: 13,
      fontWeight: '700',
      color: Colors.text.secondary,
    },
    progressTrack: {
      height: 6,
      backgroundColor: Colors.walnutGreen[100],
      borderRadius: 999,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      backgroundColor: Colors.walnutGreen[600],
      borderRadius: 999,
    },
    scrollBody: {
      flexGrow: 0,
    },
    title: {
      fontSize: 20,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    subtitle: {
      fontSize: 13,
      color: Colors.text.secondary,
      marginTop: 2,
    },
    bulletList: {
      gap: 8,
    },
    bulletRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
    },
    bulletText: {
      flex: 1,
      fontSize: 13,
      lineHeight: 19,
      color: Colors.text.primary,
    },
    tipBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: isDark ? 'rgba(107,158,88,0.16)' : Colors.walnutGreen[50],
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
      borderRadius: 12,
      padding: 10,
    },
    tipText: {
      flex: 1,
      fontSize: 12,
      lineHeight: 17,
      color: Colors.walnutGreen[900],
      fontWeight: '600',
    },
    dotsRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 8,
    },
    dot: {
      width: 9,
      height: 9,
      borderRadius: 999,
      backgroundColor: Colors.walnutGreen[200],
    },
    dotActive: {
      width: 22,
      backgroundColor: Colors.walnutGreen[700],
    },
    navRow: {
      flexDirection: 'row',
      gap: 10,
    },
    secondaryBtn: {
      minHeight: 48,
      paddingHorizontal: 18,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: Colors.surface.border,
      backgroundColor: Colors.surface.canvas,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: Colors.text.primary,
    },
    btnDisabled: {
      opacity: 0.4,
    },
    primaryBtn: {
      flex: 1,
      minHeight: 48,
      borderRadius: 12,
      backgroundColor: Colors.walnutGreen[700],
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 16,
    },
    primaryBtnText: {
      fontSize: 14,
      fontWeight: '800',
      color: '#FFFFFF',
    },
  });
