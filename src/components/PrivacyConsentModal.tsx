/**
 * Content: IP-origin geo-aware cookie & privacy consent bottom-sheet modal.
 * Automatically presents Turkish KVKK (6698) controls for TR IPs or UK GDPR/PECR
 * controls for UK and default IPs, with equal-prominence opt-in actions.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppColorPalette } from '../theme/colors';
import { useAppTheme } from '../providers/ThemeProvider';
import {
  type JurisdictionSource,
  type PrivacyJurisdiction,
  createConsentRecord,
  getJurisdictionCopy,
} from '../domain/privacy/consentPolicy';
import {
  detectJurisdictionByIpOrigin,
  loadStoredPrivacyConsent,
  saveStoredPrivacyConsent,
} from '../services/privacyConsentService';

export function PrivacyConsentModal() {
  const router = useRouter();
  const { colors: Colors } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors), [Colors]);

  const [visible, setVisible] = useState(false);
  const [jurisdiction, setJurisdiction] = useState<PrivacyJurisdiction>('UK_GDPR');
  const [source, setSource] = useState<JurisdictionSource>('locale_fallback');
  const [countryCode, setCountryCode] = useState<string | null>(null);
  const [analyticsTelemetry, setAnalyticsTelemetry] = useState(false);
  const [orchardLocationCalibration, setOrchardLocationCalibration] =
    useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const existing = await loadStoredPrivacyConsent();
      if (cancelled || existing) return;

      const detected = await detectJurisdictionByIpOrigin();
      if (cancelled) return;
      setJurisdiction(detected.jurisdiction);
      setSource(detected.source);
      setCountryCode(detected.countryCode);
      setVisible(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const copy = getJurisdictionCopy(jurisdiction);

  const handleSave = async (overrides?: {
    analyticsTelemetry?: boolean;
    orchardLocationCalibration?: boolean;
  }) => {
    const nextAnalytics = overrides?.analyticsTelemetry ?? analyticsTelemetry;
    const nextLocation =
      overrides?.orchardLocationCalibration ?? orchardLocationCalibration;
    const record = createConsentRecord({
      jurisdiction,
      source,
      countryCode,
      analyticsTelemetry: nextAnalytics,
      orchardLocationCalibration: nextLocation,
    });
    await saveStoredPrivacyConsent(record);
    setVisible(false);
  };

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => void handleSave({ analyticsTelemetry: false, orchardLocationCalibration: false })}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.headerRow}>
            <View style={styles.badge}>
              <Ionicons
                name="shield-checkmark"
                size={14}
                color={Colors.walnutGreen[900]}
              />
              <Text style={styles.badgeText}>{copy.badge}</Text>
            </View>
            <View style={styles.regionToggleRow}>
              <TouchableOpacity
                accessibilityRole="button"
                style={[
                  styles.regionBtn,
                  jurisdiction === 'TR_KVKK' && styles.regionBtnActive,
                ]}
                onPress={() => {
                  setJurisdiction('TR_KVKK');
                  setSource('user_override');
                  setCountryCode('TR');
                }}
              >
                <Text
                  style={[
                    styles.regionBtnText,
                    jurisdiction === 'TR_KVKK' && styles.regionBtnTextActive,
                  ]}
                >
                  TR
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                style={[
                  styles.regionBtn,
                  jurisdiction === 'UK_GDPR' && styles.regionBtnActive,
                ]}
                onPress={() => {
                  setJurisdiction('UK_GDPR');
                  setSource('user_override');
                  setCountryCode('GB');
                }}
              >
                <Text
                  style={[
                    styles.regionBtnText,
                    jurisdiction === 'UK_GDPR' && styles.regionBtnTextActive,
                  ]}
                >
                  UK
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.title}>{copy.title}</Text>
            <Text style={styles.summary}>{copy.summary}</Text>

            <View style={styles.optionRow}>
              <View style={styles.optionText}>
                <Text style={styles.optionTitle}>
                  {copy.strictlyNecessaryLabel}
                </Text>
                <Text style={styles.optionDesc}>
                  {copy.strictlyNecessaryDesc}
                </Text>
              </View>
              <Switch value disabled />
            </View>

            <View style={styles.optionRow}>
              <View style={styles.optionText}>
                <Text style={styles.optionTitle}>{copy.analyticsLabel}</Text>
                <Text style={styles.optionDesc}>{copy.analyticsDesc}</Text>
              </View>
              <Switch
                value={analyticsTelemetry}
                onValueChange={setAnalyticsTelemetry}
              />
            </View>

            <View style={styles.optionRow}>
              <View style={styles.optionText}>
                <Text style={styles.optionTitle}>{copy.locationLabel}</Text>
                <Text style={styles.optionDesc}>{copy.locationDesc}</Text>
              </View>
              <Switch
                value={orchardLocationCalibration}
                onValueChange={setOrchardLocationCalibration}
              />
            </View>

            <Text style={styles.ipNotice}>{copy.ipNotice}</Text>

            <TouchableOpacity
              accessibilityRole="link"
              style={styles.policyLink}
              onPress={() => {
                setVisible(false);
                router.push({ pathname: '/legal', params: { tab: 'cookies' } });
              }}
            >
              <Text style={styles.policyLinkText}>{copy.policyLinkLabel}</Text>
              <Ionicons
                name="open-outline"
                size={14}
                color={Colors.walnutGreen[800]}
              />
            </TouchableOpacity>
          </ScrollView>

          <View style={styles.actionsRow}>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.secondaryBtn}
              onPress={() =>
                void handleSave({
                  analyticsTelemetry: false,
                  orchardLocationCalibration: false,
                })
              }
            >
              <Text style={styles.secondaryBtnText}>
                {copy.rejectOptionalLabel}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.secondaryBtn}
              onPress={() => void handleSave()}
            >
              <Text style={styles.secondaryBtnText}>
                {copy.saveChoicesLabel}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.primaryBtn}
              onPress={() =>
                void handleSave({
                  analyticsTelemetry: true,
                  orchardLocationCalibration: true,
                })
              }
            >
              <Text style={styles.primaryBtnText}>{copy.acceptAllLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (Colors: AppColorPalette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: 'rgba(0,0,0,0.45)',
    },
    sheet: {
      maxHeight: '86%',
      backgroundColor: Colors.surface.card,
      borderTopLeftRadius: 22,
      borderTopRightRadius: 22,
      paddingHorizontal: 16,
      paddingTop: 14,
      paddingBottom: 20,
      borderTopWidth: 1,
      borderColor: Colors.walnutGreen[200],
    },
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10,
    },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: Colors.walnutGreen[100],
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
    },
    badgeText: {
      fontSize: 11,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    regionToggleRow: {
      flexDirection: 'row',
      gap: 6,
    },
    regionBtn: {
      minWidth: 44,
      minHeight: 34,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[200],
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: Colors.walnutGreen[50],
    },
    regionBtnActive: {
      backgroundColor: Colors.walnutGreen[700],
      borderColor: Colors.walnutGreen[800],
    },
    regionBtnText: {
      fontSize: 12,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    regionBtnTextActive: {
      color: '#FFFFFF',
    },
    scroll: {
      flexGrow: 0,
    },
    scrollContent: {
      paddingBottom: 8,
    },
    title: {
      fontSize: 18,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
      marginBottom: 6,
    },
    summary: {
      fontSize: 12,
      lineHeight: 18,
      color: Colors.text.secondary,
      marginBottom: 12,
    },
    optionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      paddingVertical: 10,
      borderTopWidth: 1,
      borderColor: Colors.walnutGreen[100],
    },
    optionText: {
      flex: 1,
    },
    optionTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
    },
    optionDesc: {
      fontSize: 11,
      lineHeight: 16,
      color: Colors.text.secondary,
      marginTop: 2,
    },
    ipNotice: {
      fontSize: 11,
      color: Colors.text.muted,
      marginTop: 10,
      fontStyle: 'italic',
    },
    policyLink: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      marginTop: 10,
      marginBottom: 6,
    },
    policyLinkText: {
      fontSize: 12,
      fontWeight: '800',
      color: Colors.walnutGreen[800],
    },
    actionsRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 12,
    },
    secondaryBtn: {
      flex: 1,
      minHeight: 48,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: Colors.walnutGreen[700],
      backgroundColor: Colors.walnutGreen[50],
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 6,
    },
    secondaryBtnText: {
      fontSize: 11,
      fontWeight: '800',
      color: Colors.walnutGreen[900],
      textAlign: 'center',
    },
    primaryBtn: {
      flex: 1,
      minHeight: 48,
      borderRadius: 12,
      backgroundColor: Colors.walnutGreen[700],
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 6,
    },
    primaryBtnText: {
      fontSize: 11,
      fontWeight: '800',
      color: '#FFFFFF',
      textAlign: 'center',
    },
  });
