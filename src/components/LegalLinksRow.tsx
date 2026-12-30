import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppColorPalette } from '../theme/colors';
import { useAppTheme } from '../providers/ThemeProvider';

const LEGAL_LINKS = [
  { id: 'help', label: 'Help & FAQ', pathname: '/help' as const },
  { id: 'contact', label: 'Contact', pathname: '/contact' as const },
  { id: 'privacy', label: 'Privacy Policy', pathname: '/legal' as const },
  { id: 'cookies', label: 'Cookies & KVKK', pathname: '/legal' as const },
  { id: 'terms', label: 'Terms', pathname: '/legal' as const },
  { id: 'gdpr', label: 'Data Safety', pathname: '/legal' as const },
] as const;

export function LegalLinksRow() {
  const router = useRouter();
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);

  return (
    <View style={styles.row} accessibilityRole="menu">
      {LEGAL_LINKS.map((item, idx) => (
        <React.Fragment key={item.id}>
          {idx > 0 && <Text style={styles.separator}>•</Text>}
          <TouchableOpacity
            accessibilityRole="link"
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            onPress={() =>
              item.pathname === '/legal'
                ? router.push({
                    pathname: '/legal',
                    params: { tab: item.id },
                  })
                : router.push(item.pathname)
            }
          >
            <Text style={styles.linkText}>{item.label}</Text>
          </TouchableOpacity>
        </React.Fragment>
      ))}
    </View>
  );
}

const createStyles = (Colors: AppColorPalette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 6,
      marginBottom: 12,
      paddingVertical: 10,
      paddingHorizontal: 8,
    },
    linkText: {
      fontSize: 12,
      fontWeight: '700',
      color: Colors.walnutGreen[800],
    },
    separator: {
      fontSize: 12,
      color: Colors.text.muted,
      marginHorizontal: 6,
    },
  });
