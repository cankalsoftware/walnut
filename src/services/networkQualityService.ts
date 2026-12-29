import { AppState, AppStateStatus, Platform } from 'react-native';
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import {
  type ConnectionQuality,
  formatConnectionQualityLabel,
  isStrongConnectionForSync,
  mapNetInfoStateToConnectionQuality,
  type NetInfoStateLike,
  normalizeNetworkInfo,
} from './offlineSyncService';

export type { ConnectionQuality };
export {
  formatConnectionQualityLabel,
  isStrongConnectionForSync,
  mapNetInfoStateToConnectionQuality,
  normalizeNetworkInfo,
};

interface BrowserNetworkInformation {
  type?: string;
  effectiveType?: string;
  downlink?: number;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

let latestNativeQuality: ConnectionQuality | null = null;

function adaptNetInfoState(state: NetInfoState): NetInfoStateLike {
  return {
    type: state.type,
    isConnected: state.isConnected,
    isInternetReachable: state.isInternetReachable,
    details:
      state.type === 'cellular'
        ? { cellularGeneration: state.details?.cellularGeneration ?? null }
        : null,
  };
}

/**
 * Detects current runtime connectivity quality (`wifi` | `5g` | `4g` | `3g` | `2g` | `offline` | `unknown`).
 * On native platforms uses `@react-native-community/netinfo` and fails closed to `'unknown'` until
 * the OS reports live state (never assumes `'4g'`).
 */
export function detectConnectionQuality(): ConnectionQuality {
  try {
    if (Platform.OS !== 'web') {
      if (latestNativeQuality === null) {
        void NetInfo.fetch()
          .then((state) => {
            latestNativeQuality = mapNetInfoStateToConnectionQuality(
              adaptNetInfoState(state)
            );
          })
          .catch(() => {
            // Keep fail-closed 'unknown' until OS listener reports state
          });
        return 'unknown';
      }
      return latestNativeQuality;
    }

    const nav = typeof navigator !== 'undefined' ? navigator : undefined;
    const isOnline =
      nav && typeof nav.onLine === 'boolean' ? nav.onLine : true;
    const conn = nav
      ? ((nav as unknown as {
          connection?: BrowserNetworkInformation;
          mozConnection?: BrowserNetworkInformation;
          webkitConnection?: BrowserNetworkInformation;
        }).connection ??
        (nav as unknown as { mozConnection?: BrowserNetworkInformation })
          .mozConnection ??
        (nav as unknown as { webkitConnection?: BrowserNetworkInformation })
          .webkitConnection)
      : undefined;

    return normalizeNetworkInfo(isOnline, conn, 'wifi');
  } catch {
    return 'unknown';
  }
}

/**
 * Subscribes to OS NetInfo (native), Network Information API (web), and app foreground focus
 * so queued entries automatically start syncing sequentially when 4G / 5G / Wi-Fi returns.
 */
export function subscribeConnectionQuality(
  onChange: (quality: ConnectionQuality) => void
): () => void {
  const cleanups: Array<() => void> = [];

  if (Platform.OS !== 'web') {
    const refreshNative = () => {
      void NetInfo.fetch()
        .then((state) => {
          latestNativeQuality = mapNetInfoStateToConnectionQuality(
            adaptNetInfoState(state)
          );
          onChange(latestNativeQuality);
        })
        .catch(() => {
          onChange('unknown');
        });
    };

    const unsubscribeNetInfo = NetInfo.addEventListener((state) => {
      latestNativeQuality = mapNetInfoStateToConnectionQuality(
        adaptNetInfoState(state)
      );
      onChange(latestNativeQuality);
    });
    cleanups.push(unsubscribeNetInfo);
    refreshNative();

    const appStateSub = AppState.addEventListener(
      'change',
      (state: AppStateStatus) => {
        if (state === 'active') {
          refreshNative();
        }
      }
    );
    cleanups.push(() => appStateSub.remove());

    return () => {
      for (const fn of cleanups) {
        fn();
      }
    };
  }

  const emit = () => {
    onChange(detectConnectionQuality());
  };

  emit();

  if (
    typeof window !== 'undefined' &&
    typeof window.addEventListener === 'function'
  ) {
    window.addEventListener('online', emit);
    window.addEventListener('offline', emit);
    cleanups.push(() => {
      window.removeEventListener('online', emit);
      window.removeEventListener('offline', emit);
    });
  }

  if (typeof navigator !== 'undefined') {
    const conn = (navigator as unknown as { connection?: BrowserNetworkInformation })
      .connection;
    if (conn?.addEventListener && conn.removeEventListener) {
      conn.addEventListener('change', emit);
      cleanups.push(() => {
        conn.removeEventListener?.('change', emit);
      });
    }
  }

  const appStateSub = AppState.addEventListener(
    'change',
    (state: AppStateStatus) => {
      if (state === 'active') {
        emit();
      }
    }
  );
  cleanups.push(() => appStateSub.remove());

  return () => {
    for (const fn of cleanups) {
      fn();
    }
  };
}
