import { AppState, AppStateStatus, Platform } from 'react-native';
import {
  type ConnectionQuality,
  formatConnectionQualityLabel,
  isStrongConnectionForSync,
  normalizeNetworkInfo,
} from './offlineSyncService';

export type { ConnectionQuality };
export {
  formatConnectionQualityLabel,
  isStrongConnectionForSync,
  normalizeNetworkInfo,
};

interface BrowserNetworkInformation {
  type?: string;
  effectiveType?: string;
  downlink?: number;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

/**
 * Detects current runtime connectivity quality (`wifi` | `5g` | `4g` | `3g` | `2g` | `offline`).
 */
export function detectConnectionQuality(): ConnectionQuality {
  try {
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

    return normalizeNetworkInfo(
      isOnline,
      conn,
      Platform.OS === 'web' ? 'wifi' : '4g'
    );
  } catch {
    return 'unknown';
  }
}

/**
 * Subscribes to online/offline, Network Information API changes, and app foreground focus
 * so queued entries automatically start syncing sequentially when 4G / 5G / Wi-Fi returns.
 */
export function subscribeConnectionQuality(
  onChange: (quality: ConnectionQuality) => void
): () => void {
  const emit = () => {
    onChange(detectConnectionQuality());
  };

  emit();

  const cleanups: Array<() => void> = [];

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
