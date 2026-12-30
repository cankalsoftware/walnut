/**
 * Content: Pure ADR-003 / ADR-004 Phase 1 Launch-Ring feature-flag resolver.
 * Zero runtime, UI, or platform imports (enforced by dependency-cruiser).
 * Functions: resolveLaunchRingFlags(raw)
 */

export type LaunchRingMode = 'phase1' | 'full';

export interface LaunchRingFlags {
  mode: LaunchRingMode;
  hardwareShopEnabled: boolean;
  communityChatEnabled: boolean;
  marketplacePriceOffersEnabled: boolean;
  liveWeatherAndSensorsEnabled: boolean;
  harvestLotCsvExportEnabled: boolean;
  cloudSyncEnabled: boolean;
}

const DISABLED_FLAG_VALUES = new Set(['false', '0', 'off', 'disabled']);

/**
 * Resolves launch-ring visibility flags from `EXPO_PUBLIC_LAUNCH_RING` and the
 * `FEATURE_CLOUD_SYNC_ENABLED` kill switch.
 * Defaults fail-closed to `'phase1'` so ADR-003 Won't-Have / Later prototypes
 * remain gated unless explicitly unlocked with `'full'`, while `cloudSyncEnabled`
 * defaults to `true` unless explicitly disabled.
 */
export function resolveLaunchRingFlags(
  raw?: string | null,
  rawCloudSyncEnabled?: string | null
): LaunchRingFlags {
  const normalized = (raw ?? '').trim().toLowerCase();
  const cloudSyncDisabled = DISABLED_FLAG_VALUES.has(
    (rawCloudSyncEnabled ?? '').trim().toLowerCase()
  );
  const cloudSyncEnabled = !cloudSyncDisabled;

  if (normalized === 'full') {
    return {
      mode: 'full',
      hardwareShopEnabled: true,
      communityChatEnabled: true,
      marketplacePriceOffersEnabled: true,
      liveWeatherAndSensorsEnabled: true,
      harvestLotCsvExportEnabled: true,
      cloudSyncEnabled,
    };
  }
  return {
    mode: 'phase1',
    hardwareShopEnabled: false,
    communityChatEnabled: false,
    marketplacePriceOffersEnabled: false,
    liveWeatherAndSensorsEnabled: false,
    harvestLotCsvExportEnabled: true,
    cloudSyncEnabled,
  };
}
