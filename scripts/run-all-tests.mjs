/**
 * Content: Unified Stage 7 test runner for WalnutIQ mobile app + Convex + pure domain.
 * Executes all applicable local gates and writes consolidated Markdown reports under `docs/test-results/`.
 * Functions: buildDateStamp(date), runStep(label, command, args, required), summarizeStep(step), main()
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'docs', 'test-results');
const WITH_MUTATION = process.argv.includes('--with-mutation');

function buildDateStamp(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function runStep(label, command, args, required = true) {
  console.log(`\n[test:all] Running: ${label}`);
  const start = Date.now();
  const res = spawnSync(command, args, {
    encoding: 'utf8',
    shell: process.platform === 'win32',
    maxBuffer: 20 * 1024 * 1024,
  });
  const durationSec = ((Date.now() - start) / 1000).toFixed(1);
  const output = `${res.stdout ?? ''}${res.stderr ?? ''}`.trim();
  const ok = res.status === 0;
  const cleanedForWarn = output
    .replace(/ExperimentalWarning[^\n]*/gi, '')
    .replace(/\[MODULE_TYPELESS_PACKAGE_JSON\] Warning[^\n]*/gi, '');
  const hasWarn = ok && /\bwarning\b|serious findings/i.test(cleanedForWarn);

  return {
    label,
    cmd: [command, ...args].join(' '),
    status: ok ? (hasWarn ? 'PASS (WARN)' : 'PASS') : required ? 'FAIL' : 'WARN',
    ok,
    required,
    durationSec,
    output,
  };
}

function summarizeStep(step) {
  if (step.label.includes('Determinism')) {
    const match = step.output.match(/PASSED \d+\/\d+ consecutive runs\./);
    const testsMatch = [...step.output.matchAll(/# tests (\d+)/g)].pop();
    const passMatch = [...step.output.matchAll(/# pass (\d+)/g)].pop();
    const counts =
      testsMatch && passMatch ? `${passMatch[1]}/${testsMatch[1]} passed` : null;
    return [match?.[0], counts].filter(Boolean).join(' · ') || step.status;
  }
  if (step.label.includes('Python')) {
    const match = step.output.match(/Ran (\d+) tests? in ([0-9.]+s)/);
    return match ? `${match[1]} tests (${match[2]})` : step.status;
  }
  if (step.label.includes('Architecture')) {
    const match = step.output.match(/no dependency violations found \(([^)]+)\)/i);
    return match ? `0 violations (${match[1]})` : step.status;
  }
  if (step.label.includes('Mutation')) {
    const score = step.output.match(/All files\s+\|\s+([0-9.]+)/);
    if (score) return `Mutation score: ${score[1]}%`;
    const alt = step.output.match(/Final mutation score of ([0-9.]+)/);
    return alt ? `Mutation score: ${alt[1]}%` : step.status;
  }
  return step.ok ? 'Exit 0' : 'Failed';
}

function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const dateStamp = buildDateStamp();

  const steps = [
    runStep('1. Mobile & Domain Typecheck', 'npm', ['run', 'typecheck']),
    runStep('2. Convex Typecheck', 'npx', ['tsc', '-p', 'convex/tsconfig.json', '--noEmit']),
    runStep(
      '3. Unit, Property, SQLite WAL & Contract Tests (5x Determinism)',
      'npm',
      ['run', 'test:determinism']
    ),
    runStep('4. Python Domain Tests & AST Import-Boundary Check', 'npm', ['run', 'test:python']),
    runStep('5. Architectural Fitness (dependency-cruiser)', 'npm', ['run', 'arch:check']),
    WITH_MUTATION
      ? runStep('6. Targeted Mutation (StrykerJS)', 'npm', ['run', 'test:mutation'], true)
      : {
          label: '6. Targeted Mutation (StrykerJS)',
          cmd: 'npm run test:mutation',
          status: 'SKIPPED',
          ok: true,
          required: false,
          durationSec: '0.0',
          output: 'On-demand step — pass `-- --with-mutation` to run StrykerJS.',
        },
  ];

  const anyFailed = steps.some((s) => s.required && !s.ok);
  const overall = anyFailed ? 'FAIL' : 'PASS';

  const lines = [
    `# Consolidated Test Run Results — ${dateStamp}`,
    '',
    `- **Generated At**: \`${new Date().toISOString()}\``,
    `- **Overall Status**: **\`${overall}\`**`,
    `- **Scope**: \`WalnutIQ\` Expo Mobile App + Convex + Pure Domain`,
    `- **ML Manifest Gate**: Verified via \`tests/contractsValidation.test.ts\` (\`weights/manifest.json\` remains \`ready: false\` / \`CALIBRATION\` preview; golden-set eval owned by separate ML Studio repo)`,
    '',
    '## 1. Executive Scorecard',
    '',
    '| Step | Command | Status | Duration | Summary |',
    '| :--- | :--- | :---: | :---: | :--- |',
    ...steps.map(
      (s) =>
        `| ${s.label} | \`${s.cmd}\` | **${s.status}** | ${s.durationSec}s | ${summarizeStep(s)} |`
    ),
    '',
    '## 2. Mobile-Only `N/A` & Pending Gates',
    '',
    '- **Playwright / `@axe-core/playwright` / Lighthouse CI**: `N/A` — web portal lives in a separate repository.',
    '- **Testcontainers (`postgres:16`) / Schemathesis / Bruno**: `N/A` — cloud backend is Convex, not PostgreSQL/REST.',
    '- **Grafana `k6`**: `N/A` — deferred until staging HTTP load target exists.',
    '- **Maestro Mobile E2E (`.maestro/`)**: `Pending Device Run` — requires `eas.json` & Android emulator.',
    '- **Gate 3 Human Usability (`docs/ux/usability-test-plan.md`)**: `Pending Human Sessions` (`G-P1`–`G-P5`).',
    '- **Security Audit (`"Check OWASP"`)**: `Pending Pre-Release Run`.',
    '',
    '## 3. Artefacts',
    '',
    '- **Gate 5 Sign-Off Doc**: `docs/testing/gate-05-quality-readiness-signoff.md`',
    '- **ISTQB Strategy & Tables**: `docs/testing/test-strategy-and-matrix.md`',
    '- **ISO/IEC 25010:2023 Audit**: `docs/testing/iso-25010-audit.md`',
    '- **Mobile Field Charters**: `docs/testing/mobile-field-test-charter.md`',
    '',
  ];

  const report = lines.join('\n');
  writeFileSync(path.join(OUT_DIR, `test-run-${dateStamp}-results.md`), report, 'utf8');
  writeFileSync(path.join(OUT_DIR, 'latest-results.md'), report, 'utf8');

  console.log(`\n[test:all] Overall: ${overall}`);
  for (const s of steps) {
    console.log(`  - ${s.label}: ${s.status} (${s.durationSec}s) -> ${summarizeStep(s)}`);
  }

  if (anyFailed) {
    for (const s of steps.filter((st) => st.required && !st.ok)) {
      console.error(`\n--- FAILURE LOG: ${s.label} ---\n${s.output.slice(-3000)}`);
    }
    process.exit(1);
  }
}

main();
