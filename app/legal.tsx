import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Switch,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppColorPalette } from '../src/theme/colors';
import { useAppTheme } from '../src/providers/ThemeProvider';
import { safeGoBack } from '../src/utils/safeGoBack';
import {
  type JurisdictionSource,
  type PrivacyJurisdiction,
  createConsentRecord,
  getJurisdictionCopy,
} from '../src/domain/privacy/consentPolicy';
import {
  PRIVACY_CONTACT_EMAIL,
  detectJurisdictionByIpOrigin,
  loadStoredPrivacyConsent,
  saveStoredPrivacyConsent,
} from '../src/services/privacyConsentService';

type LegalTab = 'privacy' | 'cookies' | 'terms' | 'gdpr';

function isLegalTab(value: unknown): value is LegalTab {
  return (
    value === 'privacy' ||
    value === 'cookies' ||
    value === 'terms' ||
    value === 'gdpr'
  );
}

export default function LegalAndSafetyScreen() {
  const router = useRouter();
  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>();
  const requestedTab = Array.isArray(tabParam) ? tabParam[0] : tabParam;
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const [tab, setTab] = useState<LegalTab>(() =>
    isLegalTab(requestedTab) ? requestedTab : 'privacy'
  );
  const [jurisdiction, setJurisdiction] = useState<PrivacyJurisdiction>('UK_GDPR');
  const [source, setSource] = useState<JurisdictionSource>('locale_fallback');
  const [countryCode, setCountryCode] = useState<string | null>(null);
  const [analyticsTelemetry, setAnalyticsTelemetry] = useState(false);
  const [orchardLocationCalibration, setOrchardLocationCalibration] =
    useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  useEffect(() => {
    if (isLegalTab(requestedTab)) {
      setTab(requestedTab);
    }
  }, [requestedTab]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const stored = await loadStoredPrivacyConsent();
      if (cancelled) return;
      if (stored) {
        setJurisdiction(stored.jurisdiction);
        setSource(stored.source);
        setCountryCode(stored.countryCode);
        setAnalyticsTelemetry(stored.analyticsTelemetry);
        setOrchardLocationCalibration(stored.orchardLocationCalibration);
        return;
      }
      const detected = await detectJurisdictionByIpOrigin();
      if (cancelled) return;
      setJurisdiction(detected.jurisdiction);
      setSource(detected.source);
      setCountryCode(detected.countryCode);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const copy = getJurisdictionCopy(jurisdiction);

  const persistConsent = async (overrides?: {
    analyticsTelemetry?: boolean;
    orchardLocationCalibration?: boolean;
  }) => {
    const nextAnalytics = overrides?.analyticsTelemetry ?? analyticsTelemetry;
    const nextLocation =
      overrides?.orchardLocationCalibration ?? orchardLocationCalibration;
    setAnalyticsTelemetry(nextAnalytics);
    setOrchardLocationCalibration(nextLocation);
    const record = createConsentRecord({
      jurisdiction,
      source,
      countryCode,
      analyticsTelemetry: nextAnalytics,
      orchardLocationCalibration: nextLocation,
    });
    await saveStoredPrivacyConsent(record);
    setSavedBanner(
      jurisdiction === 'TR_KVKK'
        ? 'KVKK çerez ve veri tercihleriniz kaydedildi.'
        : 'Your UK GDPR & PECR privacy preferences have been saved.'
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => safeGoBack(router)}
          >
            <Ionicons
              name="arrow-back"
              size={18}
              color={Colors.walnutGreen[900]}
            />
            <Text style={styles.backBtnText}>Back</Text>
          </TouchableOpacity>
          <View style={styles.regionRow}>
            <TouchableOpacity
              accessibilityRole="button"
              style={[
                styles.regionChip,
                jurisdiction === 'TR_KVKK' && styles.regionChipActive,
              ]}
              onPress={() => {
                setJurisdiction('TR_KVKK');
                setSource('user_override');
                setCountryCode('TR');
                setSavedBanner(null);
              }}
            >
              <Text
                style={[
                  styles.regionChipText,
                  jurisdiction === 'TR_KVKK' && styles.regionChipTextActive,
                ]}
              >
                TR • KVKK
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              style={[
                styles.regionChip,
                jurisdiction === 'UK_GDPR' && styles.regionChipActive,
              ]}
              onPress={() => {
                setJurisdiction('UK_GDPR');
                setSource('user_override');
                setCountryCode('GB');
                setSavedBanner(null);
              }}
            >
              <Text
                style={[
                  styles.regionChipText,
                  jurisdiction === 'UK_GDPR' && styles.regionChipTextActive,
                ]}
              >
                UK • GDPR
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.title}>
          {jurisdiction === 'TR_KVKK'
            ? 'Gizlilik, KVKK (6698) ve Veri Güvenliği'
            : 'Privacy, UK GDPR & Data Safety'}
        </Text>
        <Text style={styles.subtitle}>
          {copy.regionLabel} • Controller: WalnutIQ ({PRIVACY_CONTACT_EMAIL})
        </Text>

        <View style={styles.tabsRow}>
          {(
            [
              { id: 'privacy', label: jurisdiction === 'TR_KVKK' ? 'Aydınlatma' : 'Privacy' },
              { id: 'cookies', label: jurisdiction === 'TR_KVKK' ? 'Çerez & Rıza' : 'Cookies' },
              { id: 'terms', label: jurisdiction === 'TR_KVKK' ? 'Koşullar' : 'Terms' },
              { id: 'gdpr', label: jurisdiction === 'TR_KVKK' ? 'KVKK & Sil' : 'GDPR & Delete' },
            ] as const
          ).map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.tabChip, tab === item.id && styles.tabChipActive]}
              onPress={() => setTab(item.id)}
            >
              <Text
                style={[
                  styles.tabChipText,
                  tab === item.id && styles.tabChipTextActive,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.card}>
          {tab === 'privacy' && (
            <>
              <Text style={styles.cardTitle}>
                {jurisdiction === 'TR_KVKK'
                  ? '1. KVKK Aydınlatma Metni ve Veri İşleme'
                  : '1. Privacy Policy & Data Processing'}
              </Text>
              <Text style={styles.bodyText}>
                Effective Date: December 2026{'\n'}
                Data Controller: WalnutIQ ({PRIVACY_CONTACT_EMAIL}){'\n'}
                Jurisdiction Mode: {copy.regionLabel} ({source === 'ip_geo' ? 'IP detected' : source === 'user_override' ? 'selected manually' : 'locale fallback'}){'\n\n'}
                <Text style={styles.bold}>A. Data We Collect & Why{'\n'}</Text>
                • Identity & Auth (Clerk): Name, email address, and Clerk User
                ID when you sign in (Contract Performance — GDPR Art. 6(1)(b) / KVKK m.5/2-c).{'\n'}
                • Field & Orchard Location Data: Approximate/precise field
                location used for local weather, frost warnings, and chill-hour
                tracking (Explicit Consent / Açık Rıza — default OFF).{'\n'}
                • Orchard & Sensor Records: Tree counts, varieties, care logs,
                and sensor snapshots.{'\n'}
                • Camera Frames: Processed locally on-device; only uploaded if
                you choose to share a card or listing photo.{'\n\n'}
                <Text style={styles.bold}>B. Storage, Security & Retention{'\n'}</Text>
                • Encryption: TLS/HTTPS/WSS in transit; SecureStore tokens on iOS/Android.{'\n'}
                • Local SQLite & 14-Day Retention: Offline records stay in
                `walnutiq_cache.db`. Once synced to Convex Cloud, local synced
                copies are purged after 14 days. Unsynced records remain on
                device until synced.{'\n'}
                • IP Origin Check: {copy.ipNotice}
              </Text>
            </>
          )}

          {tab === 'cookies' && (
            <>
              <Text style={styles.cardTitle}>2. {copy.title}</Text>
              <Text style={styles.bodyText}>{copy.summary}</Text>

              <View style={styles.consentRow}>
                <View style={styles.consentText}>
                  <Text style={styles.consentTitle}>
                    {copy.strictlyNecessaryLabel}
                  </Text>
                  <Text style={styles.consentDesc}>
                    {copy.strictlyNecessaryDesc}
                  </Text>
                </View>
                <Switch value disabled />
              </View>

              <View style={styles.consentRow}>
                <View style={styles.consentText}>
                  <Text style={styles.consentTitle}>{copy.analyticsLabel}</Text>
                  <Text style={styles.consentDesc}>{copy.analyticsDesc}</Text>
                </View>
                <Switch
                  value={analyticsTelemetry}
                  onValueChange={setAnalyticsTelemetry}
                />
              </View>

              <View style={styles.consentRow}>
                <View style={styles.consentText}>
                  <Text style={styles.consentTitle}>{copy.locationLabel}</Text>
                  <Text style={styles.consentDesc}>{copy.locationDesc}</Text>
                </View>
                <Switch
                  value={orchardLocationCalibration}
                  onValueChange={setOrchardLocationCalibration}
                />
              </View>

              {savedBanner && (
                <View style={styles.savedBox}>
                  <Text style={styles.savedBoxText}>{savedBanner}</Text>
                </View>
              )}

              <View style={styles.consentBtnRow}>
                <TouchableOpacity
                  style={styles.consentSecondaryBtn}
                  onPress={() =>
                    void persistConsent({
                      analyticsTelemetry: false,
                      orchardLocationCalibration: false,
                    })
                  }
                >
                  <Text style={styles.consentSecondaryText}>
                    {copy.rejectOptionalLabel}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.consentSecondaryBtn}
                  onPress={() => void persistConsent()}
                >
                  <Text style={styles.consentSecondaryText}>
                    {copy.saveChoicesLabel}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.consentPrimaryBtn}
                  onPress={() =>
                    void persistConsent({
                      analyticsTelemetry: true,
                      orchardLocationCalibration: true,
                    })
                  }
                >
                  <Text style={styles.consentPrimaryText}>
                    {copy.acceptAllLabel}
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.footnote}>{copy.ipNotice}</Text>
            </>
          )}

          {tab === 'terms' && (
            <>
              <Text style={styles.cardTitle}>3. Terms & Conditions</Text>
              <Text style={styles.bodyText}>
                • Agronomic Guidance Disclaimer: Watering intervals, NPK/Zinc
                feeding windows, frost alerts, and AI calibration estimates are
                decision-support guidance. Always verify against physical
                orchard conditions before applying treatments.{'\n\n'}
                • Account Security: You are responsible for safeguarding your
                Google, Phone, or Email login credentials.{'\n\n'}
                • Hardware Shop Orders: Sensor and irrigation switch orders are
                subject to stock availability and confirmation.{'\n\n'}
                • Statutory Rights: These terms do not limit mandatory rights
                under UK GDPR / PECR or Turkey Law No. 6698 (KVKK).
              </Text>
            </>
          )}

          {tab === 'gdpr' && (
            <>
              <Text style={styles.cardTitle}>4. {copy.rightsHeading}</Text>
              <Text style={styles.bodyText}>
                {copy.rightsBullets.map((b) => `• ${b}`).join('\n')}
                {'\n\n'}
                {copy.authorityNotice}
                {'\n\n'}
                <Text style={styles.bold}>How to Delete Your Account & Data:{'\n'}</Text>
                1. Instant In-App Deletion: Open Account → Tap "Delete Account &
                Data" to erase your Clerk profile, local SQLite cache, single-owner
                orchard/marketplace records, uploaded photo blobs, and scrub PII
                on two-party trade threads.{'\n'}
                2. Anti-Fraud Dispute Archive Notice: Policy-removed marketplace
                trust disputes keep only an anonymized phone hash for 90 days to
                prevent ban evasion, with all comments and personal identifiers scrubbed.{'\n'}
                3. Email Request: Write to {PRIVACY_CONTACT_EMAIL} with subject
                "Delete WalnutIQ Account".
              </Text>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (Colors: AppColorPalette) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: Colors.walnutGreen[50] },
    container: { flex: 1 },
    content: { padding: 16, paddingBottom: 40 },
    topRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
      gap: 8,
    },
    backBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.surface.card,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
      gap: 6,
    },
    backBtnText: {
      fontSize: 12,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    regionRow: {
      flexDirection: 'row',
      gap: 6,
    },
    regionChip: {
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderRadius: 8,
      backgroundColor: Colors.surface.card,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
    },
    regionChipActive: {
      backgroundColor: Colors.walnutGreen[700],
      borderColor: Colors.walnutGreen[800],
    },
    regionChipText: {
      fontSize: 11,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    regionChipTextActive: {
      color: '#FFFFFF',
    },
    title: {
      fontSize: 22,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    subtitle: {
      fontSize: 12,
      color: Colors.text.secondary,
      marginTop: 2,
      marginBottom: 14,
    },
    tabsRow: {
      flexDirection: 'row',
      gap: 6,
      marginBottom: 14,
    },
    tabChip: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: Colors.surface.card,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
      alignItems: 'center',
    },
    tabChipActive: {
      backgroundColor: Colors.walnutGreen[700],
      borderColor: Colors.walnutGreen[800],
    },
    tabChipText: {
      fontSize: 11,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    tabChipTextActive: {
      color: '#FFFFFF',
    },
    card: {
      backgroundColor: Colors.surface.card,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
      marginBottom: 10,
    },
    bold: {
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    bodyText: {
      fontSize: 13,
      lineHeight: 20,
      color: Colors.text.secondary,
    },
    consentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      paddingVertical: 12,
      marginTop: 8,
      borderTopWidth: 1,
      borderColor: Colors.walnutGreen[100],
    },
    consentText: {
      flex: 1,
    },
    consentTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    consentDesc: {
      fontSize: 12,
      lineHeight: 17,
      color: Colors.text.secondary,
      marginTop: 2,
    },
    savedBox: {
      backgroundColor: Colors.walnutGreen[100],
      borderRadius: 10,
      padding: 10,
      marginTop: 10,
    },
    savedBoxText: {
      fontSize: 12,
      fontWeight: '700',
      color: Colors.walnutGreen[900],
    },
    consentBtnRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 14,
    },
    consentSecondaryBtn: {
      flex: 1,
      minHeight: 48,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[700],
      backgroundColor: Colors.walnutGreen[50],
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 6,
    },
    consentSecondaryText: {
      fontSize: 11,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
      textAlign: 'center',
    },
    consentPrimaryBtn: {
      flex: 1,
      minHeight: 48,
      borderRadius: 10,
      backgroundColor: Colors.walnutGreen[700],
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 6,
    },
    consentPrimaryText: {
      fontSize: 11,
      fontWeight: '800',
      color: '#FFFFFF',
      textAlign: 'center',
    },
    footnote: {
      fontSize: 11,
      color: Colors.text.muted,
      marginTop: 10,
      fontStyle: 'italic',
    },
  });
