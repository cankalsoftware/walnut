/**
 * Content: Pure, zero-dependency authentication validation and Clerk error
 * classification helpers shared across mobile UI, providers, and unit tests.
 * Functions: isValidMobilePhoneDigits, validateRegistrationFields,
 * classifyAuthErrorField, normalizeAuthErrorMessage
 */

export const MIN_AUTH_PASSWORD_LENGTH = 8;

export type AuthErrorField = 'name' | 'phone' | 'email' | 'password' | 'general';

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  errorField?: AuthErrorField;
  recoveryCode?: string;
}

function extractInternationalDigits(trimmedWithPlus: string): {
  digits: string;
  error: string | null;
} {
  const sepIdx = trimmedWithPlus.search(/[-\s]/);
  if (sepIdx > 0) {
    const countryDigits = trimmedWithPlus.slice(1, sepIdx).replace(/\D/g, '');
    const localDigits = trimmedWithPlus
      .slice(sepIdx + 1)
      .replace(/\D/g, '')
      .replace(/^0+/, '');
    if (!countryDigits || countryDigits.startsWith('0')) {
      return {
        digits: '',
        error:
          'Country code cannot start with 0. Use + and your country code (e.g. +44 77… or +90 57…).',
      };
    }
    if (countryDigits.length > 4) {
      return {
        digits: '',
        error:
          'Check your 1–4 digit country code after + (e.g. +44 77… or +90 57…).',
      };
    }
    if (!localDigits) {
      return {
        digits: '',
        error:
          'Enter your phone number after the country code (e.g. +44 77… or +90 57…).',
      };
    }
    const combined = `${countryDigits}${localDigits}`;
    if (combined.length < 8 || combined.length > 15) {
      return {
        digits: '',
        error:
          'Enter 8–15 digits including country code after + (e.g. +44 77… or +90 57…).',
      };
    }
    return { digits: combined, error: null };
  }

  const digits = trimmedWithPlus.slice(1).replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return {
      digits: '',
      error:
        'Country code cannot start with 0. Use + and your country code (e.g. +44 77… or +90 57…).',
    };
  }
  if (digits.length < 8 || digits.length > 15) {
    return {
      digits: '',
      error:
        'Enter 8–15 digits including country code after + (e.g. +44 77… or +90 57…).',
    };
  }
  return { digits, error: null };
}

export function getMobilePhoneValidationError(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return 'Enter your mobile number starting with + and your country code (e.g. +44 77… or +90 57…).';
  }
  if (!/^\+?[\d\s\-()]+$/.test(trimmed)) {
    return 'Use only + and digits (e.g. +447712345678 or +905712345678).';
  }
  if (!trimmed.startsWith('+')) {
    if (trimmed.startsWith('0')) {
      return 'Start with + and your country code, and remove the leading 0 (e.g. +44 77… or +90 57…). Tap ? for country codes.';
    }
    return 'Start with + followed by your country code (e.g. +44 77… or +90 57…).';
  }
  return extractInternationalDigits(trimmed).error;
}

export function isValidMobilePhoneDigits(raw: string): boolean {
  return getMobilePhoneValidationError(raw) === null;
}

export function normalizeMobilePhoneWithPlus(raw: string): string {
  const trimmed = raw.trim();
  const err = getMobilePhoneValidationError(trimmed);
  if (err) {
    throw new Error(err);
  }
  const parsed = extractInternationalDigits(trimmed);
  if (parsed.error) {
    throw new Error(parsed.error);
  }
  return `+${parsed.digits}`;
}

export function toClerkPhoneUsername(rawPhone: string): string {
  const normalized = normalizeMobilePhoneWithPlus(rawPhone);
  return `phone_${normalized.slice(1)}`;
}

export function validateRegistrationFields(input: {
  displayName: string;
  phone: string;
  email?: string;
  password: string;
}): Partial<Record<'regName' | 'regPhone' | 'regEmail' | 'regPassword', string>> {
  const errs: Partial<
    Record<'regName' | 'regPhone' | 'regEmail' | 'regPassword', string>
  > = {};

  if (input.displayName.trim().length < 2) {
    errs.regName =
      'Enter your full name or orchard/company name (at least 2 characters).';
  }
  const phoneErr = getMobilePhoneValidationError(input.phone);
  if (phoneErr) {
    errs.regPhone = phoneErr;
  }
  const cleanEmail = (input.email ?? '').trim();
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    errs.regEmail = 'Enter a valid email address or leave this field blank.';
  }
  if (input.password.length < MIN_AUTH_PASSWORD_LENGTH) {
    errs.regPassword = `Password must be at least ${MIN_AUTH_PASSWORD_LENGTH} characters.`;
  }

  return errs;
}

export function classifyAuthErrorField(
  message: string,
  paramName?: string
): AuthErrorField {
  const normalizedParam = (paramName ?? '').trim().toLowerCase();
  if (normalizedParam === 'password') return 'password';
  if (
    normalizedParam === 'username' ||
    normalizedParam === 'phone_number' ||
    normalizedParam === 'identifier'
  ) {
    return 'phone';
  }
  if (normalizedParam === 'email_address') return 'email';
  if (normalizedParam === 'first_name' || normalizedParam === 'last_name') {
    return 'name';
  }

  if (/password/i.test(message)) return 'password';
  if (/username|phone|mobile/i.test(message)) return 'phone';
  if (/email/i.test(message)) return 'email';
  if (/\bname\b/i.test(message)) return 'name';
  return 'general';
}

export function normalizeAuthErrorMessage(rawMessage: string): string {
  const fallback =
    'Could not complete your request. Please check the highlighted fields and try again.';
  let msg = rawMessage.trim();

  if (!msg) return fallback;

  // Strip Convex RPC wrapper / Request ID / stack traces so growers only see plain English
  const uncaughtMatch = msg.match(/Uncaught Error:\s*([^\r\n]+)/i);
  if (uncaughtMatch?.[1]) {
    msg = uncaughtMatch[1].trim();
  } else {
    msg = msg
      .replace(/^\[CONVEX[^\]]*\]\s*/i, '')
      .replace(/^\[Request ID:[^\]]*\]\s*/i, '')
      .replace(/^Server Error\s*/i, '')
      .split(/\r?\n/)[0]
      .trim();
  }

  msg = msg
    .replace(/\s+at\s+handler\s*\([^)]*\).*$/i, '')
    .replace(/\s+Called by client.*$/i, '')
    .replace(/^(Registration failed|Sign-in failed|Phone sign-in failed):\s*/i, '')
    .trim();

  if (!msg) return fallback;

  if (
    /already\s+(linked|registered)\s+to\s+another\s+walnutiq\s+account/i.test(
      msg
    )
  ) {
    return 'This mobile number is already used by another WalnutIQ account. Please sign in with that account or enter a different mobile number.';
  }

  if (
    /username.*(taken|exists|already)/i.test(msg) ||
    /that username is taken/i.test(msg)
  ) {
    return 'This mobile number is already registered. Switch to Mobile Sign In to log in.';
  }

  if (/(additional verification|reverification)/i.test(msg)) {
    return 'For security, changing your login mobile number requires a fresh sign-in. Please sign out, sign back in, and update your mobile number again.';
  }

  msg = msg.replace(/\busername\b/gi, (match) =>
    match[0] === 'U' ? 'Mobile number' : 'mobile number'
  );

  return msg || fallback;
}

export function buildAdminWhatsAppResetUrl(params: {
  adminPhoneRaw?: string;
  growerPhone: string;
  note?: string;
}): { url: string | null; message: string } {
  const cleanGrowerPhone = params.growerPhone.replace(/[\r\n]+/g, ' ').trim();
  const cleanNote = (params.note ?? '').replace(/[\r\n]+/g, ' ').trim();
  const message = `Hi WalnutIQ Admin, I forgot my password and need help resetting access for mobile number ${cleanGrowerPhone}.${cleanNote ? ` Note: ${cleanNote}` : ''}`;

  const adminDigits = (params.adminPhoneRaw ?? '').replace(/\D/g, '');
  if (adminDigits.length < 8 || adminDigits.length > 15) {
    return { url: null, message };
  }

  return {
    url: `https://wa.me/${adminDigits}?text=${encodeURIComponent(message)}`,
    message,
  };
}
