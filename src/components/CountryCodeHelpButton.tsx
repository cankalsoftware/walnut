/**
 * Content: Reusable searchable "?" button and modal listing international
 * country calling codes (+44, +90, +1, etc.) with tap-to-apply helper.
 * Functions: CountryCodeHelpButton()
 */
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppColorPalette } from '../theme/colors';
import { useAppTheme } from '../providers/ThemeProvider';
import {
  type CountryCallingCode,
  filterCountryCallingCodes,
} from '../domain/auth/countryCallingCodes';

export function CountryCodeHelpButton({
  onSelectCode,
}: {
  onSelectCode?: (dialCode: string) => void;
}) {
  const { colors: Colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, isDark), [Colors, isDark]);
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => filterCountryCallingCodes(query), [query]);

  const handleClose = () => {
    setVisible(false);
    setQuery('');
  };

  const handleSelect = (item: CountryCallingCode) => {
    const dialCode = item.dialCode;
    handleClose();
    if (onSelectCode) {
      setTimeout(() => onSelectCode(dialCode), 60);
    }
  };

  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="International country calling codes help"
        style={styles.helpBtn}
        onPress={() => setVisible(true)}
      >
        <Text style={styles.helpBtnText}>?</Text>
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={handleClose}
      >
        <SafeAreaView style={styles.overlay}>
          <View style={styles.card}>
            <View style={styles.headerRow}>
              <Text style={styles.title}>International Country Codes</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Close country code list"
                style={styles.closeBtn}
                onPress={handleClose}
              >
                <Ionicons name="close" size={20} color={Colors.walnutGreen[900]} />
              </TouchableOpacity>
            </View>

            <View style={styles.tipBox}>
              <Ionicons
                name="information-circle-outline"
                size={18}
                color={Colors.walnutGreen[800]}
              />
              <Text style={styles.tipText}>
                Start with + and your country code, and remove the leading 0
                (e.g. +44 77… or +90 57…).
                {onSelectCode ? ' Tap a country below to apply its code.' : ''}
              </Text>
            </View>

            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Search country or code (e.g. UK, Turkey, +44, +90)"
              placeholderTextColor={Colors.text.muted}
              autoCorrect={false}
            />

            <FlatList
              data={filtered}
              keyExtractor={(item) => `${item.iso}-${item.dialCode}`}
              style={styles.list}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  No matching country found for "{query}".
                </Text>
              }
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.row}
                  disabled={!onSelectCode}
                  onPress={() => handleSelect(item)}
                >
                  <View style={styles.rowLeft}>
                    <Text style={styles.isoText}>{item.iso}</Text>
                    <Text style={styles.countryText}>{item.country}</Text>
                  </View>
                  <View style={styles.codeBadge}>
                    <Text style={styles.codeBadgeText}>{item.dialCode}</Text>
                  </View>
                </TouchableOpacity>
              )}
            />
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const createStyles = (Colors: AppColorPalette, isDark: boolean) =>
  StyleSheet.create({
    helpBtn: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: Colors.walnutGreen[100],
      borderWidth: 1,
      borderColor: Colors.walnutGreen[600],
      alignItems: 'center',
      justifyContent: 'center',
    },
    helpBtnText: {
      fontSize: 13,
      fontWeight: '900',
      color: Colors.walnutGreen[800],
      lineHeight: 16,
    },
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(17, 24, 15, 0.55)',
      justifyContent: 'center',
      padding: 16,
    },
    card: {
      maxHeight: '82%',
      backgroundColor: Colors.surface.card,
      borderRadius: 16,
      padding: 16,
      gap: 10,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    title: {
      fontSize: 17,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    closeBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: Colors.walnutGreen[50],
      alignItems: 'center',
      justifyContent: 'center',
    },
    tipBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      backgroundColor: Colors.walnutGreen[50],
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
      borderRadius: 10,
      padding: 10,
    },
    tipText: {
      flex: 1,
      fontSize: 12,
      lineHeight: 17,
      color: Colors.walnutGreen[900],
    },
    searchInput: {
      borderWidth: 1,
      borderColor: Colors.surface.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 14,
      color: Colors.walnutGreen[900],
      backgroundColor: isDark ? Colors.surface.canvas : '#FFFFFF',
    },
    list: {
      flexGrow: 0,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 11,
      paddingHorizontal: 8,
      borderBottomWidth: 1,
      borderBottomColor: Colors.walnutGreen[100],
    },
    rowLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
    },
    isoText: {
      width: 28,
      fontSize: 12,
      fontWeight: '800',
      color: Colors.text.muted,
    },
    countryText: {
      fontSize: 14,
      fontWeight: '600',
      color: Colors.walnutGreen[900],
      flex: 1,
    },
    codeBadge: {
      backgroundColor: Colors.walnutGreen[100],
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
    },
    codeBadgeText: {
      fontSize: 13,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    emptyText: {
      textAlign: 'center',
      paddingVertical: 20,
      fontSize: 13,
      color: Colors.text.muted,
    },
  });
