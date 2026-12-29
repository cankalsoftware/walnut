/**
 * Content: Pure domain policy for IP-origin geo-aware Turkey KVKK (6698 sayılı Kanun)
 * vs. UK GDPR / PECR cookie and privacy consent preferences.
 * Zero React Native, Expo, UI, or network imports (guarded by `dependency-cruiser`).
 */

export const CONSENT_POLICY_VERSION = '2026-12-29';

export type PrivacyJurisdiction = 'TR_KVKK' | 'UK_GDPR';
export type JurisdictionSource = 'ip_geo' | 'locale_fallback' | 'user_override';

export interface PrivacyConsentPreferences {
  version: string;
  jurisdiction: PrivacyJurisdiction;
  source: JurisdictionSource;
  countryCode: string | null;
  strictlyNecessary: true;
  analyticsTelemetry: boolean;
  orchardLocationCalibration: boolean;
  decidedAtMs: number;
}

export interface JurisdictionConsentCopy {
  badge: string;
  regionLabel: string;
  title: string;
  summary: string;
  strictlyNecessaryLabel: string;
  strictlyNecessaryDesc: string;
  analyticsLabel: string;
  analyticsDesc: string;
  locationLabel: string;
  locationDesc: string;
  rejectOptionalLabel: string;
  saveChoicesLabel: string;
  acceptAllLabel: string;
  policyLinkLabel: string;
  rightsHeading: string;
  rightsBullets: string[];
  authorityNotice: string;
  ipNotice: string;
}

/**
 * Maps an ISO-3166-1 alpha-2 country code (resolved via IP origin or locale fallback)
 * to `TR_KVKK` for Türkiye or `UK_GDPR` for the United Kingdom and default regions.
 */
export function resolveJurisdictionFromCountryCode(
  countryCode?: string | null
): PrivacyJurisdiction {
  const normalized = (countryCode ?? '').trim().toUpperCase();
  return normalized === 'TR' ? 'TR_KVKK' : 'UK_GDPR';
}

/**
 * Offline fallback when IP geolocation is unavailable in rural groves (`ADR-001`).
 */
export function inferCountryCodeFromLocale(locale?: string | null): string | null {
  if (!locale || typeof locale !== 'string') {
    return null;
  }
  const cleaned = locale.trim().replace(/_/g, '-');
  if (!cleaned) {
    return null;
  }
  const parts = cleaned.split('-');
  if (parts.length >= 2) {
    const region = parts[parts.length - 1].toUpperCase();
    if (/^[A-Z]{2}$/.test(region)) {
      return region;
    }
  }
  if (parts[0].toLowerCase() === 'tr') {
    return 'TR';
  }
  return null;
}

export function getJurisdictionCopy(
  jurisdiction: PrivacyJurisdiction
): JurisdictionConsentCopy {
  if (jurisdiction === 'TR_KVKK') {
    return {
      badge: 'TR • KVKK (6698)',
      regionLabel: 'Türkiye — 6698 sayılı KVKK',
      title: 'Çerez ve Kişisel Veri Tercihleri (KVKK)',
      summary:
        'IP kaynağınıza göre Türkiye (6698 sayılı Kişisel Verilerin Korunması Kanunu) aydınlatma ve açık rıza tercihleri gösterilmektedir. Zorunlu oturum depolaması dışında hiçbir isteğe bağlı işlem izniniz olmadan başlatılmaz.',
      strictlyNecessaryLabel: 'Zorunlu Oturum ve Güvenlik Depolaması',
      strictlyNecessaryDesc:
        'Clerk kimlik doğrulaması, cihaz içi SecureStore ve çevrimdışı SQLite kuyruk bütünlüğü için gereklidir (kapatılamaz).',
      analyticsLabel: 'İsteğe Bağlı Kullanım ve Performans Tanılaması (Açık Rıza)',
      analyticsDesc:
        'Uygulama kararlılığını iyileştirmek için anonimleştirilmiş hata/performans ölçümleri. Varsayılan olarak kapalıdır.',
      locationLabel: 'Bahçe Konumu & Yerel Hava Kalibrasyonu (Açık Rıza)',
      locationDesc:
        'Yaklaşık bahçe bölgenizin yerel don uyarısı, soğuklanma saati ve hava tahmini için işlenmesine izin verin. Varsayılan olarak kapalıdır.',
      rejectOptionalLabel: 'Yalnızca Zorunlu',
      saveChoicesLabel: 'Tercihleri Kaydet',
      acceptAllLabel: 'Tümünü Kabul Et',
      policyLinkLabel: 'KVKK Aydınlatma Metnini İncele',
      rightsHeading: 'KVKK Madde 11 Kapsamındaki Haklarınız',
      rightsBullets: [
        'Kişisel verilerinizin işlenip işlenmediğini öğrenme ve bilgi talep etme.',
        'İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme.',
        'Eksik veya yanlış işlenen verilerin düzeltilmesini isteme.',
        '6698 sayılı Kanun Madde 7 şartları çerçevesinde silinmesini veya yok edilmesini talep etme (Uygulama içi Hesap -> Hesabı ve Verileri Sil).',
        'Açık rızanızı istediğiniz zaman bu ekrandan geri çekme.',
      ],
      authorityNotice:
        'Başvurularınızdan memnun kalmamanız halinde Kişisel Verileri Koruma Kurumu’na (KVKK / kvkk.gov.tr) şikâyette bulunma hakkınız saklıdır.',
      ipNotice:
        'Bölge tespiti yalnızca 2 harfli ülke kodunu (TR/GB) belirler; ham IP adresiniz uygulamada saklanmaz.',
    };
  }

  return {
    badge: 'UK • UK GDPR & PECR',
    regionLabel: 'United Kingdom — UK GDPR & PECR',
    title: 'Cookie & Privacy Preferences (UK GDPR)',
    summary:
      'Based on your IP origin, we are showing UK GDPR & PECR cookie and privacy controls. Strictly necessary storage keeps your orchard account working; all optional processing stays off unless you opt in.',
    strictlyNecessaryLabel: 'Strictly Necessary Session & Security Storage',
    strictlyNecessaryDesc:
      'Required for Clerk authentication, SecureStore session tokens, and offline SQLite sync integrity (always active).',
    analyticsLabel: 'Optional Analytics & Diagnostics Telemetry',
    analyticsDesc:
      'Anonymous performance and crash diagnostics to help improve app reliability. Off by default.',
    locationLabel: 'Orchard Location & Local Weather Calibration',
    locationDesc:
      'Allows approximate orchard zone lookup for frost warnings, chill-hour tracking, and weather calibration. Off by default.',
    rejectOptionalLabel: 'Reject Optional',
    saveChoicesLabel: 'Save Choices',
    acceptAllLabel: 'Accept All',
    policyLinkLabel: 'View Full Cookie & Privacy Policy',
    rightsHeading: 'Your UK GDPR Rights (Art. 15–20)',
    rightsBullets: [
      'Right of access and data portability for your synced orchard records.',
      'Right to rectification of inaccurate field, soil, or account details.',
      'Right to erasure via in-app Account -> Delete Account & Data.',
      'Right to withdraw optional consent at any time from this screen.',
    ],
    authorityNotice:
      'You have the right to lodge a complaint with the UK Information Commissioner’s Office (ICO — ico.org.uk).',
    ipNotice:
      'Region detection resolves only a 2-letter country code (TR/GB); your raw IP address is never stored.',
  };
}

export function createConsentRecord(params: {
  jurisdiction: PrivacyJurisdiction;
  source: JurisdictionSource;
  countryCode?: string | null;
  analyticsTelemetry?: boolean;
  orchardLocationCalibration?: boolean;
  nowMs?: number;
}): PrivacyConsentPreferences {
  const cc = params.countryCode?.trim().toUpperCase() || null;
  return {
    version: CONSENT_POLICY_VERSION,
    jurisdiction: params.jurisdiction,
    source: params.source,
    countryCode: cc && /^[A-Z]{2}$/.test(cc) ? cc : null,
    strictlyNecessary: true,
    analyticsTelemetry: Boolean(params.analyticsTelemetry),
    orchardLocationCalibration: Boolean(params.orchardLocationCalibration),
    decidedAtMs: params.nowMs ?? Date.now(),
  };
}

export function parseStoredConsentRecord(
  raw: string | null | undefined
): PrivacyConsentPreferences | null {
  if (!raw || typeof raw !== 'string') {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== CONSENT_POLICY_VERSION
    ) {
      return null;
    }
    const jurisdiction: PrivacyJurisdiction =
      parsed.jurisdiction === 'TR_KVKK'
        ? 'TR_KVKK'
        : parsed.jurisdiction === 'UK_GDPR'
        ? 'UK_GDPR'
        : resolveJurisdictionFromCountryCode(
            typeof parsed.countryCode === 'string' ? parsed.countryCode : null
          );
    const source: JurisdictionSource =
      parsed.source === 'ip_geo' ||
      parsed.source === 'locale_fallback' ||
      parsed.source === 'user_override'
        ? parsed.source
        : 'locale_fallback';
    const cc =
      typeof parsed.countryCode === 'string' && /^[A-Z]{2}$/.test(parsed.countryCode)
        ? parsed.countryCode
        : null;
    const decidedAtMs =
      typeof parsed.decidedAtMs === 'number' && Number.isFinite(parsed.decidedAtMs)
        ? parsed.decidedAtMs
        : Date.now();

    return {
      version: CONSENT_POLICY_VERSION,
      jurisdiction,
      source,
      countryCode: cc,
      strictlyNecessary: true,
      analyticsTelemetry: Boolean(parsed.analyticsTelemetry),
      orchardLocationCalibration: Boolean(parsed.orchardLocationCalibration),
      decidedAtMs,
    };
  } catch {
    return null;
  }
}
