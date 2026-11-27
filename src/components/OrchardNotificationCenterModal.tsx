import React, { useMemo, useState } from 'react';
import {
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
  COMMUNITY_CHANNELS,
  computeTaskCountdownInfo,
  evaluateSensorHealthColor,
  getOrchardTodayIso,
  INITIAL_CHAT_MESSAGES,
  TuyaSensorNode,
} from '../data/walnutLifecycle';
import type { OrchardLiveWeatherSnapshot } from '../services/weatherApiService';
import type {
  MarketplaceThreadItem,
  RoleGroupMessageItem,
} from '../data/marketplaceDemo';
import type { CareFeedItem } from '../providers/ConvexClerkProvider';

export type MobileNotificationAlertCategory = 'overdue' | 'update' | 'message';

export interface MobileNotificationAlertItem {
  id: string;
  category: MobileNotificationAlertCategory;
  badgeLabel: string;
  title: string;
  body: string;
  timestampLabel: string;
  severity: 'danger' | 'warn' | 'info';
  task?: CareTask;
  routeTarget?:
    | '/(tabs)/community'
    | '/(tabs)/marketplace'
    | '/sensor-settings'
    | '/(tabs)/calendar';
}

export function buildMobileNotificationAlerts(params: {
  careTasks: CareTask[];
  sensors: TuyaSensorNode[];
  liveWeather: OrchardLiveWeatherSnapshot | null;
  publishedCareBanner: string | null;
  careFeed: CareFeedItem[];
  marketplaceThreads: MarketplaceThreadItem[];
  roleGroupMessages: RoleGroupMessageItem[];
  todayIso?: string;
}): MobileNotificationAlertItem[] {
  const todayIso = params.todayIso ?? getOrchardTodayIso();
  const alerts: MobileNotificationAlertItem[] = [];

  // 1. Overdue Processes (Active past-due Care Plan tasks)
  const overdueTasks = params.careTasks
    .filter((t) => computeTaskCountdownInfo(t, todayIso).isOverdue)
    .sort((a, b) => a.sortOrderDate.localeCompare(b.sortOrderDate));

  for (const task of overdueTasks) {
    const countdown = computeTaskCountdownInfo(task, todayIso);
    alerts.push({
      id: `notif-overdue-${task.id}`,
      category: 'overdue',
      badgeLabel: 'OVERDUE PROCESS',
      title: task.title,
      body: `${countdown.countdownLabel} (${task.dueDateLabel}) • ${task.dosageOrTip}`,
      timestampLabel: countdown.shortCountdown,
      severity: 'danger',
      task,
      routeTarget: '/(tabs)/calendar',
    });
  }

  // 2. Important Updates (14-Day Weather Warnings, Danger/Watch Sensors, Broadcasts)
  const w = params.liveWeather;
  if (w) {
    if (w.frostDays14d > 0 || w.minTemp14dC <= 0) {
      alerts.push({
        id: `notif-weather-frost-${w.minTemp14dC}`,
        category: 'update',
        badgeLabel: 'IMPORTANT UPDATE • WEATHER',
        title: `${w.forecastDaysCount}-Day Frost Alert (${w.minTemp14dC}°C Min)`,
        body: `${w.frostDays14d} freezing night(s) predicted near ${w.locationLabel}. Prioritize dry-day whitewash & delay pruning cuts until >4°C.`,
        timestampLabel: '14-Day Forecast',
        severity: 'danger',
        routeTarget: '/sensor-settings',
      });
    }
    if (w.totalRain14dMm >= 55) {
      alerts.push({
        id: `notif-weather-rain-${Math.round(w.totalRain14dMm)}`,
        category: 'update',
        badgeLabel: 'IMPORTANT UPDATE • WEATHER',
        title: `Heavy Rain Warning (${w.totalRain14dMm} mm / 14d)`,
        body: `Skip irrigation pumps to avoid root rot and hold fertilizer/manure spreading during heavy runoff storms.`,
        timestampLabel: '14-Day Forecast',
        severity: 'warn',
        routeTarget: '/sensor-settings',
      });
    }
    if (w.heatwaveDays14d > 0 || w.maxTemp14dC >= 35) {
      alerts.push({
        id: `notif-weather-heat-${Math.round(w.maxTemp14dC)}`,
        category: 'update',
        badgeLabel: 'IMPORTANT UPDATE • WEATHER',
        title: `Heat Stress Warning (Up to ${w.maxTemp14dC}°C)`,
        body: `${w.heatwaveDays14d} hot day(s) predicted. Check 30cm/90cm probes and ramp peak summer drip cadence if during May–Sept.`,
        timestampLabel: '14-Day Forecast',
        severity: 'warn',
        routeTarget: '/sensor-settings',
      });
    }
  }

  for (const sensor of params.sensors) {
    const visual = evaluateSensorHealthColor(sensor);
    if (visual.level === 'danger' || visual.level === 'watch') {
      alerts.push({
        id: `notif-sensor-${sensor.id}-${sensor.statusLabel}`,
        category: 'update',
        badgeLabel:
          visual.level === 'danger'
            ? 'IMPORTANT UPDATE • SENSOR DANGER'
            : 'IMPORTANT UPDATE • SENSOR WATCH',
        title: `${sensor.label}: ${sensor.valueDisplay}`,
        body: `Expected: ${sensor.expectedForDateDisplay} • ${sensor.fourteenDayForecast.headline}`,
        timestampLabel: visual.shortText,
        severity: visual.level === 'danger' ? 'danger' : 'warn',
        routeTarget: '/sensor-settings',
      });
    }
  }

  if (params.publishedCareBanner) {
    alerts.push({
      id: `notif-update-banner-${params.publishedCareBanner.slice(0, 24)}`,
      category: 'update',
      badgeLabel: 'IMPORTANT UPDATE • ORCHARD',
      title: 'Daily Orchard Guidance Update',
      body: params.publishedCareBanner,
      timestampLabel: 'Today',
      severity: 'info',
      routeTarget: '/(tabs)/calendar',
    });
  }

  for (const item of params.careFeed) {
    alerts.push({
      id: `notif-feed-${item._id}`,
      category: 'update',
      badgeLabel: `IMPORTANT UPDATE • ${item.category.toUpperCase()}`,
      title: item.title,
      body: item.body,
      timestampLabel: 'Orchard Alert',
      severity: 'info',
      routeTarget: '/(tabs)/calendar',
    });
  }

  // 3. Messages (B2B Marketplace Threads & Grower Community Messages)
  for (const thread of params.marketplaceThreads) {
    alerts.push({
      id: `notif-msg-thread-${thread._id}`,
      category: 'message',
      badgeLabel: 'B2B MESSAGE',
      title: thread.subjectTitle || 'Direct Trade Inquiry',
      body: thread.lastMessagePreview || 'Tap to view latest B2B message in Marketplace.',
      timestampLabel: 'Marketplace Chat',
      severity: 'info',
      routeTarget: '/(tabs)/marketplace',
    });
  }

  for (const rmsg of params.roleGroupMessages.slice(0, 3)) {
    alerts.push({
      id: `notif-msg-role-${rmsg._id}`,
      category: 'message',
      badgeLabel: 'ROLE CHANNEL MESSAGE',
      title: `${rmsg.senderName} • ${rmsg.senderRegion}`,
      body: rmsg.text,
      timestampLabel: rmsg.senderRole,
      severity: 'info',
      routeTarget: '/(tabs)/marketplace',
    });
  }

  const unreadChannels = COMMUNITY_CHANNELS.filter((c) => c.unreadCount > 0);
  for (const channel of unreadChannels) {
    const sampleMsg = INITIAL_CHAT_MESSAGES.find(
      (m) => m.channelId === channel.id
    );
    alerts.push({
      id: `notif-msg-community-${channel.id}`,
      category: 'message',
      badgeLabel: `COMMUNITY • ${channel.unreadCount} UNREAD`,
      title: sampleMsg
        ? `${channel.name}: ${sampleMsg.senderName}`
        : `${channel.name} (${channel.unreadCount} new messages)`,
      body: sampleMsg ? sampleMsg.text : channel.topic,
      timestampLabel: sampleMsg?.timestamp ?? 'New',
      severity: 'info',
      routeTarget: '/(tabs)/community',
    });
  }

  return alerts;
}

type ModalTabFilter = 'all' | 'overdue' | 'update' | 'message' | 'archived';

export function OrchardNotificationCenterModal({
  visible,
  alerts,
  archivedIds,
  onClose,
  onArchiveAlert,
  onArchiveAllActive,
  onRestoreAlert,
  onMarkTaskComplete,
  onOpenCareGuide,
  onNavigateRoute,
}: {
  visible: boolean;
  alerts: MobileNotificationAlertItem[];
  archivedIds: string[];
  onClose: () => void;
  onArchiveAlert: (id: string) => void;
  onArchiveAllActive: (ids: string[]) => void;
  onRestoreAlert: (id: string) => void;
  onMarkTaskComplete: (taskId: string) => void;
  onOpenCareGuide: (task: CareTask) => void;
  onNavigateRoute?: (
    route:
      | '/(tabs)/community'
      | '/(tabs)/marketplace'
      | '/sensor-settings'
      | '/(tabs)/calendar'
  ) => void;
}) {
  const [activeTab, setActiveTab] = useState<ModalTabFilter>('all');
  const { colors: Colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, isDark), [Colors, isDark]);

  const archivedSet = useMemo(() => new Set(archivedIds), [archivedIds]);

  const activeAlerts = useMemo(
    () => alerts.filter((a) => !archivedSet.has(a.id)),
    [alerts, archivedSet]
  );

  const archivedAlerts = useMemo(
    () => alerts.filter((a) => archivedSet.has(a.id)),
    [alerts, archivedSet]
  );

  const overdueCount = activeAlerts.filter((a) => a.category === 'overdue').length;
  const updateCount = activeAlerts.filter((a) => a.category === 'update').length;
  const messageCount = activeAlerts.filter((a) => a.category === 'message').length;

  const displayedAlerts =
    activeTab === 'archived'
      ? archivedAlerts
      : activeTab === 'all'
        ? activeAlerts
        : activeAlerts.filter((a) => a.category === activeTab);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {/* Header Row */}
          <View style={styles.headerRow}>
            <View style={styles.headerTitleWrap}>
              <View style={styles.headerBellCircle}>
                <Ionicons
                  name="notifications"
                  size={20}
                  color={overdueCount > 0 ? '#DC2626' : Colors.walnutGreen[800]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>
                  Orchard Notifications ({activeAlerts.length})
                </Text>
                <Text style={styles.subtitle}>
                  Overdue steps, weather/sensor alerts &amp; grower messages
                </Text>
              </View>
            </View>

            <TouchableOpacity
              accessibilityLabel="Close Notification Center"
              style={styles.headerCloseBtn}
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={22} color={Colors.walnutGreen[900]} />
            </TouchableOpacity>
          </View>

          {/* Filter Category Tabs (All / Overdue / Updates / Messages / Archived) */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsRow}
          >
            {(
              [
                { key: 'all', label: `All (${activeAlerts.length})` },
                { key: 'overdue', label: `Overdue (${overdueCount})` },
                { key: 'update', label: `Updates (${updateCount})` },
                { key: 'message', label: `Messages (${messageCount})` },
                { key: 'archived', label: `Archived (${archivedAlerts.length})` },
              ] as const
            ).map((tab) => {
              const selected = activeTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[
                    styles.tabPill,
                    selected && styles.tabPillActive,
                    tab.key === 'overdue' &&
                      overdueCount > 0 &&
                      !selected &&
                      styles.tabPillUrgent,
                  ]}
                  onPress={() => setActiveTab(tab.key)}
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                >
                  <Text
                    style={[
                      styles.tabPillText,
                      selected && styles.tabPillTextActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Notifications Scroll List */}
          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={{ paddingBottom: 16, gap: 10 }}
            showsVerticalScrollIndicator={false}
          >
            {displayedAlerts.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons
                  name="checkmark-done-circle-outline"
                  size={30}
                  color={Colors.walnutGreen[600]}
                />
                <Text style={styles.emptyTitle}>
                  {activeTab === 'archived'
                    ? 'No Archived Notifications'
                    : 'No Active Notifications Here'}
                </Text>
                <Text style={styles.emptySub}>
                  {activeTab === 'archived'
                    ? 'Alerts closed with the X button move here.'
                    : 'All caught up! Overdue tasks, important weather/sensor alerts, and unread messages appear here.'}
                </Text>
              </View>
            ) : (
              displayedAlerts.map((item) => {
                const isDanger = item.severity === 'danger';
                const isWarn = item.severity === 'warn';
                const isArchived = activeTab === 'archived';
                return (
                  <View
                    key={item.id}
                    style={[
                      styles.alertCard,
                      isDanger && !isArchived && styles.alertCardDanger,
                      isWarn && !isArchived && styles.alertCardWarn,
                      isArchived && styles.alertCardArchived,
                    ]}
                  >
                    <View style={styles.alertCardTop}>
                      <View style={{ flex: 1, gap: 3 }}>
                        <View style={styles.badgeLine}>
                          <Text
                            style={[
                              styles.badgeTag,
                              isDanger && !isArchived && styles.badgeTagDanger,
                              isWarn && !isArchived && styles.badgeTagWarn,
                            ]}
                          >
                            {item.badgeLabel}
                          </Text>
                          <Text style={styles.timeText}>
                            {item.timestampLabel}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.alertTitle,
                            isDanger &&
                              !isArchived && {
                                color: isDark ? '#FCA5A5' : '#7F1D1D',
                              },
                          ]}
                        >
                          {item.title}
                        </Text>
                      </View>

                      {/* Finger-friendly X Close & Archive button (or Restore if already archived) */}
                      {isArchived ? (
                        <TouchableOpacity
                          accessibilityLabel={`Restore ${item.title}`}
                          style={styles.restoreBtn}
                          onPress={() => onRestoreAlert(item.id)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <Ionicons
                            name="refresh"
                            size={16}
                            color={Colors.walnutGreen[800]}
                          />
                          <Text style={styles.restoreBtnText}>Restore</Text>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          accessibilityLabel={`Close and archive ${item.title}`}
                          style={styles.xArchiveBtn}
                          onPress={() => onArchiveAlert(item.id)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Ionicons
                            name="close"
                            size={19}
                            color={
                              isDanger
                                ? isDark
                                  ? '#FCA5A5'
                                  : '#991B1B'
                                : Colors.walnutGreen[900]
                            }
                          />
                        </TouchableOpacity>
                      )}
                    </View>

                    <Text
                      style={[
                        styles.alertBody,
                        isDanger &&
                          !isArchived && {
                            color: isDark ? '#FECACA' : '#991B1B',
                          },
                      ]}
                    >
                      {item.body}
                    </Text>

                    {/* Action Row (Adaptable 42px+ touch targets) */}
                    {!isArchived && (
                      <View style={styles.cardActionsRow}>
                        {item.task && (
                          <>
                            <TouchableOpacity
                              style={styles.actionPillGuide}
                              onPress={() => {
                                onClose();
                                onOpenCareGuide(item.task!);
                              }}
                            >
                              <Ionicons
                                name="help-circle"
                                size={17}
                                color={Colors.walnutGreen[900]}
                              />
                              <Text style={styles.actionPillGuideText}>
                                Care Guide (?)
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.actionPillDone}
                              onPress={() => {
                                onMarkTaskComplete(item.task!.id);
                                onArchiveAlert(item.id);
                              }}
                            >
                              <Ionicons
                                name="checkmark-circle"
                                size={17}
                                color="#FFFFFF"
                              />
                              <Text style={styles.actionPillDoneText}>
                                Mark Done
                              </Text>
                            </TouchableOpacity>
                          </>
                        )}

                        {!item.task && item.routeTarget && onNavigateRoute && (
                          <TouchableOpacity
                            style={styles.actionPillGuide}
                            onPress={() => {
                              onClose();
                              onNavigateRoute(item.routeTarget!);
                            }}
                          >
                            <Ionicons
                              name={
                                item.category === 'message'
                                  ? 'chatbubbles-outline'
                                  : 'arrow-forward-circle-outline'
                              }
                              size={17}
                              color={Colors.walnutGreen[900]}
                            />
                            <Text style={styles.actionPillGuideText}>
                              {item.category === 'message'
                                ? 'Open Message'
                                : 'Open Screen'}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    )}
                  </View>
                );
              })
            )}
          </ScrollView>

          {/* Footer Buttons */}
          <View style={styles.footerRow}>
            {activeAlerts.length > 0 && activeTab !== 'archived' && (
              <TouchableOpacity
                style={styles.archiveAllBtn}
                onPress={() =>
                  onArchiveAllActive(activeAlerts.map((a) => a.id))
                }
              >
                <Ionicons
                  name="archive-outline"
                  size={17}
                  color={Colors.walnutGreen[900]}
                />
                <Text style={styles.archiveAllBtnText}>
                  Archive All ({activeAlerts.length})
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.footerCloseBtn} onPress={onClose}>
              <Text style={styles.footerCloseBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (Colors: AppColorPalette, isDark: boolean) =>
  StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 26, 15, 0.62)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.walnutGreen[50],
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
    maxHeight: '90%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  headerTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerBellCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.surface.card,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '900',
    color: Colors.walnutGreen[900],
  },
  subtitle: {
    fontSize: 11.5,
    color: Colors.text.secondary,
    marginTop: 1,
  },
  headerCloseBtn: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: Colors.walnutGreen[100],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: {
    gap: 8,
    paddingBottom: 10,
  },
  tabPill: {
    minHeight: 42,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: Colors.surface.card,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPillActive: {
    backgroundColor: Colors.walnutGreen[700],
    borderColor: Colors.walnutGreen[800],
  },
  tabPillUrgent: {
    backgroundColor: isDark ? '#3A1515' : '#FEF2F2',
    borderColor: isDark ? '#991B1B' : '#FCA5A5',
  },
  tabPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  tabPillTextActive: {
    color: '#FFFFFF',
  },
  scrollBody: {
    flexGrow: 0,
  },
  emptyBox: {
    backgroundColor: Colors.surface.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    padding: 20,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  emptySub: {
    fontSize: 12,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 17,
  },
  alertCard: {
    backgroundColor: Colors.surface.card,
    borderWidth: 1,
    borderColor: Colors.walnutGreen[200],
    borderRadius: 15,
    padding: 12,
    gap: 8,
  },
  alertCardDanger: {
    backgroundColor: isDark ? '#2D1416' : '#FEF2F2',
    borderColor: '#DC2626',
    borderWidth: 1.5,
  },
  alertCardWarn: {
    backgroundColor: isDark ? '#2B200F' : '#FFFBEB',
    borderColor: '#F59E0B',
  },
  alertCardArchived: {
    backgroundColor: Colors.surface.cardTinted,
    borderColor: Colors.surface.border,
    opacity: 0.85,
  },
  alertCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  badgeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  badgeTag: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.walnutGreen[800],
    backgroundColor: Colors.walnutGreen[100],
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeTagDanger: {
    backgroundColor: '#DC2626',
    color: '#FFFFFF',
  },
  badgeTagWarn: {
    backgroundColor: '#D97706',
    color: '#FFFFFF',
  },
  timeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.text.secondary,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
    lineHeight: 19,
  },
  xArchiveBtn: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: Colors.walnutGreen[100],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
  restoreBtn: {
    minHeight: 42,
    minWidth: 82,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.walnutGreen[100],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    borderRadius: 10,
    paddingHorizontal: 10,
  },
  restoreBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  alertBody: {
    fontSize: 12.5,
    color: Colors.text.secondary,
    lineHeight: 18,
  },
  cardActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  actionPillGuide: {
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
  },
  actionPillGuideText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  actionPillDone: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.walnutGreen[700],
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  actionPillDoneText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  archiveAllBtn: {
    minHeight: 46,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.walnutGreen[100],
    borderWidth: 1,
    borderColor: Colors.walnutGreen[300],
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  archiveAllBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.walnutGreen[900],
  },
  footerCloseBtn: {
    minHeight: 46,
    flex: 1,
    backgroundColor: Colors.walnutGreen[700],
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  footerCloseBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
