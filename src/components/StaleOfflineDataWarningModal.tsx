/**
 * Content: Global 5-day unsynced local SQLite warning modal (ADR-005).
 * Warns growers when unsynced local data is >= 5 days old and offers Sync Now / Remind Me Later.
 * Functions: StaleOfflineDataWarningModal()
 */
import React, { useMemo, useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { AppColorPalette } from '../theme/colors';
import { useAppTheme } from '../providers/ThemeProvider';
import { useWalnutCloud } from '../providers/ConvexClerkProvider';
import { formatConnectionQualityLabel } from '../services/offlineSyncService';

export function StaleOfflineDataWarningModal() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const {
    staleUnsyncedWarning,
    showStaleUnsyncedModal,
    dismissStaleUnsyncedModal,
    connectionQuality,
    isSignedIn,
    syncPendingToConvex,
  } = useWalnutCloud();
  const [syncing, setSyncing] = useState(false);

  if (!showStaleUnsyncedModal || !staleUnsyncedWarning.shouldWarn) {
    return null;
  }

  const handleSyncNow = async () => {
    if (!isSignedIn) {
      dismissStaleUnsyncedModal();
      router.push('/auth');
      return;
    }
    setSyncing(true);
    try {
      await syncPendingToConvex();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Modal
      visible={showStaleUnsyncedModal}
      transparent
      animationType="fade"
      onRequestClose={dismissStaleUnsyncedModal}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <Ionicons name="warning" size={26} color="#D97706" />
            <Text style={styles.title}>Unsynced Local Data Warning</Text>
          </View>

          <Text style={styles.bodyText}>
            Your data is still on your local device and has not been synced with
            the cloud data and is in danger of being lost.
          </Text>

          <View style={styles.metaBox}>
            <Text style={styles.metaLine}>
              Unsynced records (5+ days old):{' '}
              <Text style={styles.metaBold}>
                {staleUnsyncedWarning.staleCount}
              </Text>
            </Text>
            <Text style={styles.metaLine}>
              Oldest pending entry:{' '}
              <Text style={styles.metaBold}>
                {staleUnsyncedWarning.oldestAgeDays} day(s) old
              </Text>
            </Text>
            <Text style={styles.metaLine}>
              Connection:{' '}
              <Text style={styles.metaBold}>
                {formatConnectionQualityLabel(connectionQuality)}
              </Text>
            </Text>
          </View>

          <View style={styles.actionsCol}>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.primaryBtn}
              disabled={syncing}
              onPress={() => void handleSyncNow()}
            >
              <Ionicons name="cloud-upload-outline" size={18} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>
                {syncing
                  ? 'Syncing...'
                  : isSignedIn
                    ? 'Sync Now'
                    : 'Sign In & Sync Now'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              style={styles.secondaryBtn}
              onPress={dismissStaleUnsyncedModal}
            >
              <Text style={styles.secondaryBtnText}>Remind Me Later</Text>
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
      backgroundColor: 'rgba(0,0,0,0.62)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    card: {
      width: '100%',
      maxWidth: 420,
      backgroundColor: Colors.surface.card,
      borderRadius: 18,
      padding: 20,
      borderWidth: 1.5,
      borderColor: '#D97706',
      gap: 12,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    title: {
      flex: 1,
      fontSize: 17,
      fontWeight: '800',
      color: isDark ? '#FCD34D' : '#92400E',
    },
    bodyText: {
      fontSize: 14,
      lineHeight: 20,
      color: Colors.text.primary,
      fontWeight: '600',
    },
    metaBox: {
      backgroundColor: isDark ? 'rgba(217,119,6,0.16)' : '#FEF3C7',
      borderRadius: 12,
      padding: 12,
      gap: 4,
    },
    metaLine: {
      fontSize: 13,
      color: isDark ? '#FDE68A' : '#78350F',
    },
    metaBold: {
      fontWeight: '800',
    },
    actionsCol: {
      gap: 10,
      marginTop: 4,
    },
    primaryBtn: {
      minHeight: 48,
      borderRadius: 12,
      backgroundColor: Colors.walnutGreen[700],
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingHorizontal: 16,
    },
    primaryBtnText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '800',
    },
    secondaryBtn: {
      minHeight: 48,
      borderRadius: 12,
      backgroundColor: Colors.surface.canvas,
      borderWidth: 1,
      borderColor: Colors.surface.border,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    secondaryBtnText: {
      color: Colors.text.primary,
      fontSize: 14,
      fontWeight: '700',
    },
  });
