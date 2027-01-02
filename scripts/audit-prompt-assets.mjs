/**
 * Content: Zero-dependency deterministic audit gate enforcing 5 prompt-asset & context-hygiene invariants.
 * Checks:
 *   1. Valid YAML frontmatter and unexpired ISO YYYY-MM-DD `review_date` in `docs/prompts/*.prompt.md`.
 *   2. Zero banned deprecated model IDs (constructed dynamically so this script never self-matches).
 *   3. KV-cache static prefix stability (zero `{{...}}` placeholders before `<!-- STATIC PREFIX END -->`).
 *   4. Sanitized JSON fixtures (`docs/prompts/fixtures/*.json`) pass schema validation and recursively
 *      contain zero GPS/EXIF/lat/lon/geolocation/email/phone/address/IP keys or email/EXIF/IPv4 string values.
 *   5. Zero committed `.agents/mcp_config.json` files (`git ls-files`, with fs fallback when `checkGit: false`).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const STATIC_PREFIX_MARKER = '<!-- STATIC PREFIX END -->';
const REQUIRED_PROMPT_FIELDS = ['id', 'title', 'owner', 'model', 'review_date'];
const SCAN_DIRS = ['src', 'app', 'convex', 'backend', '.github', '.agents', 'docs/prompts', 'scripts'];
const SCAN_FILES = ['.pr_agent.toml'];
const TEXT_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.cjs',
  '.json',
  '.md',
  '.yml',
  '.yaml',
  '.toml',
  '.py',
  '.sql',
  '.sh',
  '.txt',
]);

// Construct retired model ID dynamically so this script does not self-match Invariant 2.
const BANNED_MODEL_IDS = [['gemini', '4', 'argon'].join('-')];

const BANNED_KEY_TOKEN_REGEX =
  /(?:^|_)(?:gps|exif|lat|lon|lng|latitude|longitude|geoloc|geolocation|coords|coordinates|email|e_mail|phone|mobile|whatsapp|tel|address|street|postcode|zipcode|ip|client_ip|ipaddress)(?:_|$)/i;

const EMAIL_VALUE_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const EXIF_MARKER_REGEX = /\b(?:EXIF|GPSLatitude|GPSLongitude|GPSInfo|APP1|XMP:GPS)\b/i;
const IPV4_VALUE_REGEX = /\b(?:\d{1,3}\.){3}\d{1,3}\b/;

function getUtcTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

function isValidIsoCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === value;
}

function parseSimpleYamlFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) return null;

  const fields = {};
  for (const rawLine of match[1].split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const sepIndex = line.indexOf(':');
    if (sepIndex <= 0) continue;
    const key = line.slice(0, sepIndex).trim();
    const rawVal = line.slice(sepIndex + 1).trim();
    const unquoted = rawVal.replace(/^(['"])(.*)\1$/, '$2').trim();
    fields[key] = unquoted;
  }
  return fields;
}

function normalizeKeyForTokenScan(key) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .toLowerCase();
}

function collectFilesRecursive(dirPath) {
  if (!existsSync(dirPath)) return [];
  const results = [];
  for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursive(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function inspectFixtureValue(value, jsonPath, errors, relPath) {
  if (typeof value === 'string') {
    if (EMAIL_VALUE_REGEX.test(value)) {
      errors.push(`[Invariant 4] ${relPath} at ${jsonPath}: string value contains an email address.`);
    }
    if (EXIF_MARKER_REGEX.test(value)) {
      errors.push(`[Invariant 4] ${relPath} at ${jsonPath}: string value contains an EXIF/GPS marker.`);
    }
    if (IPV4_VALUE_REGEX.test(value)) {
      errors.push(`[Invariant 4] ${relPath} at ${jsonPath}: string value contains an IPv4 address.`);
    }
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      inspectFixtureValue(item, `${jsonPath}[${index}]`, errors, relPath);
    });
    return;
  }

  if (isPlainObject(value)) {
    for (const [key, nested] of Object.entries(value)) {
      const normalizedKey = normalizeKeyForTokenScan(key);
      if (BANNED_KEY_TOKEN_REGEX.test(normalizedKey)) {
        errors.push(`[Invariant 4] ${relPath} at ${jsonPath}.${key}: forbidden GPS/EXIF/PII key "${key}".`);
      }
      inspectFixtureValue(nested, `${jsonPath}.${key}`, errors, relPath);
    }
  }
}

export function runPromptAssetAudit({
  rootDir = process.cwd(),
  todayIso = getUtcTodayIso(),
  checkGit = true,
} = {}) {
  const errors = [];
  const promptsDir = path.join(rootDir, 'docs', 'prompts');
  const fixturesDir = path.join(promptsDir, 'fixtures');
  const promptIds = new Set();

  // Invariant 1 & 3: Prompt frontmatter, unexpired review_date, and static prefix stability
  const promptFiles = existsSync(promptsDir)
    ? readdirSync(promptsDir)
        .filter((name) => name.endsWith('.prompt.md'))
        .sort()
        .map((name) => path.join(promptsDir, name))
    : [];

  for (const filePath of promptFiles) {
    const relPath = path.relative(rootDir, filePath).replace(/\\/g, '/');
    const content = readFileSync(filePath, 'utf8');
    const frontmatter = parseSimpleYamlFrontmatter(content);

    if (!frontmatter) {
      errors.push(`[Invariant 1] ${relPath}: missing valid YAML frontmatter block.`);
    } else {
      for (const field of REQUIRED_PROMPT_FIELDS) {
        if (!frontmatter[field]) {
          errors.push(`[Invariant 1] ${relPath}: missing or empty frontmatter field "${field}".`);
        }
      }
      if (frontmatter.id) {
        if (promptIds.has(frontmatter.id)) {
          errors.push(`[Invariant 1] ${relPath}: duplicate prompt id "${frontmatter.id}".`);
        }
        promptIds.add(frontmatter.id);
      }
      if (frontmatter.review_date) {
        if (!isValidIsoCalendarDate(frontmatter.review_date)) {
          errors.push(
            `[Invariant 1] ${relPath}: invalid ISO YYYY-MM-DD review_date "${frontmatter.review_date}".`
          );
        } else if (frontmatter.review_date < todayIso) {
          errors.push(
            `[Invariant 1] ${relPath}: review_date "${frontmatter.review_date}" is expired (today: ${todayIso}).`
          );
        }
      }
    }

    const markerIndex = content.indexOf(STATIC_PREFIX_MARKER);
    if (markerIndex === -1) {
      errors.push(`[Invariant 3] ${relPath}: missing required marker "${STATIC_PREFIX_MARKER}".`);
    } else {
      const staticPrefix = content.slice(0, markerIndex);
      if (/\{\{[\s\S]*?\}\}/.test(staticPrefix)) {
        errors.push(
          `[Invariant 3] ${relPath}: volatile "{{...}}" placeholder found before "${STATIC_PREFIX_MARKER}".`
        );
      }
    }
  }

  // Invariant 2: Zero banned deprecated model IDs across target directories and config files
  const scanTargets = [];
  for (const relDir of SCAN_DIRS) {
    scanTargets.push(...collectFilesRecursive(path.join(rootDir, relDir)));
  }
  for (const relFile of SCAN_FILES) {
    const full = path.join(rootDir, relFile);
    if (existsSync(full) && statSync(full).isFile()) {
      scanTargets.push(full);
    }
  }

  let scannedFiles = 0;
  for (const filePath of scanTargets) {
    const ext = path.extname(filePath).toLowerCase();
    const base = path.basename(filePath);
    if (!TEXT_EXTENSIONS.has(ext) && base !== '.pr_agent.toml') continue;
    scannedFiles++;
    const relPath = path.relative(rootDir, filePath).replace(/\\/g, '/');
    const content = readFileSync(filePath, 'utf8');
    const lower = content.toLowerCase();
    for (const bannedId of BANNED_MODEL_IDS) {
      if (lower.includes(bannedId)) {
        errors.push(`[Invariant 2] ${relPath}: contains banned deprecated model ID "${bannedId}".`);
      }
    }
  }

  // Invariant 4: Fixture schema & recursive zero GPS/EXIF/email/PII check
  const fixtureFiles = existsSync(fixturesDir)
    ? readdirSync(fixturesDir)
        .filter((name) => name.endsWith('.json'))
        .sort()
        .map((name) => path.join(fixturesDir, name))
    : [];

  for (const filePath of fixtureFiles) {
    const relPath = path.relative(rootDir, filePath).replace(/\\/g, '/');
    let parsed;
    try {
      parsed = JSON.parse(readFileSync(filePath, 'utf8'));
    } catch (err) {
      errors.push(`[Invariant 4] ${relPath}: invalid JSON (${err instanceof Error ? err.message : String(err)}).`);
      continue;
    }

    if (!isPlainObject(parsed)) {
      errors.push(`[Invariant 4] ${relPath}: fixture root must be a JSON object.`);
      continue;
    }

    for (const field of ['fixture_id', 'prompt_id', 'description']) {
      if (typeof parsed[field] !== 'string' || !parsed[field].trim()) {
        errors.push(`[Invariant 4] ${relPath}: missing or empty string field "${field}".`);
      }
    }

    if (
      promptIds.size > 0 &&
      typeof parsed.prompt_id === 'string' &&
      !promptIds.has(parsed.prompt_id)
    ) {
      errors.push(
        `[Invariant 4] ${relPath}: prompt_id "${parsed.prompt_id}" does not match any docs/prompts/*.prompt.md id.`
      );
    }

    if (!isPlainObject(parsed.input)) {
      errors.push(`[Invariant 4] ${relPath}: field "input" must be a JSON object.`);
    }

    const constraints = parsed.expected_constraints;
    if (!isPlainObject(constraints)) {
      errors.push(`[Invariant 4] ${relPath}: field "expected_constraints" must be a JSON object.`);
    } else {
      if (
        !Array.isArray(constraints.flat_schema_required_keys) ||
        constraints.flat_schema_required_keys.length === 0 ||
        constraints.flat_schema_required_keys.some((k) => typeof k !== 'string' || !k.trim())
      ) {
        errors.push(
          `[Invariant 4] ${relPath}: expected_constraints.flat_schema_required_keys must be a non-empty string array.`
        );
      }
      if (!isPlainObject(constraints.app_side_length_bounds)) {
        errors.push(
          `[Invariant 4] ${relPath}: expected_constraints.app_side_length_bounds must be an object.`
        );
      }
      if (constraints.forbid_pii !== true) {
        errors.push(`[Invariant 4] ${relPath}: expected_constraints.forbid_pii must be true.`);
      }
    }

    inspectFixtureValue(parsed, '$', errors, relPath);
  }

  // Invariant 5: Zero committed `.agents/mcp_config.json` files
  if (checkGit) {
    try {
      const output = execFileSync(
        'git',
        ['ls-files', '--', '.agents/mcp_config.json', '**/.agents/mcp_config.json'],
        { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
      ).trim();
      if (output) {
        for (const tracked of output.split(/\r?\n/).filter(Boolean)) {
          errors.push(`[Invariant 5] Tracked forbidden MCP config file committed: ${tracked}`);
        }
      }
    } catch {
      const fallbackPath = path.join(rootDir, '.agents', 'mcp_config.json');
      if (existsSync(fallbackPath)) {
        errors.push('[Invariant 5] Forbidden file present: .agents/mcp_config.json');
      }
    }
  } else {
    const allFiles = collectFilesRecursive(rootDir);
    for (const filePath of allFiles) {
      const norm = path.relative(rootDir, filePath).replace(/\\/g, '/');
      if (norm === '.agents/mcp_config.json' || norm.endsWith('/.agents/mcp_config.json')) {
        errors.push(`[Invariant 5] Forbidden MCP config file present: ${norm}`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    todayIso,
    counts: {
      prompts: promptFiles.length,
      fixtures: fixtureFiles.length,
      scannedFiles,
    },
    errors,
  };
}

function main() {
  const result = runPromptAssetAudit();
  if (!result.ok) {
    console.error(
      `[audit:prompts] FAIL (${result.errors.length} issue(s) across ${result.counts.prompts} prompt(s), ${result.counts.fixtures} fixture(s), ${result.counts.scannedFiles} scanned file(s)):`
    );
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `[audit:prompts] PASS — ${result.counts.prompts} prompt(s), ${result.counts.fixtures} fixture(s), ${result.counts.scannedFiles} scanned file(s), 0 errors (date: ${result.todayIso}).`
  );
}

const isDirectExecution =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectExecution) {
  main();
}
