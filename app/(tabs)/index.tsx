import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Modal,
  Image,
} from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppColorPalette } from '../../src/theme/colors';
import { useAppTheme } from '../../src/providers/ThemeProvider';
import {
  CareTask,
  computeTaskCountdownInfo,
  getOrchardTodayIso,
  GUIDANCE_POPUPS,
  getWeatherAdaptiveTaskAdvice,
  PHENOLOGY_STAGES,
} from '../../src/data/walnutLifecycle';
import { useWalnutCloud } from '../../src/providers/ConvexClerkProvider';
import { HelpButton } from '../../src/components/HelpModal';
import { OrchardFieldsSection } from '../../src/components/OrchardFieldsSection';
import {
  OrchardSensorCard,
  SensorColorLegend,
} from '../../src/components/OrchardSensorCard';
import { CareVisualGuideModal } from '../../src/components/CareVisualGuideModal';
import { OverdueCareAlertModal } from '../../src/components/OverdueCareAlertModal';
import {
  buildMobileNotificationAlerts,
  OrchardNotificationCenterModal,
} from '../../src/components/OrchardNotificationCenterModal';
import { LegalLinksRow } from '../../src/components/LegalLinksRow';
import { getLaunchRingFlags } from '../../src/config/launchRing';

const OPEN_WALNUT_HERO = require('../../assets/images/walnut-open-hero.jpg');

export default function OrchardDashboardScreen() {
  const router = useRouter();
  const { colors: Colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, isDark), [Colors, isDark]);
  const {
    isSignedIn,
    trees,
    careSetup,
    userProfile,
    publishedCareBanner,
    careFeed,
    careTasks,
    toggleCareTask,
    overdueAlertDismissed,
    dismissOverdueAlert,
    archivedNotificationIds,
    archiveMobileNotification,
    archiveAllMobileNotifications,
    restoreArchivedMobileNotification,
    marketplaceThreads,
    roleGroupMessages,
    sensors,
    liveWeather,
    isFetchingWeather,
    refreshOrchardLiveWeather,
  } = useWalnutCloud();
  const [activePopup, setActivePopup] = useState<'daily' | 'weekly' | null>(null);
  const [alertsModalVisible, setAlertsModalVisible] = useState(false);
  const [guidanceDismissed, setGuidanceDismissed] = useState(false);
  const [sensorsExpanded, setSensorsExpanded] = useState(false);
  const [guideModalTask, setGuideModalTask] = useState<CareTask | null>(null);
  const launchRing = getLaunchRingFlags();

  if (
    isSignedIn &&
    userProfile.accountType === 'wholesaler' &&
    !userProfile.enableOrchardTools
  ) {
    return <Redirect href="/(tabs)/marketplace" />;
  }

  const totalEstimatedNuts = trees.reduce(
    (acc, t) => acc + t.estimatedTotalNuts,
    0
  );
  const totalEstimatedKg = trees
    .reduce((acc, t) => acc + t.estimatedWeightKg, 0)
    .toFixed(1);

  const visibleFrontSensors = sensors.filter((s) => s.enabledOnFrontDisplay);

  const todayIso = getOrchardTodayIso();

  // Always show the next 2 upcoming/nearest (incomplete) care options; checked tasks disappear and advance the queue
  const upcomingFrontTasks = careTasks
    .filter((t) => !t.completed)
    .sort((a, b) => a.sortOrderDate.localeCompare(b.sortOrderDate))
    .slice(0, 2);

  const overdueTasks = careTasks
    .filter((t) => computeTaskCountdownInfo(t, todayIso).isOverdue)
    .sort((a, b) => a.sortOrderDate.localeCompare(b.sortOrderDate));

  const allMobileAlerts = buildMobileNotificationAlerts({
    careTasks,
    sensors,
    liveWeather,
    publishedCareBanner,
    careFeed,
    marketplaceThreads,
    roleGroupMessages,
    todayIso,
  });
  const activeMobileAlerts = allMobileAlerts.filter(
    (a) => !archivedNotificationIds.includes(a.id)
  );
  const hasUrgentOverdueAlert = activeMobileAlerts.some(
    (a) => a.category === 'overdue'
  );

  const getSoilGuidance = (soil: typeof careSetup.soilType) => {
    if (soil === 'sandy') {
      return 'Sandy soil drains fast — use shorter, more frequent drip pulses to keep root moisture steady.';
    }
    if (soil === 'clay') {
      return 'Clay soil holds water longer — use slower, deeper soak intervals and watch for root-zone saturation.';
    }
    return 'Loam soil holds balanced moisture — follow your standard drip schedule and check 30cm depth.';
  };

  const currentPopupData = activePopup
    ? !isSignedIn
      ? {
          ...GUIDANCE_POPUPS[activePopup],
          badge: `DEMO ${GUIDANCE_POPUPS[activePopup].badge}`,
          subtitle: 'Sample Demo Orchard • Sign in to calibrate to your location',
        }
      : activePopup === 'daily'
        ? {
            ...GUIDANCE_POPUPS.daily,
            badge: 'YOUR ORCHARD DAILY',
            title: `${userProfile.orchardName} Daily Guide`,
            subtitle: `${careSetup.locationZone} • ${careSetup.soilType.toUpperCase()} soil • ${trees.length} Trees`,
            cycleHighlight: `Water every ${careSetup.irrigationIntervalDays} days • Target ${careSetup.targetSoilMoisturePct}% root moisture`,
            actionItems: [
              getSoilGuidance(careSetup.soilType),
              `Inspect your ${trees.length} registered tree(s) (${totalEstimatedNuts} est. nuts / ${totalEstimatedKg} kg) for dark hulls or moisture stress.`,
              `Keep 30cm root zone near ${careSetup.targetSoilMoisturePct}% moisture before your next scheduled drip cycle.`,
            ],
          }
        : {
            ...GUIDANCE_POPUPS.weekly,
            badge: 'YOUR ORCHARD WEEKLY',
            title: `${userProfile.orchardName} Weekly Plan`,
            subtitle: `${careSetup.locationZone} • Chill Target: ${careSetup.chillHoursTarget} hrs`,
            cycleHighlight: `Chill Target: ${careSetup.chillHoursTarget} hrs • ${trees.length} Tree(s) Tracked`,
            actionItems: [
              `Review weekly moisture trends for your ${careSetup.soilType} soil in ${careSetup.locationZone}.`,
              `Log any new nut counts or area updates across your ${trees.length} registered tree(s).`,
              `Confirm irrigation interval (${careSetup.irrigationIntervalDays} days) matches local weather this week.`,
            ],
          }
    : null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Orchard Header */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>WalnutIQ</Text>
            <Text style={styles.subtitle}>
              {isSignedIn
                ? `${userProfile.orchardName} • ${careSetup.locationZone} • ${trees.length} Trees`
                : `Demo Orchard • Sign in to unlock menus & your location guide`}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <HelpButton
              help={{
                title: 'Orchard Home & Yield Overview',
                whatItDoes:
                  'Shows your upcoming care tasks, dismissible guidance, field blocks, and collapsible sensor telemetry.',
                howToDoIt: [
                  'Tap the Bell icon next to Account to view Latest Orchard Alerts.',
                  'Tap any Field Block chip to expand its details and 4-quadrant yield sampling.',
                  'Expand Walnuts Orchard Sensors to view live readings, Shop Sensors, or sensor Settings.',
                  'Use the Camera button in the bottom menu to scan tree canopies or fallen walnuts.',
                ],
                whatToExpect:
                  'Your orchard counts and care logs save locally in SQLite even offline, and sync to the cloud when signed in.',
              }}
            />
            <TouchableOpacity
              accessibilityLabel="Latest Orchard Alerts"
              style={[
                styles.bellBtn,
                hasUrgentOverdueAlert && styles.bellBtnOverdue,
              ]}
              onPress={() => setAlertsModalVisible(true)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name={
                  activeMobileAlerts.length > 0
                    ? 'notifications'
                    : 'notifications-outline'
                }
                size={21}
                color={
                  hasUrgentOverdueAlert ? '#DC2626' : Colors.walnutGreen[800]
                }
              />
              {activeMobileAlerts.length > 0 && (
                <View style={styles.bellBadge}>
                  <Text style={styles.bellBadgeText}>
                    {activeMobileAlerts.length > 9
                      ? '9+'
                      : activeMobileAlerts.length}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.syncChip}
              onPress={() => router.push('/auth')}
            >
              <Ionicons
                name={isSignedIn ? 'person-circle' : 'log-in-outline'}
                size={18}
                color={Colors.walnutGreen[800]}
              />
              <Text style={styles.syncChipText}>
                {isSignedIn ? 'Account' : 'Sign In'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Real Open-Walnut Photo Banner Directly Under WalnutIQ Heading */}
        <View style={styles.walnutHeroCard}>
          <Image
            source={OPEN_WALNUT_HERO}
            style={styles.walnutHeroImage}
            resizeMode="cover"
            accessibilityLabel="Ripe open Chandler walnuts on a walnut tree branch"
          />
          <View style={styles.walnutHeroCaptionStrip}>
            <View style={{ flex: 1 }}>
              <Text style={styles.walnutHeroStats}>
                {trees.length} Trees • {totalEstimatedNuts} Est. Nuts (~{totalEstimatedKg} kg)
              </Text>
            </View>
            <TouchableOpacity
              style={styles.walnutHeroCta}
              onPress={() =>
                router.push(isSignedIn ? '/(tabs)/scanner' : '/auth')
              }
            >
              <Ionicons
                name={isSignedIn ? 'camera' : 'log-in-outline'}
                size={13}
                color="#FFFFFF"
              />
              <Text style={styles.walnutHeroCtaText}>
                {isSignedIn ? 'Scan AI' : 'Sign In'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Demo Mode Banner for Signed-Out Users */}
        {!isSignedIn && (
          <TouchableOpacity
            style={styles.demoBanner}
            onPress={() => router.push('/auth')}
          >
            <Ionicons name="lock-closed" size={16} color="#FFFFFF" />
            <View style={{ flex: 1 }}>
              <Text style={styles.demoBannerTitle}>
                DEMO DATA MODE • 4 Bottom Menus Locked
              </Text>
              <Text style={styles.demoBannerSub}>
                Showing sample orchard data. Sign in to unlock Care Plan, Camera
                AI, Community & Setup and get your location-calibrated guide.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        )}

        {/* 1. UPCOMING CARE (Priority Care Queue on Top) */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {isSignedIn ? 'Upcoming Care' : 'Demo Upcoming Care'}
          </Text>
          <TouchableOpacity
            onPress={() =>
              router.push(isSignedIn ? '/(tabs)/calendar' : '/auth')
            }
          >
            <Text style={styles.sectionLink}>
              {isSignedIn ? 'Full Care Plan →' : 'Unlock Care Plan →'}
            </Text>
          </TouchableOpacity>
        </View>
        {upcomingFrontTasks.length === 0 ? (
          <TouchableOpacity
            style={styles.taskCard}
            onPress={() =>
              router.push(isSignedIn ? '/(tabs)/calendar' : '/auth')
            }
          >
            <Ionicons
              name="checkmark-done-circle"
              size={24}
              color={Colors.walnutGreen[600]}
            />
            <View style={styles.taskBody}>
              <Text style={styles.taskTitle}>
                All Active Season Care Tasks Completed
              </Text>
              <Text style={styles.taskTip}>
                Tap Full Care Plan → to review completed history or reopen any season task.
              </Text>
            </View>
          </TouchableOpacity>
        ) : (
          upcomingFrontTasks.map((task) => {
            const countdown = computeTaskCountdownInfo(task, todayIso);
            const isOverdue = countdown.isOverdue;
            const weatherAdvice = getWeatherAdaptiveTaskAdvice(
              task,
              liveWeather,
              careSetup.soilType
            );
            return (
              <View
                key={task.id}
                style={[styles.taskCard, isOverdue && styles.taskCardOverdue]}
              >
                <TouchableOpacity
                  accessibilityLabel={`Mark ${task.title} completed`}
                  style={styles.taskCheckTouch}
                  onPress={() => toggleCareTask(task.id)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons
                    name="square-outline"
                    size={26}
                    color={isOverdue ? '#DC2626' : Colors.walnutShell[500]}
                  />
                </TouchableOpacity>
                <View style={styles.taskBody}>
                  <View style={styles.taskMetaRow}>
                    <Text
                      style={[
                        styles.taskCategoryBadge,
                        isOverdue && styles.taskOverdueBadge,
                      ]}
                    >
                      {isOverdue
                        ? `⚠️ ${countdown.countdownLabel.toUpperCase()}`
                        : `${task.category.toUpperCase()} • ${countdown.shortCountdown}`}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={styles.taskDue}>{task.dueDateLabel}</Text>
                      <TouchableOpacity
                        accessibilityLabel={`Open visual guide for ${task.title}`}
                        style={styles.taskHelpBtn}
                        onPress={() => setGuideModalTask(task)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Ionicons
                          name="help-circle"
                          size={20}
                          color={Colors.walnutGreen[800]}
                        />
                        <Text style={styles.taskHelpBtnText}>Guide</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => toggleCareTask(task.id)}>
                    <Text
                      style={[
                        styles.taskTitle,
                        isOverdue && { color: '#7F1D1D' },
                      ]}
                    >
                      {task.title}
                    </Text>
                    <Text style={styles.taskTip}>{task.dosageOrTip}</Text>
                  </TouchableOpacity>
                  <Text
                    style={[
                      styles.frontWeatherLine,
                      weatherAdvice.status === 'hold' && { color: '#B91C1C' },
                      weatherAdvice.status === 'go' && { color: '#166534' },
                    ]}
                  >
                    {weatherAdvice.badge}: {weatherAdvice.recommendation}
                  </Text>
                </View>
              </View>
            );
          })
        )}

        {/* 2. Dismissible Daily Orchard Guidance Banner */}
        {publishedCareBanner && !guidanceDismissed && (
          <View style={styles.guidanceBanner}>
            <View style={styles.guidanceBannerHeader}>
              <Ionicons
                name="megaphone-outline"
                size={16}
                color={Colors.walnutGreen[900]}
              />
              <Text style={[styles.guidanceBannerTitle, { flex: 1 }]}>
                Daily Orchard Guidance
              </Text>
              <TouchableOpacity
                accessibilityLabel="Close Daily Orchard Guidance"
                style={styles.guidanceCloseBtn}
                onPress={() => setGuidanceDismissed(true)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={18} color={Colors.walnutGreen[900]} />
              </TouchableOpacity>
            </View>
            <Text style={styles.guidanceBannerBody}>{publishedCareBanner}</Text>
          </View>
        )}

        {/* 3. Daily & Weekly Care Briefing */}
        <View style={styles.popupBar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.popupBarTitle}>
              {isSignedIn
                ? 'Your Orchard Care Briefing'
                : 'Demo Orchard Care Briefing'}
            </Text>
            <Text style={styles.popupBarSub}>
              {isSignedIn
                ? `${careSetup.locationZone} • ${careSetup.soilType.toUpperCase()} soil`
                : 'Sample watering, feeding & winter countdowns'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.popupTriggerBtn}
            onPress={() => setActivePopup('daily')}
          >
            <Ionicons name="sunny" size={14} color="#FFFFFF" />
            <Text style={styles.popupTriggerText}>Daily</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.popupTriggerBtnSecondary}
            onPress={() => setActivePopup('weekly')}
          >
            <Ionicons
              name="calendar"
              size={14}
              color={Colors.walnutGreen[900]}
            />
            <Text style={styles.popupTriggerTextSecondary}>Weekly</Text>
          </TouchableOpacity>
        </View>

        {/* 4. Orchard Field Blocks (Collapsed by default; tap any field chip to expand) */}
        <OrchardFieldsSection />

        {/* 5. WALNUTS ORCHARD SENSORS (Gated in Phase 1 per ADR-003 / ADR-004) */}
        {launchRing.liveWeatherAndSensorsEnabled ? (
          <View style={styles.sensorsCollapseCard}>
            <TouchableOpacity
              style={styles.sensorsCollapseHeader}
              onPress={() => setSensorsExpanded((prev) => !prev)}
            >
              <View style={[styles.sensorHeaderLeft, { flex: 1 }]}>
                <Ionicons name="pulse" size={18} color={Colors.walnutGreen[700]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.sectionTitle}>
                    {isSignedIn
                      ? 'Walnuts Orchard Sensors (Live Telemetry)'
                      : 'Demo Orchard Sensors (Sample)'}
                  </Text>
                  <Text style={styles.sensorsCollapseSub}>
                    {visibleFrontSensors.length} active sensor(s)
                    {liveWeather ? ` • ${liveWeather.conditionSummary}` : ''} • Tap to{' '}
                    {sensorsExpanded ? 'collapse' : 'view telemetry, 14-day warnings & shop'}
                  </Text>
                </View>
              </View>
              <Ionicons
                name={sensorsExpanded ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={Colors.walnutGreen[800]}
              />
            </TouchableOpacity>

            {sensorsExpanded && (
              <View style={{ marginTop: 10 }}>
                <View style={styles.liveWeatherStrip}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.liveWeatherTitle}>
                      {liveWeather
                        ? `${liveWeather.locationLabel} • ${liveWeather.conditionSummary}`
                        : 'Public Location Weather & 14-Day Forecast'}
                    </Text>
                    <Text style={styles.liveWeatherSub}>
                      {liveWeather
                        ? `${liveWeather.providerLabel} • ${liveWeather.fourteenDaySummary}`
                        : 'No-login public API fetches live rain, frost & chill warnings.'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.liveWeatherBtn}
                    onPress={() => void refreshOrchardLiveWeather()}
                  >
                    <Ionicons name="refresh" size={13} color={Colors.walnutGreen[900]} />
                    <Text style={styles.liveWeatherBtnText}>
                      {isFetchingWeather ? '...' : 'Live'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.sensorsActionBar}>
                  {launchRing.hardwareShopEnabled && (
                    <TouchableOpacity
                      style={styles.sensorsActionPill}
                      onPress={() => router.push('/shop')}
                    >
                      <Ionicons name="cart-outline" size={14} color={Colors.walnutGreen[800]} />
                      <Text style={styles.sectionLink}>Shop Sensors →</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={styles.sensorsActionPill}
                    onPress={() =>
                      router.push(
                        (isSignedIn ? '/sensor-settings' : '/auth') as any
                      )
                    }
                  >
                    <Ionicons name="settings-outline" size={14} color={Colors.walnutGreen[800]} />
                    <Text style={styles.sectionLink}>
                      {isSignedIn ? 'Settings →' : 'Sign In →'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <SensorColorLegend />

                <View>
                  {visibleFrontSensors.map((sensor) => (
                    <OrchardSensorCard
                      key={sensor.id}
                      sensor={sensor}
                      onPressCard={() =>
                        router.push(
                          (isSignedIn ? '/sensor-settings' : '/auth') as any
                        )
                      }
                    />
                  ))}
                </View>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.sensorsCollapseCard}>
            <TouchableOpacity
              style={styles.sensorsCollapseHeader}
              onPress={() =>
                router.push((isSignedIn ? '/sensor-settings' : '/auth') as any)
              }
            >
              <View style={[styles.sensorHeaderLeft, { flex: 1 }]}>
                <Ionicons name="settings-outline" size={18} color={Colors.walnutGreen[700]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.sectionTitle}>
                    Orchard Setup, Sync & CSV Export
                  </Text>
                  <Text style={styles.sensorsCollapseSub}>
                    Configure soil profile, SQLite cloud sync & export Harvest Lot CSV (EP-05)
                  </Text>
                </View>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.walnutGreen[800]}
              />
            </TouchableOpacity>
          </View>
        )}

        {/* Legal & Google Play Safety Links (frameless clickable row) */}
        <LegalLinksRow />
      </ScrollView>

      {/* Daily & Weekly Care Guidance Popup Modal */}
      <Modal
        visible={activePopup !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setActivePopup(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            {currentPopupData && (
              <>
                <View style={styles.modalBadgeRow}>
                  <View style={styles.modalBadge}>
                    <Text style={styles.modalBadgeText}>
                      {currentPopupData.badge}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setActivePopup(null)}>
                    <Ionicons
                      name="close-circle"
                      size={24}
                      color={Colors.walnutGreen[800]}
                    />
                  </TouchableOpacity>
                </View>

                <Text style={styles.modalTitle}>{currentPopupData.title}</Text>
                <Text style={styles.modalSub}>{currentPopupData.subtitle}</Text>

                <View style={styles.modalCountdownHighlight}>
                  <Ionicons
                    name="timer"
                    size={18}
                    color={Colors.walnutGreen[800]}
                  />
                  <Text style={styles.modalCountdownText}>
                    {currentPopupData.cycleHighlight}
                  </Text>
                </View>

                {currentPopupData.actionItems.map((item, idx) => (
                  <View key={idx} style={styles.modalBulletRow}>
                    <Text style={styles.modalBulletText}>{item}</Text>
                  </View>
                ))}

                <View style={styles.modalSensorBox}>
                  <Ionicons
                    name="hardware-chip"
                    size={16}
                    color={Colors.walnutShell[700]}
                  />
                  <Text style={styles.modalSensorText}>
                    {currentPopupData.sensorTip}
                  </Text>
                </View>

                <View style={styles.modalFooterBtns}>
                  <TouchableOpacity
                    style={styles.modalSwitchBtn}
                    onPress={() =>
                      setActivePopup(activePopup === 'daily' ? 'weekly' : 'daily')
                    }
                  >
                    <Text style={styles.modalSwitchBtnText}>
                      Switch to {activePopup === 'daily' ? 'Weekly' : 'Daily'}{' '}
                      Popup
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.modalCloseBtn}
                    onPress={() => setActivePopup(null)}
                  >
                    <Text style={styles.modalCloseBtnText}>Got It</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Unified Mobile Notification Bell Center Modal */}
      <OrchardNotificationCenterModal
        visible={alertsModalVisible}
        alerts={allMobileAlerts}
        archivedIds={archivedNotificationIds}
        onClose={() => setAlertsModalVisible(false)}
        onArchiveAlert={archiveMobileNotification}
        onArchiveAllActive={archiveAllMobileNotifications}
        onRestoreAlert={restoreArchivedMobileNotification}
        onMarkTaskComplete={(taskId) => toggleCareTask(taskId)}
        onOpenCareGuide={(task) => setGuideModalTask(task)}
        onNavigateRoute={(route) => router.push(route as any)}
      />

      <CareVisualGuideModal
        visible={guideModalTask !== null}
        task={guideModalTask}
        onClose={() => setGuideModalTask(null)}
      />

      {isSignedIn && (
        <OverdueCareAlertModal
          overdueTasks={overdueTasks}
          dismissed={overdueAlertDismissed}
          onDismiss={dismissOverdueAlert}
          onMarkComplete={(taskId) => toggleCareTask(taskId)}
          onOpenGuide={(task) => setGuideModalTask(task)}
        />
      )}
    </SafeAreaView>
  );
}

const createStyles = (Colors: AppColorPalette, isDark: boolean) =>
  StyleSheet.create({
  demoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: isDark ? '#3B2412' : Colors.walnutShell[700],
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    borderWidth: isDark ? 1 : 0,
    borderColor: Colors.walnutShell[200],
  },
  demoBannerTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  demoBannerSub: {
    fontSize: 11,
    color: '#F5EBE0',
    marginTop: 2,
    lineHeight: 15,
  },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.walnutGreen[50],
  },
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 8,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.walnutGreen[200],
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 5,
    marginBottom: 6,
  },
  badgePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.walnutGreen[800],
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  subtitle: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  syncChip: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.walnutGreen[200],
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    gap: 5,
  },
  syncChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[800],
  },
  popupBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    marginBottom: 16,
    gap: 8,
  },
  popupBarTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  popupBarSub: {
    fontSize: 11,
    color: Colors.text.secondary,
  },
  popupTriggerBtn: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.walnutGreen[600],
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 5,
  },
  popupTriggerText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  popupTriggerBtnSecondary: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.walnutGreen[200],
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 5,
  },
  popupTriggerTextSecondary: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  sensorHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sensorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 18,
  },
  sensorCard: {
    width: '48%',
    backgroundColor: Colors.surface.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
  },
  sensorCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  sensorIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.walnutGreen[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  sensorStatusPill: {
    backgroundColor: Colors.walnutGreen[200],
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  sensorStatusText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.walnutGreen[800],
  },
  sensorValue: {
    fontSize: 19,
    fontWeight: '900',
    color: Colors.walnutGreen[900],
  },
  sensorLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.walnutGreen[800],
    marginTop: 1,
  },
  sensorSub: {
    fontSize: 10,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  countdownCard: {
    width: 225,
    backgroundColor: Colors.surface.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
  },
  countdownTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  countdownCategory: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[700],
  },
  countdownBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.walnutShell[100],
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  countdownBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.walnutShell[700],
  },
  countdownCycleName: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    marginBottom: 8,
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: Colors.walnutGreen[100],
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.walnutGreen[500],
  },
  countdownNextText: {
    fontSize: 11,
    color: Colors.text.secondary,
  },
  heroCard: {
    backgroundColor: Colors.walnutGreen[200],
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    marginBottom: 20,
  },
  heroTopRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  heroEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[700],
    letterSpacing: 0.6,
  },
  heroStageTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    marginVertical: 4,
  },
  heroDesc: {
    fontSize: 12,
    color: Colors.walnutGreen[800],
    lineHeight: 17,
  },
  yieldSummaryBox: {
    backgroundColor: Colors.surface.card,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 100,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
  },
  yieldValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.walnutGreen[700],
  },
  yieldLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.text.secondary,
  },
  yieldDivider: {
    height: 1,
    backgroundColor: Colors.walnutGreen[200],
    width: '80%',
    marginVertical: 6,
  },
  yieldKg: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.walnutShell[500],
  },
  heroActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.walnutGreen[600],
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  primaryActionText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  secondaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface.card,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[400],
    gap: 6,
  },
  secondaryActionText: {
    color: Colors.walnutGreen[900],
    fontWeight: '700',
    fontSize: 13,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  sectionLink: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.walnutGreen[700],
  },
  stageRow: {
    gap: 10,
    paddingBottom: 14,
  },
  stageCard: {
    width: 210,
    backgroundColor: Colors.surface.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.surface.border,
  },
  stageCardActive: {
    backgroundColor: Colors.walnutGreen[100],
    borderColor: Colors.walnutGreen[500],
    borderWidth: 1.5,
  },
  stageMonths: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutShell[500],
  },
  stageName: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    marginVertical: 4,
  },
  stageSummary: {
    fontSize: 12,
    color: Colors.text.secondary,
    lineHeight: 16,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.surface.card,
    borderRadius: 14,
    padding: 13,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.surface.border,
    gap: 10,
  },
  taskBody: {
    flex: 1,
  },
  taskMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  taskCategoryBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.walnutGreen[700],
    backgroundColor: Colors.walnutGreen[100],
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  taskDue: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.walnutShell[500],
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.walnutGreen[900],
  },
  taskTitleDone: {
    textDecorationLine: 'line-through',
    color: Colors.text.muted,
  },
  taskTip: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 4,
  },
  treeCard: {
    backgroundColor: Colors.surface.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.surface.border,
  },
  treeCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  treeName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  treeMeta: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  healthBadge: {
    backgroundColor: Colors.walnutGreen[200],
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  healthBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[800],
  },
  treeMetricsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  metricPill: {
    flex: 1,
    backgroundColor: Colors.walnutGreen[50],
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
  },
  metricLabel: {
    fontSize: 10,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  metricValue: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 15, 0.65)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    backgroundColor: Colors.walnutGreen[50],
    borderRadius: 20,
    padding: 18,
    borderWidth: 2,
    borderColor: Colors.walnutGreen[400],
  },
  modalBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalBadge: {
    backgroundColor: Colors.walnutGreen[200],
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  modalBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.walnutGreen[900],
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  modalSub: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 2,
    marginBottom: 12,
  },
  modalCountdownHighlight: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.walnutGreen[200],
    padding: 10,
    borderRadius: 12,
    gap: 8,
    marginBottom: 12,
  },
  modalCountdownText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  modalBulletRow: {
    backgroundColor: Colors.surface.card,
    padding: 10,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.surface.border,
  },
  modalBulletText: {
    fontSize: 12,
    color: Colors.walnutGreen[900],
    lineHeight: 18,
  },
  modalSensorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.walnutShell[50],
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.walnutShell[200],
    gap: 8,
    marginTop: 4,
    marginBottom: 14,
  },
  modalSensorText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: Colors.walnutShell[700],
  },
  modalFooterBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  modalSwitchBtn: {
    minHeight: 44,
    flex: 1,
    backgroundColor: Colors.walnutGreen[200],
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSwitchBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  modalCloseBtn: {
    minHeight: 44,
    flex: 1,
    backgroundColor: Colors.walnutGreen[600],
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertModalCloseBtn: {
    width: '100%',
    minHeight: 44,
    backgroundColor: Colors.walnutGreen[600],
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  modalCloseBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  guidanceBanner: {
    backgroundColor: Colors.walnutGreen[100],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  guidanceBannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  guidanceBannerTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  guidanceBannerBody: {
    fontSize: 12,
    lineHeight: 17,
    color: Colors.walnutGreen[900],
  },
  alertFeedCard: {
    backgroundColor: Colors.walnutShell[50],
    borderWidth: 1,
    borderColor: Colors.walnutShell[200],
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    gap: 6,
  },
  alertFeedHeader: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutShell[700],
  },
  alertFeedItem: {
    borderTopWidth: 1,
    borderTopColor: Colors.walnutShell[200],
    paddingTop: 6,
  },
  alertFeedTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.walnutGreen[900],
  },
  alertFeedBody: {
    fontSize: 11,
    color: Colors.walnutShell[700],
    marginTop: 2,
  },
  bellBtn: {
    position: 'relative',
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: Colors.walnutGreen[100],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBtnOverdue: {
    backgroundColor: isDark ? '#3A1515' : '#FEF2F2',
    borderColor: '#DC2626',
    borderWidth: 1.5,
  },
  bellBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#DC2626',
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  guidanceCloseBtn: {
    minWidth: 42,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    borderRadius: 10,
  },
  sensorsCollapseCard: {
    backgroundColor: Colors.surface.card,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    borderRadius: 16,
    padding: 12,
    marginTop: 8,
    marginBottom: 12,
  },
  sensorsCollapseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sensorsCollapseSub: {
    fontSize: 11,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  sensorsActionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.walnutGreen[100],
  },
  sensorsActionPill: {
    minHeight: 42,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.walnutGreen[50],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    borderRadius: 10,
    paddingVertical: 9,
  },
  emptyAlertsText: {
    fontSize: 13,
    color: Colors.text.secondary,
    lineHeight: 19,
    paddingVertical: 8,
  },
  alertCategoryTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.walnutGreen[700],
    marginBottom: 2,
  },
  liveWeatherStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.walnutGreen[50],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    borderRadius: 10,
    padding: 9,
    marginBottom: 8,
  },
  liveWeatherTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  liveWeatherSub: {
    fontSize: 10,
    color: Colors.text.secondary,
    marginTop: 2,
    lineHeight: 14,
  },
  liveWeatherBtn: {
    minHeight: 42,
    minWidth: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.walnutGreen[200],
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  liveWeatherBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  taskCheckTouch: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskHelpBtn: {
    minWidth: 44,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.walnutGreen[100],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
  },
  taskHelpBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  frontWeatherLine: {
    fontSize: 10,
    fontWeight: '700',
    color: '#92400E',
    marginTop: 5,
    lineHeight: 14,
  },
  taskCardOverdue: {
    backgroundColor: isDark ? '#321414' : '#FEF2F2',
    borderColor: '#DC2626',
    borderWidth: 2,
  },
  taskOverdueBadge: {
    backgroundColor: '#DC2626',
    color: '#FFFFFF',
    fontWeight: '900',
  },
  walnutHeroCard: {
    width: '100%',
    height: 155,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: Colors.walnutGreen[300],
    backgroundColor: Colors.walnutGreen[100],
    marginBottom: 12,
  },
  walnutHeroImage: {
    width: '100%',
    height: '100%',
  },
  walnutHeroCaptionStrip: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(17, 24, 15, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(207, 227, 196, 0.3)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  walnutHeroStats: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#F4F8F1',
  },
  walnutHeroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.walnutGreen[600],
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  walnutHeroCtaText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
