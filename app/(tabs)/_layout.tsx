import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppColorPalette } from '../../src/theme/colors';
import { useWalnutCloud } from '../../src/providers/ConvexClerkProvider';
import { useAppTheme } from '../../src/providers/ThemeProvider';
import { getLaunchRingFlags } from '../../src/config/launchRing';

export default function TabsLayout() {
  const router = useRouter();
  const { isSignedIn, userProfile } = useWalnutCloud();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 18 : 10);
  const styles = useMemo(
    () => createStyles(colors, bottomInset),
    [colors, bottomInset]
  );

  const isWholesaler = isSignedIn && userProfile.accountType === 'wholesaler';
  const isPureWholesaler = isWholesaler && !userProfile.enableOrchardTools;
  const isDualRole = isWholesaler && userProfile.enableOrchardTools;
  const showOrchardTabs = !isPureWholesaler;
  const launchRing = getLaunchRingFlags();

  const lockedTabListeners = {
    tabPress: (e: { preventDefault: () => void }) => {
      if (!isSignedIn) {
        e.preventDefault();
        router.push('/auth');
      }
    },
  };

  return (
    <Tabs
      initialRouteName={isPureWholesaler ? 'marketplace' : 'index'}
      screenOptions={{
        headerShown: false,
        tabBarAllowFontScaling: false,
        tabBarActiveTintColor: colors.walnutGreen[700],
        tabBarInactiveTintColor: colors.text.muted,
        tabBarStyle: styles.tabBar,
        tabBarItemStyle: styles.tabItem,
        tabBarLabel: ({ color, children }) => (
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
            allowFontScaling={false}
            style={[
              styles.tabLabel,
              isDualRole && styles.tabLabelCompact,
              { color },
            ]}
          >
            {children}
          </Text>
        ),
      }}
    >
      <Tabs.Protected guard={showOrchardTabs}>
        <Tabs.Screen
          name="index"
          options={{
            title: 'Orchard',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="leaf" size={isDualRole ? 20 : size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="calendar"
          listeners={lockedTabListeners}
          options={{
            title: isSignedIn ? 'Care Plan' : 'Care Plan 🔒',
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name={isSignedIn ? 'calendar' : 'lock-closed'}
                size={isDualRole ? 20 : size}
                color={isSignedIn ? color : colors.text.muted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="scanner"
          listeners={lockedTabListeners}
          options={{
            title: 'Camera',
            tabBarLabel: () => null,
            tabBarIcon: ({ focused }) => (
              <View
                style={[
                  styles.centerScannerBtn,
                  isDualRole && styles.centerScannerBtnCompact,
                  focused && styles.centerScannerBtnActive,
                  !isSignedIn && styles.centerScannerBtnLocked,
                ]}
              >
                <Ionicons
                  name={isSignedIn ? 'camera' : 'lock-closed'}
                  size={isDualRole ? 20 : 24}
                  color="#FFFFFF"
                />
              </View>
            ),
          }}
        />
      </Tabs.Protected>
      <Tabs.Screen
        name="marketplace"
        listeners={lockedTabListeners}
        options={{
          title: isSignedIn ? 'Marketplace' : 'Market 🔒',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name={isSignedIn ? 'storefront' : 'lock-closed'}
              size={isDualRole ? 20 : size}
              color={isSignedIn ? color : colors.text.muted}
            />
          ),
        }}
      />
      <Tabs.Protected guard={launchRing.communityChatEnabled}>
        <Tabs.Screen
          name="community"
          listeners={lockedTabListeners}
          options={{
            title: !isSignedIn
              ? 'Community 🔒'
              : isWholesaler
                ? 'Buyers Hall'
                : 'Community',
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name={isSignedIn ? 'chatbubbles' : 'lock-closed'}
                size={isDualRole ? 20 : size}
                color={isSignedIn ? color : colors.text.muted}
              />
            ),
          }}
        />
      </Tabs.Protected>
      <Tabs.Screen
        name="analytics"
        listeners={lockedTabListeners}
        options={{
          title: !isSignedIn
            ? 'Setup 🔒'
            : isWholesaler
              ? 'Buyer Desk'
              : 'Setup & Data',
          tabBarItemStyle: isWholesaler
            ? [styles.tabItem, { flex: 1, display: 'flex' }]
            : { display: 'none' },
          tabBarButton: isWholesaler ? undefined : () => null,
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name={
                !isSignedIn
                  ? 'lock-closed'
                  : isWholesaler
                    ? 'briefcase'
                    : 'options'
              }
              size={isDualRole ? 20 : size}
              color={isSignedIn ? color : colors.text.muted}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const createStyles = (Colors: AppColorPalette, bottomInset: number) =>
  StyleSheet.create({
    tabBar: {
      backgroundColor: Colors.surface.card,
      borderTopColor: Colors.walnutGreen[200],
      borderTopWidth: 1,
      height: 84 + bottomInset,
      paddingTop: 6,
      paddingBottom: bottomInset + 6,
      elevation: 10,
    },
    tabItem: {
      paddingTop: 0,
      paddingBottom: 0,
      paddingHorizontal: 0,
    },
    tabLabel: {
      fontSize: 11,
      lineHeight: 18,
      fontWeight: '600',
      textAlign: 'center',
      marginTop: 2,
      paddingBottom: 4,
      marginBottom: 4,
      includeFontPadding: true,
    },
    tabLabelCompact: {
      fontSize: 10,
      lineHeight: 17,
      fontWeight: '700',
      marginTop: 2,
      paddingBottom: 4,
      marginBottom: 4,
      includeFontPadding: true,
    },
    centerScannerBtn: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: Colors.walnutGreen[500],
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 12,
      marginBottom: 0,
      borderWidth: 3,
      borderColor: Colors.walnutGreen[200],
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 6,
      elevation: 6,
    },
    centerScannerBtnCompact: {
      width: 44,
      height: 44,
      borderRadius: 22,
      marginTop: 10,
      marginBottom: 0,
    },
    centerScannerBtnActive: {
      backgroundColor: Colors.walnutGreen[700],
      borderColor: Colors.walnutGreen[300],
    },
    centerScannerBtnLocked: {
      backgroundColor: Colors.walnutShell[500],
      borderColor: Colors.walnutShell[200],
    },
  });
