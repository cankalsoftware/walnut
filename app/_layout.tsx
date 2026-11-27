import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { ConvexClerkAppProvider } from '../src/providers/ConvexClerkProvider';
import { ThemeProvider, useAppTheme } from '../src/providers/ThemeProvider';
import { WalnutSplashScreen } from '../src/components/WalnutSplashScreen';

function ThemedRootStack() {
  const { colors, isDark } = useAppTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface.canvas }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.surface.canvas },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="auth"
          options={{
            headerShown: false,
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="shop"
          options={{
            headerShown: false,
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="legal"
          options={{
            headerShown: false,
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="sensor-settings"
          options={{
            headerShown: false,
            presentation: 'modal',
          }}
        />
      </Stack>
      <WalnutSplashScreen />
    </View>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <ConvexClerkAppProvider>
        <ThemedRootStack />
      </ConvexClerkAppProvider>
    </ThemeProvider>
  );
}
