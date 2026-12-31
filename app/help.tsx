/**
 * Content: End-user Help & FAQ modal screen with quick actions to launch the animated
 * onboarding guide, Contact & Complaints page, and Legal / KVKK / UK GDPR screen.
 * Functions: HelpFaqScreen()
 */
import React, { useMemo, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppColorPalette } from '../src/theme/colors';
import { useAppTheme } from '../src/providers/ThemeProvider';
import { useWalnutCloud } from '../src/providers/ConvexClerkProvider';
import { safeGoBack } from '../src/utils/safeGoBack';
import { HELP_FAQ_ITEMS } from '../src/domain/help/helpContent';

export default function HelpFaqScreen() {
  const router = useRouter();
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const { openOnboardingTour } = useWalnutCloud();
  const [expandedId, setExpandedId] = useState<string | null>(
    HELP_FAQ_ITEMS[0]?.id ?? null
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={styles.backBtn}
            onPress={() => safeGoBack(router)}
          >
            <Ionicons name="arrow-back" size={20} color={Colors.walnutGreen[900]} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Help & Frequently Asked Questions</Text>
            <Text style={styles.subtitle}>
              Plain-language answers for offline sync, CSV exports, maps & privacy
            </Text>
          </View>
        </View>

        <View style={styles.quickActionsCard}>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.primaryActionBtn}
            onPress={openOnboardingTour}
          >
            <Ionicons name="play-circle-outline" size={20} color="#FFFFFF" />
            <Text style={styles.primaryActionText}>
              Launch Quick How-To Guide (Animated Tour)
            </Text>
          </TouchableOpacity>

          <View style={styles.secondaryRow}>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.secondaryActionBtn}
              onPress={() => router.push('/contact')}
            >
              <Ionicons name="mail-outline" size={18} color={Colors.walnutGreen[800]} />
              <Text style={styles.secondaryActionText}>Contact & Complaints</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.secondaryActionBtn}
              onPress={() => router.push('/legal')}
            >
              <Ionicons name="shield-checkmark-outline" size={18} color={Colors.walnutGreen[800]} />
              <Text style={styles.secondaryActionText}>Privacy & KVKK</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.faqSection}>
          <Text style={styles.sectionLabel}>Common Questions</Text>
          {HELP_FAQ_ITEMS.map((item) => {
            const isOpen = expandedId === item.id;
            return (
              <View key={item.id} style={styles.faqCard}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOpen }}
                  style={styles.faqHeader}
                  onPress={() => setExpandedId(isOpen ? null : item.id)}
                >
                  <Text style={styles.faqQuestion}>{item.question}</Text>
                  <Ionicons
                    name={isOpen ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color={Colors.walnutGreen[800]}
                  />
                </TouchableOpacity>
                {isOpen && <Text style={styles.faqAnswer}>{item.answer}</Text>}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (Colors: AppColorPalette) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: Colors.walnutGreen[50],
    },
    container: {
      flex: 1,
    },
    content: {
      padding: 16,
      paddingBottom: 36,
      gap: 14,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    backBtn: {
      minWidth: 48,
      minHeight: 48,
      borderRadius: 12,
      backgroundColor: Colors.surface.card,
      borderWidth: 1,
      borderColor: Colors.surface.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      fontSize: 20,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    subtitle: {
      fontSize: 12,
      color: Colors.text.secondary,
      marginTop: 2,
    },
    quickActionsCard: {
      backgroundColor: Colors.surface.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
      padding: 14,
      gap: 10,
    },
    primaryActionBtn: {
      minHeight: 48,
      borderRadius: 12,
      backgroundColor: Colors.walnutGreen[700],
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingHorizontal: 14,
    },
    primaryActionText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '800',
    },
    secondaryRow: {
      flexDirection: 'row',
      gap: 8,
    },
    secondaryActionBtn: {
      flex: 1,
      minHeight: 48,
      borderRadius: 12,
      backgroundColor: Colors.walnutGreen[100],
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 8,
    },
    secondaryActionText: {
      fontSize: 12,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
      flexShrink: 1,
    },
    faqSection: {
      gap: 10,
    },
    sectionLabel: {
      fontSize: 12,
      fontWeight: '800',
      textTransform: 'uppercase',
      color: Colors.walnutGreen[800],
    },
    faqCard: {
      backgroundColor: Colors.surface.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: Colors.surface.border,
      overflow: 'hidden',
    },
    faqHeader: {
      minHeight: 52,
      paddingHorizontal: 14,
      paddingVertical: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    faqQuestion: {
      flex: 1,
      fontSize: 14,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
      lineHeight: 20,
    },
    faqAnswer: {
      paddingHorizontal: 14,
      paddingBottom: 14,
      fontSize: 13,
      lineHeight: 20,
      color: Colors.text.secondary,
    },
  });
