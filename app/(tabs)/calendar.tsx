import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import { AppColorPalette } from '../../src/theme/colors';
import { useAppTheme } from '../../src/providers/ThemeProvider';
import {
  buildDynamicOrchardHistoryForPlantedYear,
  CareCategory,
  CareTask,
  computeLiveCategoryCycleBanners,
  computeTaskCountdownInfo,
  getAgeAdaptedTaskGuidance,
  getOrchardTodayIso,
  getWeatherAdaptiveTaskAdvice,
} from '../../src/data/walnutLifecycle';
import { useWalnutCloud } from '../../src/providers/ConvexClerkProvider';
import { LockedTabNotice } from '../../src/components/LockedTabNotice';
import { CareVisualGuideModal } from '../../src/components/CareVisualGuideModal';
import { OverdueCareAlertModal } from '../../src/components/OverdueCareAlertModal';
import {
  buildMobileNotificationAlerts,
  OrchardNotificationCenterModal,
} from '../../src/components/OrchardNotificationCenterModal';

const FILTERS: { key: 'all' | CareCategory; label: string; icon: string }[] = [
  { key: 'all', label: 'All Steps', icon: 'calendar-outline' },
  { key: 'winter', label: 'Winter Care', icon: 'snow-outline' },
  { key: 'pruning', label: 'Pruning', icon: 'cut-outline' },
  { key: 'feeding', label: 'Feeding', icon: 'flask-outline' },
  { key: 'watering', label: 'Watering', icon: 'water-outline' },
  { key: 'harvest', label: 'Harvest', icon: 'basket-outline' },
];

export default function CareCalendarScreen() {
  const router = useRouter();
  const { colors: Colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, isDark), [Colors, isDark]);
  const {
    isSignedIn,
    userProfile,
    fields,
    careTasks,
    toggleCareTask,
    toggleCareTaskPushAlert,
    overdueAlertDismissed,
    dismissOverdueAlert,
    archivedNotificationIds,
    archiveMobileNotification,
    archiveAllMobileNotifications,
    restoreArchivedMobileNotification,
    publishedCareBanner,
    careFeed,
    sensors,
    marketplaceThreads,
    roleGroupMessages,
    liveWeather,
    careSetup,
  } = useWalnutCloud();

  const [selectedFilter, setSelectedFilter] = useState<'all' | CareCategory>('all');
  const [selectedFieldId, setSelectedFieldId] = useState<string>(
    fields[0]?.id ?? 'field-north-01'
  );
  const [masterPushEnabled, setMasterPushEnabled] = useState(true);
  const [dailyWeeklyPopupsEnabled, setDailyWeeklyPopupsEnabled] = useState(true);
  const [guideModalVisible, setGuideModalVisible] = useState(false);
  const [alertsModalVisible, setAlertsModalVisible] = useState(false);
  const [selectedGuideTask, setSelectedGuideTask] = useState<CareTask | null>(null);
  const [expandedHistoryYears, setExpandedHistoryYears] = useState<
    Record<number, boolean>
  >({});

  const activeField =
    fields.find((f) => f.id === selectedFieldId) ?? fields[0] ?? null;
  const currentYear = 2026;
  const selectedTreeAge = activeField
    ? Math.max(1, currentYear - activeField.plantedYear)
    : 7;
  const todayIso = getOrchardTodayIso();

  // Synchronized dynamic header banners derived directly from nearest incomplete task in each category
  const liveCycleBanners = useMemo(
    () => computeLiveCategoryCycleBanners(careTasks, todayIso),
    [careTasks, todayIso]
  );

  // Active 12-Month Repeating Care Plan sorted strictly: nearest/overdue date on top, completed at bottom
  const sortedActiveTasks = useMemo(() => {
    const filtered =
      selectedFilter === 'all'
        ? careTasks
        : careTasks.filter((t) => t.category === selectedFilter);

    return [...filtered].sort((a, b) => {
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }
      return a.sortOrderDate.localeCompare(b.sortOrderDate);
    });
  }, [careTasks, selectedFilter]);

  const overdueTasks = useMemo(
    () =>
      careTasks
        .filter((t) => computeTaskCountdownInfo(t, todayIso).isOverdue)
        .sort((a, b) => a.sortOrderDate.localeCompare(b.sortOrderDate)),
    [careTasks, todayIso]
  );

  // Dynamic past growing history computed from the selected field block's actual planting year to present
  const dynamicHistoryGroups = useMemo(
    () =>
      buildDynamicOrchardHistoryForPlantedYear(
        activeField?.plantedYear ?? 2019,
        currentYear
      ),
    [activeField?.plantedYear, currentYear]
  );

  const allMobileAlerts = useMemo(
    () =>
      buildMobileNotificationAlerts({
        careTasks,
        sensors,
        liveWeather,
        publishedCareBanner,
        careFeed,
        marketplaceThreads,
        roleGroupMessages,
        todayIso,
      }),
    [
      careTasks,
      sensors,
      liveWeather,
      publishedCareBanner,
      careFeed,
      marketplaceThreads,
      roleGroupMessages,
      todayIso,
    ]
  );
  const activeMobileAlerts = useMemo(
    () => allMobileAlerts.filter((a) => !archivedNotificationIds.includes(a.id)),
    [allMobileAlerts, archivedNotificationIds]
  );
  const hasUrgentOverdueAlert = activeMobileAlerts.some(
    (a) => a.category === 'overdue'
  );

  if (!isSignedIn) {
    return (
      <LockedTabNotice
        title="Sign In Required for Care Calendar"
        description="Sign in to view and manage your orchard care schedule, watering intervals, and treatment reminders."
      />
    );
  }

  if (
    userProfile.accountType === 'wholesaler' &&
    !userProfile.enableOrchardTools
  ) {
    return <Redirect href="/(tabs)/marketplace" />;
  }

  const toggleHistoryYear = (seasonYear: number) => {
    setExpandedHistoryYears((prev) => ({
      ...prev,
      [seasonYear]: !prev[seasonYear],
    }));
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Chandler Annual Care Plan &amp; History</Text>
            <Text style={styles.subtitle}>
              Nearest due date always on top • Completed items drop to the bottom • Adapts to tree age &amp; live weather
            </Text>
          </View>
          <TouchableOpacity
            accessibilityLabel="Open Orchard Notifications"
            style={[
              styles.headerBellBtn,
              hasUrgentOverdueAlert && styles.headerBellBtnOverdue,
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
              size={22}
              color={
                hasUrgentOverdueAlert
                  ? isDark
                    ? '#F87171'
                    : '#DC2626'
                  : Colors.walnutGreen[800]
              }
            />
            {activeMobileAlerts.length > 0 && (
              <View style={styles.headerBellBadge}>
                <Text style={styles.headerBellBadgeText}>
                  {activeMobileAlerts.length > 9
                    ? '9+'
                    : activeMobileAlerts.length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Orchard Field / Tree Age Selector (Dynamic History & Early-Year Highlight Switcher) */}
        {fields.length > 0 && (
          <View style={styles.fieldContextCard}>
            <Text style={styles.fieldContextTitle}>
              Active Orchard Block (Adapts Tree Age Tips &amp; Growing History)
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingTop: 6 }}
            >
              {fields.map((field) => {
                const age = Math.max(1, currentYear - field.plantedYear);
                const selected = activeField?.id === field.id;
                return (
                  <TouchableOpacity
                    key={field.id}
                    style={[
                      styles.fieldSelectPill,
                      selected && styles.fieldSelectPillActive,
                    ]}
                    onPress={() => setSelectedFieldId(field.id)}
                  >
                    <Text
                      style={[
                        styles.fieldSelectName,
                        selected && styles.fieldSelectTextActive,
                      ]}
                    >
                      {field.name}
                    </Text>
                    <Text
                      style={[
                        styles.fieldSelectMeta,
                        selected && styles.fieldSelectTextActive,
                      ]}
                    >
                      Planted {field.plantedYear} • Age {age} yr
                      {age === 1 ? '' : 's'} ({dynamicHistoryGroups.length} past
                      yr{dynamicHistoryGroups.length === 1 ? '' : 's'} log)
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Visual Illustrated Chandler Grower Handbook Trigger */}
        <TouchableOpacity
          style={styles.handbookBannerBtn}
          onPress={() => {
            setSelectedGuideTask(null);
            setGuideModalVisible(true);
          }}
        >
          <Ionicons name="book-outline" size={18} color="#FFFFFF" />
          <View style={{ flex: 1 }}>
            <Text style={styles.handbookBannerTitle}>
              Open Chandler Visual Care Guide
            </Text>
            <Text style={styles.handbookBannerSub}>
              Illustrated diagrams + exact watering hours, N-K-Zn-B dosages &amp; pruning steps
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Dynamic Cycle Countdowns Header Grid (Always aligned with nearest incomplete task in Care Plan) */}
        <View style={styles.cycleGrid}>
          {liveCycleBanners.map((c) => (
            <TouchableOpacity
              key={c.id}
              style={[
                styles.cycleMiniCard,
                c.isOverdue && styles.cycleMiniCardOverdue,
              ]}
              onPress={() => setSelectedFilter(c.category)}
            >
              <View style={styles.cycleMiniHeader}>
                <Text
                  style={[
                    styles.cycleMiniTitle,
                    c.isOverdue && { color: isDark ? '#FECACA' : '#991B1B' },
                  ]}
                >
                  {c.title}
                </Text>
                {c.isOverdue && (
                  <Ionicons
                    name="warning"
                    size={13}
                    color={isDark ? '#F87171' : '#DC2626'}
                  />
                )}
              </View>
              <Text
                style={[
                  styles.cycleMiniCountdown,
                  c.isOverdue && { color: isDark ? '#FCA5A5' : '#DC2626' },
                ]}
              >
                {c.countdownText}
              </Text>
              <Text style={styles.cycleMiniSub} numberOfLines={1}>
                {c.cycleName}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Push Notifications & Daily/Weekly Guidance Toggle Card */}
        <View style={styles.pushBanner}>
          <View style={styles.pushRow}>
            <View style={styles.pushBannerLeft}>
              <TouchableOpacity
                accessibilityLabel="Open Mobile Notification Alerts"
                style={styles.bellCircle}
                onPress={() => setAlertsModalVisible(true)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons
                  name="notifications"
                  size={20}
                  color={
                    hasUrgentOverdueAlert
                      ? isDark
                        ? '#F87171'
                        : '#DC2626'
                      : Colors.walnutGreen[800]
                  }
                />
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <Text style={styles.pushTitle}>
                  Overdue Care &amp; Repeating Alerts
                </Text>
                <Text style={styles.pushDesc}>
                  Mobile alerts for overdue steps, frost watch, May–Sept water &amp; May–Aug feed
                </Text>
              </View>
            </View>
            <Switch
              value={masterPushEnabled}
              onValueChange={setMasterPushEnabled}
              trackColor={{
                false: isDark ? Colors.surface.border : '#CBD5C0',
                true: Colors.walnutGreen[500],
              }}
            />
          </View>

          <View style={styles.bannerDivider} />

          <View style={styles.pushRow}>
            <View style={styles.pushBannerLeft}>
              <View style={styles.bellCircle}>
                <Ionicons
                  name="timer"
                  size={20}
                  color={Colors.walnutShell[700]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.pushTitle}>
                  Daily &amp; Weekly Guidance Popups
                </Text>
                <Text style={styles.pushDesc}>
                  Morning daily briefing &amp; weekly care summary
                </Text>
              </View>
            </View>
            <Switch
              value={dailyWeeklyPopupsEnabled}
              onValueChange={setDailyWeeklyPopupsEnabled}
              trackColor={{
                false: isDark ? Colors.surface.border : '#CBD5C0',
                true: Colors.walnutGreen[500],
              }}
            />
          </View>
        </View>

        {/* Category Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTERS.map((f) => {
            const active = selectedFilter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setSelectedFilter(f.key)}
              >
                <Ionicons
                  name={f.icon as any}
                  size={15}
                  color={active ? Colors.walnutGreen[900] : Colors.text.secondary}
                />
                <Text
                  style={[
                    styles.filterPillText,
                    active && styles.filterPillTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Section 1: Active 12-Month Repeating Chandler Care Plan (Nearest Date First, Completed at Bottom) */}
        <View style={styles.activeSectionHeader}>
          <Text style={styles.activeSectionTitle}>
            Active 12-Month Repeating Care Cycle
          </Text>
          <Text style={styles.activeSectionSub}>
            Nearest due date on top • Age {selectedTreeAge} yr tips active
          </Text>
        </View>

        {sortedActiveTasks.map((task) => {
          const countdown = computeTaskCountdownInfo(task, todayIso);
          const isOverdue = countdown.isOverdue;
          const weatherAdvice = !task.completed
            ? getWeatherAdaptiveTaskAdvice(task, liveWeather, careSetup.soilType)
            : null;
          const ageGuide = !task.completed
            ? getAgeAdaptedTaskGuidance(task, selectedTreeAge)
            : null;

          return (
            <View
              key={task.id}
              style={[
                styles.card,
                isOverdue && styles.cardOverdue,
                task.completed && styles.cardCompleted,
              ]}
            >
              <View style={styles.cardTopRow}>
                <View style={styles.topTagsWrap}>
                  <View
                    style={[
                      styles.seasonTag,
                      isOverdue && styles.seasonTagOverdue,
                      task.completed && styles.seasonTagCompleted,
                    ]}
                  >
                    <Text
                      style={[
                        styles.seasonTagText,
                        isOverdue && { color: '#FFFFFF' },
                        task.completed && styles.textStrikeMuted,
                      ]}
                    >
                      {isOverdue
                        ? `⚠️ ${countdown.countdownLabel.toUpperCase()}`
                        : `${task.category.toUpperCase()} • ${task.dueDateLabel}`}
                    </Text>
                  </View>

                  {task.lifecyclePhaseLabel && !task.completed && (
                    <View
                      style={[
                        styles.repeatBadge,
                        isOverdue && {
                          backgroundColor: isDark ? '#5B1F23' : '#FEE2E2',
                        },
                      ]}
                    >
                      <Ionicons
                        name="repeat"
                        size={11}
                        color={
                          isOverdue
                            ? isDark
                              ? '#FCA5A5'
                              : '#B91C1C'
                            : Colors.walnutGreen[800]
                        }
                      />
                      <Text
                        style={[
                          styles.repeatBadgeText,
                          isOverdue && {
                            color: isDark ? '#FCA5A5' : '#B91C1C',
                          },
                        ]}
                      >
                        {task.lifecyclePhaseLabel}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <TouchableOpacity
                    accessibilityLabel={`Visual Guide for ${task.title}`}
                    style={styles.taskHelpPill}
                    onPress={() => {
                      setSelectedGuideTask(task);
                      setGuideModalVisible(true);
                    }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons
                      name="help-circle"
                      size={18}
                      color={Colors.walnutGreen[800]}
                    />
                    <Text style={styles.taskHelpPillText}>Guide</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.notifyChip,
                      isOverdue && {
                        backgroundColor: isDark ? '#5B1F23' : '#FEE2E2',
                      },
                    ]}
                    onPress={() => toggleCareTaskPushAlert(task.id)}
                    hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  >
                    <Ionicons
                      name={
                        task.pushNotificationEnabled && masterPushEnabled
                          ? 'notifications'
                          : 'notifications-off-outline'
                      }
                      size={15}
                      color={
                        task.completed
                          ? Colors.text.muted
                          : isOverdue
                            ? isDark
                              ? '#F87171'
                              : '#DC2626'
                            : task.pushNotificationEnabled && masterPushEnabled
                              ? Colors.walnutGreen[700]
                              : Colors.text.muted
                      }
                    />
                    <Text
                      style={[
                        styles.notifyChipText,
                        isOverdue && { color: isDark ? '#FCA5A5' : '#B91C1C' },
                        task.completed && styles.textStrikeMuted,
                      ]}
                    >
                      {countdown.shortCountdown}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={styles.titleCheckRow}
                onPress={() => toggleCareTask(task.id)}
              >
                <Ionicons
                  name={task.completed ? 'checkbox' : 'square-outline'}
                  size={24}
                  color={
                    task.completed
                      ? Colors.text.muted
                      : isOverdue
                        ? isDark
                          ? '#F87171'
                          : '#DC2626'
                        : Colors.walnutShell[500]
                  }
                />
                <Text
                  style={[
                    styles.cardTitle,
                    isOverdue && { color: isDark ? '#FECACA' : '#7F1D1D' },
                    task.completed && styles.cardTitleDone,
                  ]}
                >
                  {task.title}
                </Text>
              </TouchableOpacity>

              <Text
                style={[
                  styles.cardDescription,
                  isOverdue && { color: isDark ? '#FCA5A5' : '#991B1B' },
                  task.completed && styles.textStrikeMuted,
                ]}
              >
                {task.description}
              </Text>

              {/* Early-Year / Tree-Age Care Difference Highlight */}
              {ageGuide && ageGuide.isDifferentInEarlyYears && (
                <View style={styles.ageDiffBox}>
                  <View style={styles.ageDiffHeader}>
                    <Ionicons
                      name="leaf"
                      size={14}
                      color={isDark ? '#FBBF24' : '#92400E'}
                    />
                    <Text style={styles.ageDiffBadge}>
                      {ageGuide.ageStageBadge}
                    </Text>
                  </View>
                  <Text style={styles.ageDiffText}>
                    {ageGuide.ageSpecificInstruction}
                  </Text>
                  <Text style={styles.ageDiffDose}>
                    Age {selectedTreeAge} Rate: {ageGuide.recommendedDosageForAge}
                  </Text>
                </View>
              )}

              {/* Repeating Schedule Window (e.g. Water May->Sept or Feed May->Aug) */}
              {task.repeatCycleDetail && !task.completed && (
                <View style={styles.repeatDetailBox}>
                  <Ionicons
                    name="sync-circle"
                    size={15}
                    color={Colors.walnutGreen[800]}
                    style={{ marginTop: 1 }}
                  />
                  <Text style={styles.repeatDetailText}>
                    {task.repeatCycleDetail}
                  </Text>
                </View>
              )}

              <View
                style={[
                  styles.tipBox,
                  task.completed && styles.tipBoxCompleted,
                ]}
              >
                <Ionicons
                  name="bulb-outline"
                  size={16}
                  color={
                    task.completed ? Colors.text.muted : Colors.walnutShell[500]
                  }
                />
                <Text
                  style={[
                    styles.tipText,
                    task.completed && styles.textStrikeMuted,
                  ]}
                >
                  {task.dosageOrTip}
                </Text>
              </View>

              {weatherAdvice && (
                <View
                  style={[
                    styles.weatherAdviceStrip,
                    weatherAdvice.status === 'hold' && styles.weatherAdviceHold,
                    weatherAdvice.status === 'go' && styles.weatherAdviceGo,
                  ]}
                >
                  <Text style={styles.weatherAdviceBadge}>
                    {weatherAdvice.badge}
                  </Text>
                  <Text style={styles.weatherAdviceText}>
                    {weatherAdvice.recommendation}
                  </Text>
                </View>
              )}
            </View>
          );
        })}

        {/* Section 2: Dynamic Grower History (Calculated from Selected Field's Planting Year to Present) */}
        <View style={styles.historySectionHeader}>
          <Text style={styles.activeSectionTitle}>
            Your Orchard Growing History (Planted {activeField?.plantedYear ?? 2019} → {currentYear - 1})
          </Text>
          <Text style={styles.activeSectionSub}>
            Automatically adapts to {activeField?.name ?? 'selected block'} ({dynamicHistoryGroups.length} past year
            {dynamicHistoryGroups.length === 1 ? '' : 's'})
          </Text>
        </View>

        {dynamicHistoryGroups.map((group) => {
          const isExpanded = Boolean(expandedHistoryYears[group.seasonYear]);
          return (
            <View key={group.seasonYear} style={styles.seasonSection}>
              <TouchableOpacity
                style={styles.seasonHeaderCardDone}
                onPress={() => toggleHistoryYear(group.seasonYear)}
              >
                <View style={{ flex: 1 }}>
                  <View style={styles.seasonHeaderTitleRow}>
                    <Text style={styles.seasonHeaderTitleDone}>
                      {group.stageTitle}
                    </Text>
                    <View style={styles.seasonStatusDone}>
                      <Text style={styles.seasonStatusText}>ARCHIVED</Text>
                    </View>
                  </View>
                  <Text style={styles.seasonHeaderSub}>
                    {group.tasks.length} recorded log(s) • Tap to{' '}
                    {isExpanded ? 'collapse' : 'expand season record'}
                  </Text>
                </View>
                <Ionicons
                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color={Colors.text.muted}
                />
              </TouchableOpacity>

              {isExpanded &&
                group.tasks.map((ht) => (
                  <View
                    key={ht.id}
                    style={[styles.card, styles.cardCompleted]}
                  >
                    <View style={styles.cardTopRow}>
                      <View
                        style={[styles.seasonTag, styles.seasonTagCompleted]}
                      >
                        <Text
                          style={[
                            styles.seasonTagText,
                            styles.textStrikeMuted,
                          ]}
                        >
                          {ht.category.toUpperCase()} • {ht.dueDateLabel}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.taskHelpPill}
                        onPress={() => {
                          setSelectedGuideTask(ht);
                          setGuideModalVisible(true);
                        }}
                      >
                        <Ionicons
                          name="help-circle"
                          size={15}
                          color={Colors.walnutGreen[800]}
                        />
                        <Text style={styles.taskHelpPillText}>Guide</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={[styles.cardTitle, styles.cardTitleDone]}>
                      {ht.title}
                    </Text>
                    <Text
                      style={[styles.cardDescription, styles.textStrikeMuted]}
                    >
                      {ht.description}
                    </Text>
                    <View style={[styles.tipBox, styles.tipBoxCompleted]}>
                      <Text style={[styles.tipText, styles.textStrikeMuted]}>
                        {ht.dosageOrTip}
                      </Text>
                    </View>
                  </View>
                ))}
            </View>
          );
        })}
      </ScrollView>

      <CareVisualGuideModal
        visible={guideModalVisible}
        task={selectedGuideTask}
        onClose={() => setGuideModalVisible(false)}
      />

      <OverdueCareAlertModal
        overdueTasks={overdueTasks}
        dismissed={overdueAlertDismissed}
        onDismiss={dismissOverdueAlert}
        onMarkComplete={(taskId) => toggleCareTask(taskId)}
        onOpenGuide={(task) => {
          setSelectedGuideTask(task);
          setGuideModalVisible(true);
        }}
      />

      <OrchardNotificationCenterModal
        visible={alertsModalVisible}
        alerts={allMobileAlerts}
        archivedIds={archivedNotificationIds}
        onClose={() => setAlertsModalVisible(false)}
        onArchiveAlert={archiveMobileNotification}
        onArchiveAllActive={archiveAllMobileNotifications}
        onRestoreAlert={restoreArchivedMobileNotification}
        onMarkTaskComplete={(taskId) => toggleCareTask(taskId)}
        onOpenCareGuide={(task) => {
          setSelectedGuideTask(task);
          setGuideModalVisible(true);
        }}
        onNavigateRoute={(route) => router.push(route as any)}
      />
    </SafeAreaView>
  );
}

const createStyles = (Colors: AppColorPalette, isDark: boolean) =>
  StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.walnutGreen[50],
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 4,
  },
  headerBellBtn: {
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
  headerBellBtnOverdue: {
    backgroundColor: isDark ? '#3B1518' : '#FEF2F2',
    borderColor: isDark ? '#F87171' : '#DC2626',
    borderWidth: 1.5,
  },
  headerBellBadge: {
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
  headerBellBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  subtitle: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 3,
    marginBottom: 10,
    lineHeight: 17,
  },
  fieldContextCard: {
    backgroundColor: Colors.surface.card,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    borderRadius: 14,
    padding: 11,
    marginBottom: 12,
  },
  fieldContextTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  fieldSelectPill: {
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: Colors.walnutGreen[50],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  fieldSelectPillActive: {
    backgroundColor: Colors.walnutGreen[700],
    borderColor: Colors.walnutGreen[800],
  },
  fieldSelectName: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  fieldSelectMeta: {
    fontSize: 10,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  fieldSelectTextActive: {
    color: '#FFFFFF',
  },
  handbookBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.walnutGreen[700],
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  handbookBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  handbookBannerSub: {
    fontSize: 11,
    color: '#E5F2DD',
    marginTop: 2,
  },
  cycleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  cycleMiniCard: {
    width: '48.5%',
    backgroundColor: Colors.surface.card,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
  },
  cycleMiniCardOverdue: {
    backgroundColor: isDark ? '#3B1518' : '#FEF2F2',
    borderColor: isDark ? '#F87171' : '#DC2626',
    borderWidth: 1.5,
  },
  cycleMiniHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cycleMiniTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.walnutGreen[700],
  },
  cycleMiniCountdown: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.walnutShell[700],
    marginVertical: 2,
  },
  cycleMiniSub: {
    fontSize: 10,
    color: Colors.text.secondary,
  },
  pushBanner: {
    backgroundColor: Colors.walnutGreen[200],
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    marginBottom: 12,
  },
  pushRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bannerDivider: {
    height: 1,
    backgroundColor: Colors.walnutGreen[300],
    marginVertical: 10,
  },
  pushBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
    paddingRight: 8,
  },
  bellCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.surface.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pushTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  pushDesc: {
    fontSize: 11,
    color: Colors.walnutGreen[800],
    marginTop: 1,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 12,
  },
  filterPill: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface.card,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.surface.border,
    gap: 6,
  },
  filterPillActive: {
    backgroundColor: Colors.walnutGreen[200],
    borderColor: Colors.walnutGreen[500],
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text.secondary,
  },
  filterPillTextActive: {
    color: Colors.walnutGreen[900],
    fontWeight: '800',
  },
  activeSectionHeader: {
    marginBottom: 10,
  },
  historySectionHeader: {
    marginTop: 14,
    marginBottom: 10,
  },
  activeSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  activeSectionSub: {
    fontSize: 11,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  seasonSection: {
    marginBottom: 10,
  },
  seasonHeaderCardDone: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: isDark ? Colors.surface.cardTinted : '#EFF2EC',
    borderWidth: 1,
    borderColor: isDark ? Colors.surface.border : '#CBD5C0',
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  seasonHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  seasonHeaderTitleDone: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text.secondary,
    flex: 1,
  },
  seasonStatusDone: {
    backgroundColor: isDark ? Colors.walnutGreen[300] : '#CBD5C0',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  seasonStatusText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  seasonHeaderSub: {
    fontSize: 11,
    color: Colors.text.secondary,
    marginTop: 3,
  },
  card: {
    backgroundColor: Colors.surface.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.surface.border,
  },
  cardOverdue: {
    backgroundColor: isDark ? '#3B1518' : '#FEF2F2',
    borderColor: isDark ? '#F87171' : '#DC2626',
    borderWidth: 2,
  },
  cardCompleted: {
    backgroundColor: isDark ? Colors.surface.cardTinted : '#F3F5F0',
    borderColor: isDark ? Colors.surface.border : '#DCE2D5',
    opacity: 0.72,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 6,
  },
  topTagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    flex: 1,
  },
  seasonTag: {
    backgroundColor: Colors.walnutGreen[100],
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  seasonTagOverdue: {
    backgroundColor: '#DC2626',
  },
  seasonTagCompleted: {
    backgroundColor: isDark ? Colors.surface.cardTinted : '#E4E8DF',
  },
  seasonTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.walnutGreen[800],
  },
  repeatBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: isDark ? Colors.walnutGreen[200] : '#E5F2DD',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  repeatBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: Colors.walnutGreen[900],
  },
  taskHelpPill: {
    minHeight: 42,
    minWidth: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.walnutGreen[100],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  taskHelpPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  notifyChip: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.walnutShell[50],
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  notifyChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.walnutShell[700],
  },
  titleCheckRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  cardTitleDone: {
    textDecorationLine: 'line-through',
    color: Colors.text.muted,
  },
  cardDescription: {
    fontSize: 13,
    color: Colors.text.secondary,
    lineHeight: 18,
    marginBottom: 8,
  },
  textStrikeMuted: {
    textDecorationLine: 'line-through',
    color: Colors.text.muted,
  },
  ageDiffBox: {
    backgroundColor: isDark ? '#2D2412' : '#FFFBEB',
    borderWidth: 1,
    borderColor: isDark ? '#D97706' : '#F59E0B',
    borderRadius: 10,
    padding: 9,
    marginBottom: 8,
    gap: 3,
  },
  ageDiffHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  ageDiffBadge: {
    fontSize: 10,
    fontWeight: '900',
    color: isDark ? '#FBBF24' : '#92400E',
  },
  ageDiffText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: isDark ? '#FDE68A' : '#78350F',
    lineHeight: 16,
  },
  ageDiffDose: {
    fontSize: 11,
    fontWeight: '800',
    color: isDark ? '#FBBF24' : '#92400E',
  },
  repeatDetailBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: Colors.walnutGreen[50],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    borderRadius: 10,
    padding: 8,
    marginBottom: 8,
  },
  repeatDetailText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.walnutGreen[900],
    lineHeight: 15,
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.walnutShell[50],
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.walnutShell[200],
    gap: 8,
  },
  tipBoxCompleted: {
    backgroundColor: isDark ? Colors.surface.cardTinted : '#EAECE6',
    borderColor: isDark ? Colors.surface.border : '#D6DBD0',
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    color: Colors.walnutShell[700],
    fontWeight: '600',
    lineHeight: 16,
  },
  weatherAdviceStrip: {
    marginTop: 8,
    backgroundColor: isDark ? '#2D2412' : '#FFFBEB',
    borderWidth: 1,
    borderColor: isDark ? '#B45309' : '#FCD34D',
    borderRadius: 9,
    padding: 8,
    gap: 3,
  },
  weatherAdviceGo: {
    backgroundColor: isDark ? '#152C1E' : '#F0FDF4',
    borderColor: isDark ? '#2E7D4A' : '#86EFAC',
  },
  weatherAdviceHold: {
    backgroundColor: isDark ? '#3B1518' : '#FEF2F2',
    borderColor: isDark ? '#B91C1C' : '#FCA5A5',
  },
  weatherAdviceBadge: {
    fontSize: 9,
    fontWeight: '900',
    color: Colors.walnutGreen[900],
  },
  weatherAdviceText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.walnutGreen[900],
    lineHeight: 15,
  },
});
