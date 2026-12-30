/**
 * Content: Pure end-user Help FAQ, Animated Onboarding Guide slides, Contact categories,
 * SecureStore key sanitization, and safe mailto URL builder.
 * Zero runtime, UI, or platform imports (enforced by dependency-cruiser).
 * Functions: sanitizeUserStorageSuffix(raw), buildContactMailtoUrl(params)
 */

export interface HelpFaqItem {
  id: string;
  question: string;
  answer: string;
}

export const HELP_FAQ_ITEMS: HelpFaqItem[] = [
  {
    id: 'offline-storage',
    question: 'Does WalnutIQ work in orchards with no cell signal?',
    answer:
      'Yes. When you have no Wi-Fi, 4G, or 5G connection, every field update, care log, and harvest batch is saved safely on your device in local SQLite storage. There is no artificial row limit — you can keep working as long as your phone has free storage space.',
  },
  {
    id: 'fifo-sync-delete',
    question: 'How does syncing work and when is local data cleared?',
    answer:
      'Once strong signal (Wi-Fi, 4G, or 5G) returns, WalnutIQ uploads queued records strictly one by one in date order (oldest entry first, FIFO). Each local record is removed only after the cloud database approves and confirms the upload. Failed or paused records stay safely on your phone.',
  },
  {
    id: 'five-day-warning',
    question: 'Why did I see a 5-day unsynced local data warning pop-up?',
    answer:
      'To protect you from losing harvest records if your phone is lost or damaged, WalnutIQ warns you whenever any unsynced entry has stayed on your device for 5 days or more. Connect to Wi-Fi, 4G, or 5G and tap Sync Now — avoid uninstalling the app or clearing app storage until synced.',
  },
  {
    id: 'cloud-csv-export',
    question: 'How do I export Harvest Lots CSV (EP-05)?',
    answer:
      'Go to Setup & Data (Orchard Settings) and tap Export Harvest Lots CSV. To keep totals consistent and never mix local and cloud records, WalnutIQ uploads all queued local entries first and then exports strictly from the cloud database.',
  },
  {
    id: 'calibration-camera',
    question: 'Why does the camera scanner show a CALIBRATION preview?',
    answer:
      'On-device computer-vision model weights are still completing validation before production release. While marked CALIBRATION, detections are preview estimates — always use the manual count override controls to record final orchard figures.',
  },
  {
    id: 'free-offline-maps',
    question: 'Do orchard maps cost money or require an API key?',
    answer:
      'No. WalnutIQ uses free zero-key map providers (Esri Satellite, OpenFreeMap, OpenStreetMap, OpenTopoMap). You can optionally cache up to 18 offline map tiles per orchard block for dead-zone field navigation.',
  },
  {
    id: 'privacy-complaints',
    question: 'How is my privacy protected and how do I report a data complaint?',
    answer:
      'WalnutIQ applies geo-aware TR KVKK (6698) and UK GDPR / PECR consent controls, stores zero raw IP addresses, snaps public listing pins to ~4 km, and strips JPEG EXIF/GPS metadata before photo uploads. Open Contact & Support from Setup to send a data-protection complaint or account-deletion inquiry.',
  },
];

export type OnboardingPreviewType = 'orchard' | 'care' | 'sync' | 'camera_csv';

export interface OnboardingSlide {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  bullets: string[];
  previewType: OnboardingPreviewType;
  tip: string;
}

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    id: 'slide-orchard',
    stepNumber: 1,
    title: 'Map Your Orchard Offline',
    subtitle: 'Free satellite maps & dead-zone field blocks',
    bullets: [
      'Create orchard blocks with variety, tree count, and planting year.',
      'Use free zero-key maps and save up to 18 offline tiles per field.',
      'All field edits stay safe locally when cell reception drops.',
    ],
    previewType: 'orchard',
    tip: 'Tap the ? icon on any screen for quick contextual instructions.',
  },
  {
    id: 'slide-care',
    stepNumber: 2,
    title: 'Follow Your Seasonal Care Plan',
    subtitle: 'Live countdowns across pruning, feeding & irrigation',
    bullets: [
      'Check top cycle banners for your next due winter, spring, or summer task.',
      'Log completed care actions directly in the field — even with gloves on.',
      'All buttons meet 48–56 dp outdoor touch-target sizing.',
    ],
    previewType: 'care',
    tip: 'Open Care Plan anytime to review upcoming tasks and visual guides.',
  },
  {
    id: 'slide-sync',
    stepNumber: 3,
    title: 'FIFO Sync & 5-Day Safety Warning',
    subtitle: 'Oldest entry syncs first, cleared after cloud approval',
    bullets: [
      'Offline records queue chronologically in local SQLite (FIFO order).',
      'Each record is deleted locally only after the cloud confirms upload.',
      'If data stays unsynced for 5+ days, a warning pop-up reminds you to sync.',
    ],
    previewType: 'sync',
    tip: 'Connect to Wi-Fi, 4G, or 5G regularly to keep your cloud backup current.',
  },
  {
    id: 'slide-camera-csv',
    stepNumber: 4,
    title: 'Camera Preview, CSV Export & Support',
    subtitle: 'Honest estimates & authoritative cloud exports',
    bullets: [
      'While AI weights show CALIBRATION, verify counts with the manual stepper.',
      'Export Harvest Lots CSV pulls strictly from the cloud after syncing all local rows.',
      'Replay this guide or contact support anytime from Setup & Data.',
    ],
    previewType: 'camera_csv',
    tip: 'Open Setup -> Help & FAQ or Contact whenever you need assistance.',
  },
];

export type ContactCategoryId =
  | 'general_support'
  | 'offline_sync'
  | 'bug_report'
  | 'data_complaint';

export interface ContactCategory {
  id: ContactCategoryId;
  label: string;
}

export const CONTACT_CATEGORIES: ContactCategory[] = [
  { id: 'general_support', label: 'General Support' },
  { id: 'offline_sync', label: 'Offline Sync / Data' },
  { id: 'bug_report', label: 'Bug Report' },
  { id: 'data_complaint', label: 'Data Protection Complaint' },
];

const SAFE_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sanitizes a user identifier for safe use as an `expo-secure-store` key suffix.
 */
export function sanitizeUserStorageSuffix(raw: string): string {
  const cleaned = (raw ?? '')
    .trim()
    .replace(/[^A-Za-z0-9._-]/g, '_')
    .slice(0, 48);
  return cleaned.length > 0 ? cleaned : 'guest';
}

function stripCrlf(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export interface BuildContactMailtoParams {
  recipientEmail: string;
  categoryLabel: string;
  subject: string;
  message: string;
  includeDiagnostics?: boolean;
  appVersion?: string;
  connectionLabel?: string;
  unsyncedLocalCount?: number;
}

/**
 * Builds a CRLF-safe `mailto:` URL for support and data-protection complaint inquiries.
 * Returns `null` if recipientEmail is invalid.
 */
export function buildContactMailtoUrl(
  params: BuildContactMailtoParams
): string | null {
  const recipient = stripCrlf(params.recipientEmail);
  if (!SAFE_EMAIL_RE.test(recipient)) {
    return null;
  }

  const cleanCategory = stripCrlf(params.categoryLabel || 'Support');
  const cleanSubject =
    stripCrlf(params.subject) || `WalnutIQ Inquiry (${cleanCategory})`;
  const fullSubject = `[WalnutIQ • ${cleanCategory}] ${cleanSubject}`;

  const bodyLines = [
    params.message.trim() || '(Please describe how we can help.)',
  ];

  if (params.includeDiagnostics) {
    bodyLines.push('');
    bodyLines.push('--- Non-PII Diagnostics ---');
    bodyLines.push(`Category: ${cleanCategory}`);
    bodyLines.push(`App Version: ${stripCrlf(params.appVersion || '1.0.0')}`);
    bodyLines.push(
      `Connection: ${stripCrlf(params.connectionLabel || 'Unknown')}`
    );
    bodyLines.push(
      `Unsynced Local Records: ${
        typeof params.unsyncedLocalCount === 'number' &&
        Number.isFinite(params.unsyncedLocalCount)
          ? Math.max(0, Math.floor(params.unsyncedLocalCount))
          : 0
      }`
    );
  }

  const encodedSubject = encodeURIComponent(fullSubject);
  const encodedBody = encodeURIComponent(bodyLines.join('\n'));
  return `mailto:${recipient}?subject=${encodedSubject}&body=${encodedBody}`;
}
