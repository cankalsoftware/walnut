/**
 * Content: Persists per-user first-login completion flag for the animated onboarding tour.
 * Mirrors `privacyConsentService.ts` using SecureStore on native and localStorage on web.
 * Functions: hasCompletedOnboardingTour(userKey), markOnboardingTourCompleted(userKey)
 */
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { sanitizeUserStorageSuffix } from '../domain/help/helpContent';

const KEY_PREFIX = 'walnutiq_onboarding_seen_v1_';

function buildKey(userKey: string): string {
  return `${KEY_PREFIX}${sanitizeUserStorageSuffix(userKey)}`;
}

export async function hasCompletedOnboardingTour(
  userKey: string
): Promise<boolean> {
  const key = buildKey(userKey);
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage === 'undefined') return false;
      return localStorage.getItem(key) === '1';
    }
    const raw = await SecureStore.getItemAsync(key);
    return raw === '1';
  } catch {
    return false;
  }
}

export async function markOnboardingTourCompleted(
  userKey: string
): Promise<void> {
  const key = buildKey(userKey);
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, '1');
      }
      return;
    }
    await SecureStore.setItemAsync(key, '1');
  } catch {
    // Ignore storage failures so offline sessions continue smoothly
  }
}
