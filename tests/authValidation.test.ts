import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAdminWhatsAppResetUrl,
  classifyAuthErrorField,
  getMobilePhoneValidationError,
  isValidMobilePhoneDigits,
  MIN_AUTH_PASSWORD_LENGTH,
  normalizeAuthErrorMessage,
  normalizeMobilePhoneWithPlus,
  toClerkPhoneUsername,
  validateRegistrationFields,
} from '../src/domain/auth/authValidation.ts';
import {
  applyDialCodeToPhoneInput,
  COUNTRY_CALLING_CODES,
  filterCountryCallingCodes,
} from '../src/domain/auth/countryCallingCodes.ts';

test('MIN_AUTH_PASSWORD_LENGTH is 8 and validates registration fields', () => {
  assert.equal(MIN_AUTH_PASSWORD_LENGTH, 8);
  assert.equal(isValidMobilePhoneDigits('+905551234567'), true);
  assert.equal(isValidMobilePhoneDigits('12345'), false);

  const short7 = validateRegistrationFields({
    displayName: 'Valley Farms',
    phone: '+905551234567',
    email: '',
    password: 'a'.repeat(7),
  });
  assert.equal(short7.regPassword, 'Password must be at least 8 characters.');
  assert.equal(short7.regEmail, undefined);

  const valid8 = validateRegistrationFields({
    displayName: 'Valley Farms',
    phone: '+905551234567',
    email: '',
    password: 'a'.repeat(8),
  });
  assert.deepEqual(valid8, {});
});

test('classifyAuthErrorField maps Clerk paramName and messages to exact fields', () => {
  assert.equal(
    classifyAuthErrorField('Passwords must be 15 characters or more.'),
    'password'
  );
  assert.equal(
    classifyAuthErrorField('Too short', 'password'),
    'password'
  );
  assert.equal(
    classifyAuthErrorField('That username is taken. Please try another.'),
    'phone'
  );
  assert.equal(
    classifyAuthErrorField('Invalid value', 'email_address'),
    'email'
  );
  assert.equal(
    classifyAuthErrorField('Something unexpected happened'),
    'general'
  );
});

test('normalizeAuthErrorMessage strips boilerplate and removes username jargon', () => {
  assert.equal(
    normalizeAuthErrorMessage('Registration failed: Passwords must be 15 characters or more.'),
    'Passwords must be 15 characters or more.'
  );
  assert.equal(
    normalizeAuthErrorMessage('Registration failed: That username is taken. Please try another.'),
    'This mobile number is already registered. Switch to Mobile Sign In to log in.'
  );
  assert.equal(
    normalizeAuthErrorMessage('Phone sign-in failed: Username not found.'),
    'Mobile number not found.'
  );
  assert.equal(
    normalizeAuthErrorMessage(''),
    'Could not complete your request. Please check the highlighted fields and try again.'
  );

  const rawConvexConflict =
    '[CONVEX M(users:completeMarketplaceOnboarding)] [Request ID: cf2d18e174a6c485] Server Error\nUncaught Error: This mobile number is already linked to another WalnutIQ account.\n    at handler (../convex/users.ts:230:8)\n\n  Called by client';
  const cleanedConflict = normalizeAuthErrorMessage(rawConvexConflict);
  assert.equal(
    cleanedConflict,
    'This mobile number is already used by another WalnutIQ account. Please sign in with that account or enter a different mobile number.'
  );
  assert.equal(/CONVEX|Request ID|Uncaught Error|at handler|Called by client/i.test(cleanedConflict), false);

  assert.equal(
    normalizeAuthErrorMessage(
      '[CONVEX M(users:updateAccountSettings)] Server Error\nUncaught Error: Display name must be at least 2 characters.\n    at handler (../convex/users.ts:10:1)'
    ),
    'Display name must be at least 2 characters.'
  );
});

test('buildAdminWhatsAppResetUrl builds wa.me link or null fallback safely', () => {
  const configured = buildAdminWhatsAppResetUrl({
    adminPhoneRaw: '+90 555 000 11 22',
    growerPhone: '+905551234567\r\n',
    note: 'North\nOrchard',
  });
  assert.ok(configured.url);
  assert.ok(configured.url.startsWith('https://wa.me/905550001122?text='));
  const decoded = decodeURIComponent(configured.url.split('?text=')[1]);
  assert.ok(decoded.includes('+905551234567'));
  assert.ok(decoded.includes('Note: North Orchard'));
  assert.equal(/[\r\n]/.test(decoded), false);

  const missingAdmin = buildAdminWhatsAppResetUrl({
    adminPhoneRaw: '',
    growerPhone: '+905551234567',
  });
  assert.equal(missingAdmin.url, null);
  assert.ok(missingAdmin.message.includes('+905551234567'));
});

test('strict phone validation requires + and country code, supports - separator and strips leading 0 after -', () => {
  assert.match(getMobilePhoneValidationError('07123456789') ?? '', /Start with \+/);
  assert.match(getMobilePhoneValidationError('+07123456789') ?? '', /cannot start with 0/);
  assert.match(getMobilePhoneValidationError('447123456789') ?? '', /Start with \+/);
  assert.equal(getMobilePhoneValidationError('+44-07123456789'), null);
  assert.equal(normalizeMobilePhoneWithPlus('+44-07123456789'), '+447123456789');
  assert.equal(normalizeMobilePhoneWithPlus('+90-05551234567'), '+905551234567');
  assert.equal(normalizeMobilePhoneWithPlus('+44-7123456789'), '+447123456789');
  assert.equal(normalizeMobilePhoneWithPlus('+905551234567'), '+905551234567');
  assert.equal(normalizeMobilePhoneWithPlus('+44 7712 345678'), '+447712345678');
  assert.equal(normalizeMobilePhoneWithPlus('+44 07712 345678'), '+447712345678');
  assert.equal(toClerkPhoneUsername('+905712345678'), 'phone_905712345678');
  assert.equal(toClerkPhoneUsername('+44 7712 345678'), 'phone_447712345678');
  assert.equal(toClerkPhoneUsername('+44-07712345678'), 'phone_447712345678');
  assert.throws(() => toClerkPhoneUsername('07123456789'));
});

test('country calling codes search and tap-to-apply without dashes or spaces', () => {
  assert.ok(COUNTRY_CALLING_CODES.length > 180);
  assert.ok(filterCountryCallingCodes('UK').some((c) => c.dialCode === '+44'));
  assert.ok(filterCountryCallingCodes('Turkey').some((c) => c.dialCode === '+90'));
  assert.ok(filterCountryCallingCodes('+44').some((c) => c.iso === 'GB'));
  assert.equal(applyDialCodeToPhoneInput('', '+44'), '+44');
  assert.equal(applyDialCodeToPhoneInput('07123456789', '+44'), '+447123456789');
  assert.equal(applyDialCodeToPhoneInput('07123456789', '+90'), '+907123456789');
  assert.equal(applyDialCodeToPhoneInput('+447123456789', '+90'), '+907123456789');
  assert.equal(applyDialCodeToPhoneInput('+90-05551234567', '+44'), '+445551234567');
});

test('normalizeAuthErrorMessage explains Clerk reverification errors clearly', () => {
  assert.equal(
    normalizeAuthErrorMessage(
      'You need to provide additional verification to perform this operation'
    ),
    'For security, changing your login mobile number requires a fresh sign-in. Please sign out, sign back in, and update your mobile number again.'
  );
});
