import React, { useEffect, useMemo, useRef } from 'react';
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Notifications from 'expo-notifications';
import { Ionicons } from '@expo/vector-icons';
import { CareTask, computeTaskCountdownInfo } from '../data/walnutLifecycle';
import { AppColorPalette } from '../theme/colors';
import { useAppTheme } from '../providers/ThemeProvider';

export function OverdueCareAlertModal({
  overdueTasks,
  dismissed,
  onDismiss,
  onMarkComplete,
  onOpenGuide,
}: {
  overdueTasks: CareTask[];
  dismissed: boolean;
  onDismiss: () => void;
  onMarkComplete: (taskId: string) => void;
  onOpenGuide: (task: CareTask) => void;
}) {
  const notifiedIdsRef = useRef<Set<string>>(new Set());
  const topTask = overdueTasks[0] ?? null;
  const { colors: Colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, isDark), [Colors, isDark]);

  useEffect(() => {
    if (!topTask || Platform.OS === 'web') return;
    if (notifiedIdsRef.current.has(topTask.id)) return;
    notifiedIdsRef.current.add(topTask.id);
    try {
      void Notifications.scheduleNotificationAsync({
        content: {
          title: `Overdue Walnut Care: ${topTask.title}`,
          body: `${computeTaskCountdownInfo(topTask).countdownLabel} — tap to open the Care Guide or mark completed.`,
        },
        trigger: null,
      });
    } catch {
      // Ignore permission/emulator notification limits safely
    }
  }, [topTask?.id]);

  if (!topTask || dismissed) {
    return null;
  }

  const countdown = computeTaskCountdownInfo(topTask);

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.alertHeader}>
            <View style={styles.alertIconCircle}>
              <Ionicons name="notifications" size={22} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>
                MOBILE CARE ALERT • {overdueTasks.length} STEP
                {overdueTasks.length === 1 ? '' : 'S'} PAST DUE
              </Text>
              <Text style={styles.countdownTitle}>
                {countdown.countdownLabel} ({topTask.dueDateLabel})
              </Text>
            </View>
          </View>

          <Text style={styles.taskTitle}>{topTask.title}</Text>
          <Text style={styles.taskDesc}>{topTask.description}</Text>

          <View style={styles.tipBox}>
            <Ionicons
              name="bulb"
              size={15}
              color={isDark ? '#FCA5A5' : '#991B1B'}
            />
            <Text style={styles.tipText}>{topTask.dosageOrTip}</Text>
          </View>

          <View style={styles.actionsCol}>
            <TouchableOpacity
              style={styles.guideBtn}
              onPress={() => {
                onDismiss();
                onOpenGuide(topTask);
              }}
            >
              <Ionicons name="help-circle" size={17} color="#FFFFFF" />
              <Text style={styles.btnTextLight}>
                Open Visual Care Guide (?)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.completeBtn}
              onPress={() => onMarkComplete(topTask.id)}
            >
              <Ionicons name="checkbox-outline" size={17} color="#FFFFFF" />
              <Text style={styles.btnTextLight}>Mark Step as Completed</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.dismissBtn} onPress={onDismiss}>
              <Text style={styles.dismissBtnText}>
                Remind Me Later (Keep Highlighted in Red)
              </Text>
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
      backgroundColor: 'rgba(12, 10, 10, 0.68)',
      justifyContent: 'center',
      padding: 18,
    },
    card: {
      backgroundColor: isDark ? '#2B1416' : '#FEF2F2',
      borderWidth: 2,
      borderColor: '#DC2626',
      borderRadius: 20,
      padding: 16,
      gap: 10,
    },
    alertHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    alertIconCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: '#DC2626',
      alignItems: 'center',
      justifyContent: 'center',
    },
    eyebrow: {
      fontSize: 10,
      fontWeight: '900',
      color: isDark ? '#FCA5A5' : '#B91C1C',
      letterSpacing: 0.4,
    },
    countdownTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: isDark ? '#FECACA' : '#7F1D1D',
      marginTop: 1,
    },
    taskTitle: {
      fontSize: 16,
      fontWeight: '900',
      color: isDark ? '#FEE2E2' : '#7F1D1D',
    },
    taskDesc: {
      fontSize: 12.5,
      color: isDark ? '#FECACA' : '#991B1B',
      lineHeight: 18,
    },
    tipBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 6,
      backgroundColor: isDark ? '#3D1A1D' : '#FEE2E2',
      borderWidth: 1,
      borderColor: isDark ? '#991B1B' : '#FCA5A5',
      borderRadius: 10,
      padding: 9,
    },
    tipText: {
      flex: 1,
      fontSize: 11.5,
      fontWeight: '700',
      color: isDark ? '#FEE2E2' : '#7F1D1D',
      lineHeight: 16,
    },
    actionsCol: {
      gap: 8,
      marginTop: 4,
    },
    guideBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: '#DC2626',
      borderRadius: 12,
      paddingVertical: 12,
    },
    completeBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: Colors.walnutGreen[700],
      borderRadius: 12,
      paddingVertical: 12,
    },
    btnTextLight: {
      fontSize: 13,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    dismissBtn: {
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.surface.card,
      borderWidth: 1,
      borderColor: isDark ? '#991B1B' : '#FCA5A5',
      borderRadius: 12,
      paddingVertical: 11,
      paddingHorizontal: 14,
    },
    dismissBtnText: {
      fontSize: 12,
      fontWeight: '800',
      color: isDark ? '#FCA5A5' : '#991B1B',
    },
  });
