import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { runPromptAssetAudit } from '../scripts/audit-prompt-assets.mjs';
import {
  validateOrchardCareBriefOutput,
  validateOrchardTriageSummaryOutput,
} from '../src/domain/prompts/promptOutputSchemas.ts';

const BANNED_TEST_MODEL_ID = ['gemini', '4', 'argon'].join('-');

function createTempRepo(fn: (dir: string) => void) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'walnutiq-prompt-audit-'));
  try {
    mkdirSync(path.join(dir, 'docs', 'prompts', 'fixtures'), { recursive: true });
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function writeValidPrompt(dir: string, id = 'sample-brief', reviewDate = '2028-01-15') {
  writeFileSync(
    path.join(dir, 'docs', 'prompts', `${id}.prompt.md`),
    `---\nid: ${id}\ntitle: Sample Brief\nowner: Engineering Maintainer\nmodel: gemini/gemini-4-neon\nreview_date: ${reviewDate}\n---\n\n# Static Instructions\nNo PII.\n\n<!-- STATIC PREFIX END -->\n\n{{dynamic_input}}\n`,
    'utf8'
  );
}

function writeValidFixture(dir: string, promptId = 'sample-brief') {
  writeFileSync(
    path.join(dir, 'docs', 'prompts', 'fixtures', `${promptId}.json`),
    JSON.stringify(
      {
        fixture_id: `${promptId}-01`,
        prompt_id: promptId,
        description: 'Sanitized fixture',
        input: { variety: 'Chandler', is_calibration_preview: true },
        expected_constraints: {
          flat_schema_required_keys: ['headline'],
          app_side_length_bounds: { headline_min: 10, headline_max: 80 },
          forbid_pii: true,
        },
      },
      null,
      2
    ),
    'utf8'
  );
}

test('audit-prompt-assets passes cleanly on the real WalnutIQ repository', () => {
  const result = runPromptAssetAudit({ rootDir: process.cwd(), checkGit: true });
  assert.equal(result.ok, true, `Expected pass but got errors: ${result.errors.join('; ')}`);
  assert.ok(result.counts.prompts >= 2);
  assert.ok(result.counts.fixtures >= 2);
});

test('Invariant 1 fails on missing frontmatter and expired review_date', () => {
  createTempRepo((dir) => {
    writeFileSync(
      path.join(dir, 'docs', 'prompts', 'broken.prompt.md'),
      '# No frontmatter\n<!-- STATIC PREFIX END -->\n',
      'utf8'
    );
    writeValidPrompt(dir, 'expired', '2025-01-01');

    const res = runPromptAssetAudit({ rootDir: dir, todayIso: '2027-01-02', checkGit: false });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e: string) => e.includes('missing valid YAML frontmatter')));
    assert.ok(res.errors.some((e: string) => e.includes('is expired')));
  });
});

test('Invariant 2 fails when banned deprecated model ID appears in .pr_agent.toml', () => {
  createTempRepo((dir) => {
    writeValidPrompt(dir);
    writeValidFixture(dir);
    writeFileSync(
      path.join(dir, '.pr_agent.toml'),
      `[config]\nmodel = "gemini/${BANNED_TEST_MODEL_ID}"\n`,
      'utf8'
    );

    const res = runPromptAssetAudit({ rootDir: dir, todayIso: '2027-01-02', checkGit: false });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e: string) => e.includes('Invariant 2')));
  });
});

test('Invariant 3 fails on missing marker or volatile placeholder before marker', () => {
  createTempRepo((dir) => {
    writeFileSync(
      path.join(dir, 'docs', 'prompts', 'no-marker.prompt.md'),
      `---\nid: no-marker\ntitle: No Marker\nowner: Eng\nmodel: gemini/gemini-4-neon\nreview_date: 2028-01-15\n---\n\nStatic only.\n`,
      'utf8'
    );
    writeFileSync(
      path.join(dir, 'docs', 'prompts', 'volatile.prompt.md'),
      `---\nid: volatile\ntitle: Volatile\nowner: Eng\nmodel: gemini/gemini-4-neon\nreview_date: 2028-01-15\n---\n\nHello {{user_name}}\n<!-- STATIC PREFIX END -->\n`,
      'utf8'
    );

    const res = runPromptAssetAudit({ rootDir: dir, todayIso: '2027-01-02', checkGit: false });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e: string) => e.includes('missing required marker')));
    assert.ok(res.errors.some((e: string) => e.includes('volatile "{{...}}"')));
  });
});

test('Invariant 4 fails on GPS/lat/email/phone keys and email/EXIF marker string values', () => {
  createTempRepo((dir) => {
    writeValidPrompt(dir);
    writeFileSync(
      path.join(dir, 'docs', 'prompts', 'fixtures', 'leaky.json'),
      JSON.stringify({
        fixture_id: 'leaky-01',
        prompt_id: 'sample-brief',
        description: 'Contains contact grower@example.com and EXIF metadata',
        input: {
          approxLat: 40.1,
          phoneNumber: '+905550000000',
          nested: { gps_flag: true },
        },
        expected_constraints: {
          flat_schema_required_keys: ['headline'],
          app_side_length_bounds: { headline_min: 10, headline_max: 80 },
          forbid_pii: true,
        },
      }),
      'utf8'
    );

    const res = runPromptAssetAudit({ rootDir: dir, todayIso: '2027-01-02', checkGit: false });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e: string) => e.includes('approxLat')));
    assert.ok(res.errors.some((e: string) => e.includes('phoneNumber')));
    assert.ok(res.errors.some((e: string) => e.includes('gps_flag')));
    assert.ok(res.errors.some((e: string) => e.includes('email address')));
    assert.ok(res.errors.some((e: string) => e.includes('EXIF/GPS marker')));
  });
});

test('Invariant 5 fails when .agents/mcp_config.json is present', () => {
  createTempRepo((dir) => {
    writeValidPrompt(dir);
    writeValidFixture(dir);
    mkdirSync(path.join(dir, '.agents'), { recursive: true });
    writeFileSync(path.join(dir, '.agents', 'mcp_config.json'), '{}', 'utf8');

    const res = runPromptAssetAudit({ rootDir: dir, todayIso: '2027-01-02', checkGit: false });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e: string) => e.includes('Invariant 5')));
  });
});

test('validateOrchardTriageSummaryOutput enforces app-side lengths, enums, and additionalProperties: false', () => {
  const valid = validateOrchardTriageSummaryOutput({
    headline: 'Chandler dry lot ready for buyer review',
    moisture_guidance: 'Measured moisture sits near 8.2%, close to standard dry-shell storage range.',
    triage_hint: 'Verify lot weight bucket and keep calibration preview note visible before inquiry.',
    calibration_notice: 'Sample preview only — automated counts await verified model export.',
    priority_band: 'normal',
  });
  assert.equal(valid.ok, true);

  const invalid = validateOrchardTriageSummaryOutput({
    headline: 'Short',
    moisture_guidance: 'x'.repeat(210),
    triage_hint: 'Valid triage hint text exceeding twenty characters.',
    calibration_notice: 'Sample preview active pending verified export.',
    priority_band: 'urgent',
    extra_field: 'not allowed',
  });
  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    assert.ok(invalid.errors.some((e) => e.includes('minLength 10')));
    assert.ok(invalid.errors.some((e) => e.includes('maxLength 200')));
    assert.ok(invalid.errors.some((e) => e.includes('priority_band')));
    assert.ok(invalid.errors.some((e) => e.includes('Unexpected property "extra_field"')));
  }
});

test('validateOrchardCareBriefOutput enforces app-side lengths and additionalProperties: false', () => {
  const valid = validateOrchardCareBriefOutput({
    stage_title: 'Hull Split Stage Guidance',
    action_summary: 'Monitor hull splitting evenly across sunlit canopy branches before scheduling shaking.',
    weather_caution: 'Dry mild forecast lowers immediate surface rot risk this week.',
    safety_disclaimer: 'Advisory guidance only — confirm timing with local extension specialists.',
  });
  assert.equal(valid.ok, true);

  const invalid = validateOrchardCareBriefOutput({
    stage_title: 'Tiny',
    action_summary: 'Too short',
    weather_caution: 'w'.repeat(190),
    safety_disclaimer: 'Advisory guidance only — confirm locally.',
    gps_tag: 'forbidden',
  });
  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    assert.ok(invalid.errors.some((e) => e.includes('stage_title')));
    assert.ok(invalid.errors.some((e) => e.includes('action_summary')));
    assert.ok(invalid.errors.some((e) => e.includes('weather_caution')));
    assert.ok(invalid.errors.some((e) => e.includes('Unexpected property "gps_tag"')));
  }
});
