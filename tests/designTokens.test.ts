import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { DarkColors, LightColors, type AppColorPalette } from '../src/theme/colors.ts';

type TokenNode = {
  $value?: unknown;
  $type?: string;
  $extensions?: { tsPath?: string };
  [key: string]: unknown;
};

function collectTsPathTokens(
  node: unknown,
  out: Map<string, string> = new Map()
): Map<string, string> {
  if (!node || typeof node !== 'object') return out;
  const candidate = node as TokenNode;
  if (
    typeof candidate.$value === 'string' &&
    typeof candidate.$extensions?.tsPath === 'string'
  ) {
    out.set(candidate.$extensions.tsPath, candidate.$value.trim());
    return out;
  }
  for (const [key, value] of Object.entries(candidate)) {
    if (key.startsWith('$')) continue;
    collectTsPathTokens(value, out);
  }
  return out;
}

function flattenPalette(
  prefix: string,
  palette: AppColorPalette,
  out: Map<string, string> = new Map()
): Map<string, string> {
  for (const [group, entries] of Object.entries(palette)) {
    for (const [tokenKey, tokenValue] of Object.entries(
      entries as Record<string, string>
    )) {
      out.set(`${prefix}.${group}.${tokenKey}`, tokenValue.trim());
    }
  }
  return out;
}

const rootDir = process.cwd();
const tokensJson = JSON.parse(
  readFileSync(path.join(rootDir, 'docs/ux/design-tokens.json'), 'utf8')
) as Record<string, any>;

const runtimeMap = new Map<string, string>();
flattenPalette('LightColors', LightColors, runtimeMap);
flattenPalette('DarkColors', DarkColors, runtimeMap);

test('every design-tokens.json tsPath token matches src/theme/colors.ts verbatim', () => {
  const tokenMap = collectTsPathTokens(tokensJson);
  assert.equal(
    tokenMap.size,
    78,
    `Expected 78 mapped color tokens (39 LightColors + 39 DarkColors), found ${tokenMap.size}`
  );

  for (const [tsPath, tokenValue] of tokenMap.entries()) {
    assert.equal(
      runtimeMap.has(tsPath),
      true,
      `Missing runtime token ${tsPath} in src/theme/colors.ts`
    );
    assert.equal(
      runtimeMap.get(tsPath),
      tokenValue,
      `Value drift detected for ${tsPath}: src/theme/colors.ts != docs/ux/design-tokens.json`
    );
  }
});

test('every color leaf in LightColors and DarkColors is tracked in design-tokens.json', () => {
  const tokenMap = collectTsPathTokens(tokensJson);

  for (const tsPath of runtimeMap.keys()) {
    assert.equal(
      tokenMap.has(tsPath),
      true,
      `Untracked theme token ${tsPath} in src/theme/colors.ts (add it to docs/ux/design-tokens.json)`
    );
  }
});

test('design-tokens.json exposes required DTCG groups and WalnutIQ accessibility invariants', () => {
  for (const group of [
    'color',
    'typography',
    'spacing',
    'radius',
    'breakpoints',
    'accessibility',
  ]) {
    assert.equal(
      typeof tokensJson[group],
      'object',
      `Missing top-level DTCG token group: ${group}`
    );
  }

  assert.equal(tokensJson.accessibility.minTouchTarget.$value, '48px');
  assert.equal(tokensJson.accessibility.glovedTouchTarget.$value, '56px');
  assert.equal(
    tokensJson.accessibility.cvLowConfidenceAmberThreshold.$value,
    0.75
  );
});
