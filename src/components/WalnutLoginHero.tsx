import React, { useMemo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppColorPalette } from '../theme/colors';
import { useAppTheme } from '../providers/ThemeProvider';

const OPEN_WALNUT_HERO = require('../../assets/images/walnut-open-hero.jpg');

/**
 * Branded WalnutIQ login header displaying the WalnutIQ title and the real
 * open Chandler walnut photograph directly underneath.
 */
export function WalnutLoginHero() {
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);

  return (
    <View style={styles.heroCard}>
      <View style={styles.brandRow}>
        <View style={styles.medallion}>
          <Ionicons name="leaf" size={20} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.brandTitle}>WalnutIQ</Text>
          <Text style={styles.brandTagline}>
            Tree Care &amp; AI Count • Grower &amp; Trade Login
          </Text>
        </View>
      </View>

      <View style={styles.imageFrame}>
        <Image
          source={OPEN_WALNUT_HERO}
          style={styles.heroImage}
          resizeMode="cover"
          accessibilityLabel="Open Chandler walnut cluster showing split green husks and ribbed walnut shells"
        />
        <View style={styles.overlayPill}>
          <Ionicons name="camera" size={13} color="#CFE3C4" />
          <Text style={styles.overlayPillText}>
            Open Chandler Hull-Split • Smart Yield &amp; Care
          </Text>
        </View>
      </View>

      <View style={styles.chipRow}>
        {[
          { icon: 'scan-outline' as const, label: 'AI Canopy Count' },
          { icon: 'calendar-outline' as const, label: '12-Month Care' },
          { icon: 'cloud-offline-outline' as const, label: 'Offline Ready' },
        ].map((chip) => (
          <View key={chip.label} style={styles.featureChip}>
            <Ionicons name={chip.icon} size={13} color={Colors.walnutGreen[800]} />
            <Text style={styles.featureChipText}>{chip.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const createStyles = (Colors: AppColorPalette) =>
  StyleSheet.create({
    heroCard: {
      backgroundColor: Colors.walnutGreen[100],
      borderRadius: 20,
      padding: 14,
      borderWidth: 1.5,
      borderColor: Colors.walnutGreen[300],
      marginBottom: 14,
    },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginBottom: 12,
    },
    medallion: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: Colors.walnutGreen[700],
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandTitle: {
      fontSize: 30,
      fontWeight: '900',
      color: Colors.walnutGreen[900],
      lineHeight: 34,
      letterSpacing: -0.4,
    },
    brandTagline: {
      fontSize: 12,
      fontWeight: '700',
      color: Colors.walnutGreen[800],
      marginTop: 1,
    },
    imageFrame: {
      width: '100%',
      aspectRatio: 4 / 3,
      maxHeight: 240,
      borderRadius: 18,
      borderWidth: 2,
      borderColor: Colors.walnutGreen[300],
      overflow: 'hidden',
      backgroundColor: Colors.walnutGreen[200],
    },
    heroImage: {
      width: '100%',
      height: '100%',
    },
    overlayPill: {
      position: 'absolute',
      left: 10,
      right: 10,
      bottom: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: 'rgba(17, 24, 15, 0.78)',
      borderWidth: 1,
      borderColor: 'rgba(207, 227, 196, 0.35)',
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    overlayPillText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#F4F8F1',
    },
    chipRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 6,
      marginTop: 10,
    },
    featureChip: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      backgroundColor: Colors.surface.card,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
      borderRadius: 10,
      paddingVertical: 7,
      paddingHorizontal: 6,
    },
    featureChipText: {
      fontSize: 10.5,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
  });
