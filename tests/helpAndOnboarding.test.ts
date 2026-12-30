/**
 * Content: Unit tests for pure Help FAQ, Onboarding slides, SecureStore key sanitization,
 * and CRLF-safe contact mailto URL builder.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CONTACT_CATEGORIES,
  HELP_FAQ_ITEMS,
  ONBOARDING_SLIDES,
  buildContactMailtoUrl,
  sanitizeUserStorageSuffix,
} from '../src/domain/help/helpContent.ts';

test('helpContent: provides complete FAQ items, 4 onboarding slides, and contact categories', () => {
  assert.ok(HELP_FAQ_ITEMS.length >= 6);
  for (const item of HELP_FAQ_ITEMS) {
    assert.ok(item.id.trim().length > 0);
    assert.ok(item.question.trim().length > 5);
    assert.ok(item.answer.trim().length > 20);
  }

  assert.equal(ONBOARDING_SLIDES.length, 4);
  assert.deepEqual(
    ONBOARDING_SLIDES.map((s) => s.previewType),
    ['orchard', 'care', 'sync', 'camera_csv']
  );
  assert.equal(CONTACT_CATEGORIES.length, 4);
});

test('sanitizeUserStorageSuffix: strips unsafe SecureStore chars, defaults to guest, caps length at 48', () => {
  assert.equal(sanitizeUserStorageSuffix(''), 'guest');
  assert.equal(sanitizeUserStorageSuffix('   '), 'guest');
  assert.equal(
    sanitizeUserStorageSuffix('user:abc/def@example.com'),
    'user_abc_def_example.com'
  );
  const longInput = 'a'.repeat(80);
  assert.equal(sanitizeUserStorageSuffix(longInput).length, 48);
});

test('buildContactMailtoUrl: builds encoded URL, strips CRLF header injection, and toggles diagnostics', () => {
  assert.equal(
    buildContactMailtoUrl({
      recipientEmail: 'not-an-email',
      categoryLabel: 'General Support',
      subject: 'Hello',
      message: 'Help me',
    }),
    null
  );

  const withoutDiag = buildContactMailtoUrl({
    recipientEmail: 'privacy@walnutiq.app',
    categoryLabel: 'Data Protection Complaint',
    subject: 'My Request\r\nBcc: evil@example.invalid',
    message: 'Please review my record.',
    includeDiagnostics: false,
  });
  assert.ok(withoutDiag && withoutDiag.startsWith('mailto:privacy@walnutiq.app?'));
  assert.equal(withoutDiag.includes('%0D'), false);
  assert.equal(withoutDiag.includes('Non-PII%20Diagnostics'), false);

  const withDiag = buildContactMailtoUrl({
    recipientEmail: 'privacy@walnutiq.app',
    categoryLabel: 'Offline Sync / Data',
    subject: 'Queue paused',
    message: 'Sync pending.',
    includeDiagnostics: true,
    appVersion: '1.0.0',
    connectionLabel: '3G (Weak)',
    unsyncedLocalCount: 4,
  });
  assert.ok(withDiag);
  const decoded = decodeURIComponent(withDiag);
  assert.ok(decoded.includes('Non-PII Diagnostics'));
  assert.ok(decoded.includes('Connection: 3G (Weak)'));
  assert.ok(decoded.includes('Unsynced Local Records: 4'));
});
