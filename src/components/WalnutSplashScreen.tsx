import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppColorPalette } from '../theme/colors';
import { useAppTheme } from '../providers/ThemeProvider';

const OPEN_WALNUT_HERO = require('../../assets/images/walnut-open-hero.jpg');

/**
 * Branded launch/loading overlay displaying the WalnutIQ title and the real
 * open Chandler walnut photograph directly underneath before fading out.
 */
export function WalnutSplashScreen() {
  const { colors: Colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, isDark), [Colors, isDark]);
  const [visible, setVisible] = useState(true);
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 380,
        useNativeDriver: Platform.OS !== 'web',
      }).start(({ finished }) => {
        if (finished) {
          setVisible(false);
        }
      });
    }, 1100);

    return () => clearTimeout(timer);
  }, [opacity]);

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="auto"
      style={[styles.overlay, { opacity }]}
    >
      <View style={styles.brandBlock}>
        <View style={styles.logoPill}>
          <Ionicons name="leaf" size={24} color={Colors.walnutGreen[800]} />
        </View>
        <Text style={styles.brandTitle}>WalnutIQ</Text>
        <Text style={styles.brandSubtitle}>Tree Care &amp; AI Count</Text>

        {/* Real open-walnut photograph directly under the WalnutIQ typing */}
        <View style={styles.imageFrame}>
          <Image
            source={OPEN_WALNUT_HERO}
            style={styles.heroImage}
            resizeMode="cover"
            accessibilityLabel="Ripe open Chandler walnuts on a leafy walnut branch"
          />
          <View style={styles.imageBadge}>
            <Ionicons name="sparkles" size={13} color="#CFE3C4" />
            <Text style={styles.imageBadgeText}>
              Chandler Hull-Split • AI Orchard Companion
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.loaderFooter}>
        <ActivityIndicator size="small" color={Colors.walnutGreen[700]} />
        <Text style={styles.loadingText}>Loading orchard &amp; AI tools...</Text>
      </View>
    </Animated.View>
  );
}

const createStyles = (Colors: AppColorPalette, isDark: boolean) =>
  StyleSheet.create({
    overlay: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      zIndex: 9999,
      backgroundColor: isDark ? Colors.surface.canvas : '#DCEAD5',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 56,
      paddingHorizontal: 24,
    },
    brandBlock: {
      flex: 1,
      width: '100%',
      justifyContent: 'center',
      alignItems: 'center',
    },
    logoPill: {
      width: 52,
      height: 52,
      borderRadius: 16,
      backgroundColor: Colors.surface.card,
      borderWidth: 1.5,
      borderColor: Colors.walnutGreen[300],
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 12,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 8,
      elevation: 4,
    },
    brandTitle: {
      fontSize: 34,
      fontWeight: '900',
      color: Colors.walnutGreen[900],
      letterSpacing: -0.5,
    },
    brandSubtitle: {
      fontSize: 13,
      fontWeight: '700',
      color: Colors.walnutGreen[700],
      marginTop: 2,
      marginBottom: 20,
      letterSpacing: 0.4,
    },
    imageFrame: {
      width: '88%',
      maxWidth: 340,
      aspectRatio: 4 / 3,
      borderRadius: 24,
      borderWidth: 3,
      borderColor: Colors.walnutGreen[300],
      overflow: 'hidden',
      backgroundColor: Colors.walnutGreen[100],
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.2,
      shadowRadius: 18,
      elevation: 8,
    },
    heroImage: {
      width: '100%',
      height: '100%',
    },
    imageBadge: {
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
    imageBadgeText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#F4F8F1',
    },
    loaderFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    loadingText: {
      fontSize: 12,
      fontWeight: '700',
      color: Colors.walnutGreen[800],
    },
  });
