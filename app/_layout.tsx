import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { Colors } from '../src/theme/colors';
import { ConvexClerkAppProvider } from '../src/providers/ConvexClerkProvider';
import { WalnutSplashScreen } from '../src/components/WalnutSplashScreen';

export default function RootLayout() {
  return (
    <ConvexClerkAppProvider>
      <View style={{ flex: 1 }}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.walnutGreen[50] },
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
    </ConvexClerkAppProvider>
  );
}
