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
}

/**
 * Resolves launch-ring visibility flags from `EXPO_PUBLIC_LAUNCH_RING`.
 * Defaults fail-closed to `'phase1'` so ADR-003 Won't-Have / Later prototypes
 * remain gated unless explicitly unlocked with `'full'`.
 */
export function resolveLaunchRingFlags(
  raw?: string | null
): LaunchRingFlags {
  const normalized = (raw ?? '').trim().toLowerCase();
  if (normalized === 'full') {
    return {
      mode: 'full',
      hardwareShopEnabled: true,
      communityChatEnabled: true,
      marketplacePriceOffersEnabled: true,
      liveWeatherAndSensorsEnabled: true,
      harvestLotCsvExportEnabled: true,
    };
  }
  return {
    mode: 'phase1',
    hardwareShopEnabled: false,
    communityChatEnabled: false,
    marketplacePriceOffersEnabled: false,
    liveWeatherAndSensorsEnabled: false,
    harvestLotCsvExportEnabled: true,
  };
}
