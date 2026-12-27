/**
 * Content: Targeted StrykerJS mutation testing configuration for WalnutIQ pure domain logic.
 * Functions: None (default-exported configuration object)
 */
/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
const config = {
  mutate: [
    'src/domain/contracts/moisture.ts',
    'src/domain/vision/yieldMath.ts',
  ],
  ignorePatterns: [
    'docs',
    'research',
    '.agents',
    '.maestro',
    '.expo',
    '.licenses',
    'assets',
    'weights',
    'test-results',
    '.stryker-tmp',
    'app',
    'convex',
    'backend',
  ],
  concurrency: 4,
  testRunner: 'command',
  commandRunner: {
    command:
      'node --experimental-strip-types --test tests/moistureContract.test.ts tests/yieldInference.test.ts tests/propertyAndBoundary.test.ts',
  },
  coverageAnalysis: 'off',
  reporters: ['clear-text', 'progress'],
  tempDirName: '.stryker-tmp',
  thresholds: {
    high: 80,
    low: 65,
    break: 60,
  },
};

export default config;
