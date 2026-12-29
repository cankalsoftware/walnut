/**
 * Content: Runtime reader for `EXPO_PUBLIC_LAUNCH_RING` delegating to pure domain logic.
 * Functions: getLaunchRingFlags()
 */
import {
  resolveLaunchRingFlags,
  type LaunchRingFlags,
} from '../domain/contracts/launchRing';

export type { LaunchRingFlags };

export function getLaunchRingFlags(): LaunchRingFlags {
  return resolveLaunchRingFlags(process.env.EXPO_PUBLIC_LAUNCH_RING);
}
