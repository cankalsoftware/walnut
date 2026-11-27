import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {
  AppColorPalette,
  DarkColors,
  LightColors,
  ResolvedTheme,
  ThemePreference,
} from '../theme/colors';

const THEME_STORAGE_KEY = 'walnutiq_theme_preference';

function isValidThemePreference(value: string | null): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

interface AppThemeContextValue {
  themePreference: ThemePreference;
  setThemePreference: (next: ThemePreference) => void;
  resolvedTheme: ResolvedTheme;
  systemTheme: ResolvedTheme;
  isDark: boolean;
  colors: AppColorPalette;
}

const AppThemeContext = createContext<AppThemeContextValue>({
  themePreference: 'system',
  setThemePreference: () => {},
  resolvedTheme: 'light',
  systemTheme: 'light',
  isDark: false,
  colors: LightColors,
});

function applyNativeAppearance(next: ThemePreference) {
  if (Platform.OS === 'web') return;
  try {
    Appearance.setColorScheme?.(next === 'system' ? 'unspecified' : next);
  } catch {
    // Ignore environments where Appearance.setColorScheme is unavailable
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const rawSystemScheme = useColorScheme();
  const systemTheme: ResolvedTheme =
    rawSystemScheme === 'dark' ? 'dark' : 'light';
  const [themePreference, setThemePreferenceState] =
    useState<ThemePreference>('system');

  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      try {
        let saved: string | null = null;
        if (Platform.OS === 'web') {
          if (typeof window !== 'undefined' && window.localStorage) {
            saved = window.localStorage.getItem(THEME_STORAGE_KEY);
          }
        } else {
          saved = await SecureStore.getItemAsync(THEME_STORAGE_KEY);
        }
        if (active && isValidThemePreference(saved)) {
          setThemePreferenceState(saved);
          applyNativeAppearance(saved);
        }
      } catch {
        // Ignore storage read failures and keep 'system' default
      }
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const setThemePreference = useCallback((next: ThemePreference) => {
    setThemePreferenceState(next);
    applyNativeAppearance(next);

    if (Platform.OS === 'web') {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(THEME_STORAGE_KEY, next);
        }
      } catch {
        // Ignore web storage errors
      }
      return;
    }

    void SecureStore.setItemAsync(THEME_STORAGE_KEY, next).catch(() => {
      // Ignore native SecureStore write errors
    });
  }, []);

  const resolvedTheme: ResolvedTheme =
    themePreference === 'system' ? systemTheme : themePreference;
  const isDark = resolvedTheme === 'dark';
  const colors = isDark ? DarkColors : LightColors;

  const value = useMemo<AppThemeContextValue>(
    () => ({
      themePreference,
      setThemePreference,
      resolvedTheme,
      systemTheme,
      isDark,
      colors,
    }),
    [themePreference, setThemePreference, resolvedTheme, systemTheme, isDark, colors]
  );

  return (
    <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>
  );
}

export function useAppTheme(): AppThemeContextValue {
  return useContext(AppThemeContext);
}
