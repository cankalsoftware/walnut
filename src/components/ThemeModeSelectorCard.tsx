import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../providers/ThemeProvider';
import { AppColorPalette, ThemePreference } from '../theme/colors';

const THEME_OPTIONS: {
  id: ThemePreference;
  label: string;
  icon: 'phone-portrait-outline' | 'sunny-outline' | 'moon-outline';
}[] = [
  { id: 'system', label: 'System', icon: 'phone-portrait-outline' },
  { id: 'light', label: 'Light', icon: 'sunny-outline' },
  { id: 'dark', label: 'Dark', icon: 'moon-outline' },
];

export function ThemeModeSelectorCard() {
  const { themePreference, setThemePreference, resolvedTheme, systemTheme, colors } =
    useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const statusText =
    themePreference === 'system'
      ? `SYSTEM (${systemTheme.toUpperCase()})`
      : resolvedTheme === 'dark'
        ? 'DARK MODE'
        : 'LIGHT MODE';

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>App Appearance &amp; Theme</Text>
          <Text style={styles.subtitle}>
            Switch between System default, Light daylight mode, or Dark night mode.
          </Text>
        </View>
        <View style={styles.statusPill}>
          <Text style={styles.statusPillText}>{statusText}</Text>
        </View>
      </View>

      <View style={styles.optionsRow}>
        {THEME_OPTIONS.map((option) => {
          const active = themePreference === option.id;
          const desc =
            option.id === 'system'
              ? `Device (${systemTheme === 'dark' ? 'Dark' : 'Light'})`
              : option.id === 'light'
                ? 'Daylight'
                : 'Night';

          return (
            <TouchableOpacity
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`Set theme to ${option.label}`}
              style={[styles.optionCard, active && styles.optionCardActive]}
              onPress={() => setThemePreference(option.id)}
            >
              <View style={styles.optionTopRow}>
                <Ionicons
                  name={option.icon}
                  size={18}
                  color={active ? colors.walnutGreen[700] : colors.text.secondary}
                />
                {active && (
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={colors.walnutGreen[700]}
                  />
                )}
              </View>
              <Text
                style={[styles.optionLabel, active && styles.optionLabelActive]}
              >
                {option.label}
              </Text>
              <Text style={styles.optionDesc}>{desc}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const createStyles = (Colors: AppColorPalette) =>
  StyleSheet.create({
    card: {
      backgroundColor: Colors.surface.card,
      borderRadius: 16,
      padding: 15,
      borderWidth: 1,
      borderColor: Colors.surface.border,
      marginBottom: 14,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 10,
      marginBottom: 12,
    },
    title: {
      fontSize: 15,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
      marginBottom: 3,
    },
    subtitle: {
      fontSize: 12,
      color: Colors.text.secondary,
      lineHeight: 17,
    },
    statusPill: {
      backgroundColor: Colors.walnutGreen[200],
      borderRadius: 8,
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    statusPillText: {
      fontSize: 10,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    optionsRow: {
      flexDirection: 'row',
      gap: 8,
    },
    optionCard: {
      flex: 1,
      backgroundColor: Colors.walnutGreen[50],
      borderRadius: 12,
      padding: 10,
      borderWidth: 1.5,
      borderColor: Colors.walnutGreen[200],
    },
    optionCardActive: {
      backgroundColor: Colors.walnutGreen[100],
      borderColor: Colors.walnutGreen[700],
    },
    optionTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 6,
    },
    optionLabel: {
      fontSize: 13,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    optionLabelActive: {
      color: Colors.walnutGreen[700],
    },
    optionDesc: {
      fontSize: 10.5,
      fontWeight: '600',
      color: Colors.text.secondary,
      marginTop: 2,
    },
  });
