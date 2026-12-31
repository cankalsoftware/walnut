/**
 * Content: Contact, Support & Data-Protection Complaints modal screen.
 * Uses CRLF-safe `mailto:` generation with Share fallback and optional non-PII diagnostics.
 * Functions: ContactSupportScreen()
 */
import React, { useMemo, useState } from 'react';
import {
  Linking,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppColorPalette } from '../src/theme/colors';
import { useAppTheme } from '../src/providers/ThemeProvider';
import { useWalnutCloud } from '../src/providers/ConvexClerkProvider';
import { safeGoBack } from '../src/utils/safeGoBack';
import { PRIVACY_CONTACT_EMAIL } from '../src/services/privacyConsentService';
import { formatConnectionQualityLabel } from '../src/services/offlineSyncService';
import {
  CONTACT_CATEGORIES,
  type ContactCategoryId,
  buildContactMailtoUrl,
} from '../src/domain/help/helpContent';

export default function ContactSupportScreen() {
  const router = useRouter();
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const { connectionQuality, unsyncedLocalCount } = useWalnutCloud();

  const [categoryId, setCategoryId] =
    useState<ContactCategoryId>('general_support');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [includeDiagnostics, setIncludeDiagnostics] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const selectedCategory =
    CONTACT_CATEGORIES.find((c) => c.id === categoryId) ??
    CONTACT_CATEGORIES[0];

  const shareFormattedInquiry = async () => {
    const lines = [
      `To: ${PRIVACY_CONTACT_EMAIL}`,
      `Category: ${selectedCategory.label}`,
      `Subject: ${subject.trim() || `WalnutIQ Inquiry (${selectedCategory.label})`}`,
      '',
      message.trim() || '(Please describe how we can help.)',
    ];
    if (includeDiagnostics) {
      lines.push('');
      lines.push('--- Non-PII Diagnostics ---');
      lines.push('App Version: 1.0.0');
      lines.push(`Connection: ${formatConnectionQualityLabel(connectionQuality)}`);
      lines.push(`Unsynced Local Records: ${unsyncedLocalCount}`);
    }
    try {
      await Share.share({
        title: `WalnutIQ ${selectedCategory.label}`,
        message: lines.join('\n'),
      });
      setStatusMessage('Inquiry opened in share sheet.');
    } catch {
      setStatusMessage('Share cancelled or unavailable on this device.');
    }
  };

  const handleSendEmail = async () => {
    const mailto = buildContactMailtoUrl({
      recipientEmail: PRIVACY_CONTACT_EMAIL,
      categoryLabel: selectedCategory.label,
      subject,
      message,
      includeDiagnostics,
      appVersion: '1.0.0',
      connectionLabel: formatConnectionQualityLabel(connectionQuality),
      unsyncedLocalCount,
    });
    if (!mailto) {
      setStatusMessage('Support email address is not configured correctly.');
      return;
    }
    try {
      const supported = await Linking.canOpenURL(mailto);
      if (!supported) {
        await shareFormattedInquiry();
        return;
      }
      await Linking.openURL(mailto);
      setStatusMessage('Opened your email app with this inquiry ready to send.');
    } catch {
      await shareFormattedInquiry();
    }
  };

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
            <Text style={styles.title}>Contact, Support & Complaints</Text>
            <Text style={styles.subtitle}>
              Reach the WalnutIQ team for help, offline sync issues, or privacy rights
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Direct Contact Email</Text>
          <TouchableOpacity
            accessibilityRole="link"
            style={styles.emailRow}
            onPress={() => void handleSendEmail()}
          >
            <Ionicons name="mail" size={18} color={Colors.walnutGreen[700]} />
            <Text style={styles.emailText}>{PRIVACY_CONTACT_EMAIL}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Inquiry Type</Text>
          <View style={styles.chipWrap}>
            {CONTACT_CATEGORIES.map((cat) => {
              const active = cat.id === categoryId;
              return (
                <TouchableOpacity
                  key={cat.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setCategoryId(cat.id)}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>Subject</Text>
          <TextInput
            style={styles.input}
            value={subject}
            onChangeText={setSubject}
            placeholder="Brief summary (e.g. Offline sync question)"
            placeholderTextColor={Colors.text.muted}
          />

          <Text style={styles.label}>Message</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={message}
            onChangeText={setMessage}
            multiline
            textAlignVertical="top"
            placeholder="Describe your question, issue, or data-protection request..."
            placeholderTextColor={Colors.text.muted}
          />

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>Attach non-PII diagnostic summary</Text>
              <Text style={styles.switchSub}>
                App version, connection type & unsynced count only — zero personal data
              </Text>
            </View>
            <Switch
              value={includeDiagnostics}
              onValueChange={setIncludeDiagnostics}
              trackColor={{
                false: Colors.surface.border,
                true: Colors.walnutGreen[600],
              }}
            />
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            style={styles.primaryBtn}
            onPress={() => void handleSendEmail()}
          >
            <Ionicons name="send-outline" size={18} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Send via Email App</Text>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            style={styles.secondaryBtn}
            onPress={() => void shareFormattedInquiry()}
          >
            <Ionicons name="share-outline" size={18} color={Colors.walnutGreen[900]} />
            <Text style={styles.secondaryBtnText}>Share / Copy Inquiry</Text>
          </TouchableOpacity>

          {statusMessage && (
            <Text style={styles.statusText}>{statusMessage}</Text>
          )}
        </View>

        <View style={styles.noticeCard}>
          <Text style={styles.noticeTitle}>Data-Protection Complaints Intake</Text>
          <Text style={styles.noticeBody}>
            Use the Data Protection Complaint option above to raise a UK GDPR /
            PECR or Türkiye KVKK (Law No. 6698) inquiry with the data controller.
            You may also review or update your consent choices anytime in Privacy
            & Cookies.
          </Text>
          <TouchableOpacity
            accessibilityRole="link"
            style={styles.noticeLinkBtn}
            onPress={() =>
              router.push({ pathname: '/legal', params: { tab: 'cookies' } })
            }
          >
            <Text style={styles.noticeLinkText}>Manage Privacy & Cookies →</Text>
          </TouchableOpacity>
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
      gap: 12,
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
    card: {
      backgroundColor: Colors.surface.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: Colors.surface.border,
      padding: 14,
      gap: 10,
    },
    label: {
      fontSize: 12,
      fontWeight: '800',
      textTransform: 'uppercase',
      color: Colors.walnutGreen[800],
    },
    emailRow: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: Colors.walnutGreen[50],
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
      borderRadius: 10,
      paddingHorizontal: 12,
    },
    emailText: {
      fontSize: 14,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    chipWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    chip: {
      minHeight: 42,
      paddingHorizontal: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[300],
      backgroundColor: Colors.surface.canvas,
      justifyContent: 'center',
    },
    chipActive: {
      backgroundColor: Colors.walnutGreen[700],
      borderColor: Colors.walnutGreen[800],
    },
    chipText: {
      fontSize: 12,
      fontWeight: '700',
      color: Colors.walnutGreen[900],
    },
    chipTextActive: {
      color: '#FFFFFF',
    },
    input: {
      minHeight: 48,
      backgroundColor: Colors.surface.canvas,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[300],
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 14,
      color: Colors.text.primary,
    },
    textArea: {
      minHeight: 110,
    },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 4,
    },
    switchTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: Colors.walnutGreen[900],
    },
    switchSub: {
      fontSize: 11,
      color: Colors.text.secondary,
      marginTop: 2,
    },
    primaryBtn: {
      minHeight: 48,
      borderRadius: 12,
      backgroundColor: Colors.walnutGreen[700],
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    primaryBtnText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '800',
    },
    secondaryBtn: {
      minHeight: 48,
      borderRadius: 12,
      backgroundColor: Colors.walnutGreen[100],
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    secondaryBtnText: {
      color: Colors.walnutGreen[900],
      fontSize: 14,
      fontWeight: '800',
    },
    statusText: {
      fontSize: 12,
      fontWeight: '700',
      color: Colors.walnutGreen[800],
      textAlign: 'center',
    },
    noticeCard: {
      backgroundColor: Colors.walnutGreen[100],
      borderRadius: 14,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[300],
      padding: 14,
      gap: 6,
    },
    noticeTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    noticeBody: {
      fontSize: 12,
      lineHeight: 18,
      color: Colors.walnutGreen[900],
    },
    noticeLinkBtn: {
      minHeight: 42,
      justifyContent: 'center',
      alignSelf: 'flex-start',
    },
    noticeLinkText: {
      fontSize: 12,
      fontWeight: '800',
      color: Colors.walnutGreen[800],
    },
  });
