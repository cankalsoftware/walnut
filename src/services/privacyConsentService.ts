/**
 * Content: IP-origin jurisdiction detection (TR KVKK vs UK GDPR/PECR) and
 * persistent storage for WalnutIQ cookie & privacy consent preferences.
 * Never persists raw IP addresses — only the resolved 2-letter ISO country code.
 */

import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {
  type JurisdictionSource,
  type PrivacyConsentPreferences,
  type PrivacyJurisdiction,
  inferCountryCodeFromLocale,
  parseStoredConsentRecord,
  resolveJurisdictionFromCountryCode,
} from '../domain/privacy/consentPolicy';

const CONSENT_STORAGE_KEY = 'walnutiq_privacy_consent_v1';
const IP_GEO_TIMEOUT_MS = 4000;

declare const process: { env: Record<string, string | undefined> };

export const PRIVACY_CONTACT_EMAIL =
  process.env.EXPO_PUBLIC_PRIVACY_CONTACT_EMAIL?.trim() || 'privacy@walnutiq.app';

export interface DetectedJurisdictionResult {
  countryCode: string | null;
  jurisdiction: PrivacyJurisdiction;
  source: JurisdictionSource;
}

async function fetchCountryCodeFromUrl(
  url: string,
  timeoutMs: number
): Promise<string | null> {
  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller?.signal,
    });
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as { country?: unknown; country_code?: unknown };
    const candidate =
      typeof data.country === 'string'
        ? data.country
        : typeof data.country_code === 'string'
        ? data.country_code
        : '';
    const code = candidate.trim().toUpperCase();
    return /^[A-Z]{2}$/.test(code) ? code : null;
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Checks IP origin via zero-key HTTPS country-code endpoints with a short timeout
 * so offline orchard launches fail over immediately to device locale.
 */
export async function detectJurisdictionByIpOrigin(
  timeoutMs: number = IP_GEO_TIMEOUT_MS
): Promise<DetectedJurisdictionResult> {
  const endpoints = [
    'https://api.country.is/',
    'https://get.geojs.io/v1/ip/country.json',
  ];

  for (const endpoint of endpoints) {
    const countryCode = await fetchCountryCodeFromUrl(endpoint, timeoutMs);
    if (countryCode) {
      return {
        countryCode,
        jurisdiction: resolveJurisdictionFromCountryCode(countryCode),
        source: 'ip_geo',
      };
    }
  }

  let locale: string | null = null;
  try {
    locale = Intl.DateTimeFormat().resolvedOptions().locale ?? null;
  } catch {
    locale = null;
  }
  const fallbackCountry = inferCountryCodeFromLocale(locale);
  return {
    countryCode: fallbackCountry,
    jurisdiction: resolveJurisdictionFromCountryCode(fallbackCountry),
    source: 'locale_fallback',
  };
}

export async function loadStoredPrivacyConsent(): Promise<PrivacyConsentPreferences | null> {
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage === 'undefined') return null;
      return parseStoredConsentRecord(localStorage.getItem(CONSENT_STORAGE_KEY));
    }
    const raw = await SecureStore.getItemAsync(CONSENT_STORAGE_KEY);
    return parseStoredConsentRecord(raw);
  } catch {
    return null;
  }
}

export async function saveStoredPrivacyConsent(
  prefs: PrivacyConsentPreferences
): Promise<void> {
  const serialized = JSON.stringify(prefs);
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(CONSENT_STORAGE_KEY, serialized);
      }
      return;
    }
    await SecureStore.setItemAsync(CONSENT_STORAGE_KEY, serialized);
  } catch {
    // Do not crash offline sessions if secure storage is temporarily unavailable
  }
}

export async function clearStoredPrivacyConsent(): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(CONSENT_STORAGE_KEY);
      }
      return;
    }
    await SecureStore.deleteItemAsync(CONSENT_STORAGE_KEY);
  } catch {
    // Ignore storage cleanup errors
  }
}
