/** @type {import("dependency-cruiser").IConfiguration} */
const config = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Prevent circular dependencies across src/, app/, and convex/ modules.',
      from: {},
      to: {
        circular: true,
      },
    },
    {
      name: 'no-vision-runtime-in-domain',
      severity: 'error',
      comment:
        'ADR-002 / DIP: Pure src/domain modules must stay free of vision runtimes, UI components, themes, weights, and platform SDKs.',
      from: { path: '^src/domain' },
      to: {
        path: [
          '^src/(adapters|services|components|providers|theme)',
          '^app/',
          '^weights/',
          '^node_modules/(onnxruntime|react-native-fast-tflite|expo-camera|react-native|react|convex|@clerk)',
        ],
      },
    },
    {
      name: 'no-vision-runtime-in-offline-sync',
      severity: 'error',
      comment:
        'ADR-001: Pure offline sync state machine must stay runnable in Node without React Native or vision runtime imports.',
      from: { path: '^src/services/offlineSyncService\\.ts$' },
      to: {
        path: [
          '^src/(adapters/vision|components)',
          '^app/',
          '^node_modules/(onnxruntime|react-native-fast-tflite|expo-camera|react-native)',
        ],
      },
    },
    {
      name: 'no-ui-in-services-or-adapters',
      severity: 'error',
      comment: 'Services and DIP adapters must never import screens, UI components, or React providers.',
      from: { path: '^src/(services|adapters)' },
      to: {
        path: ['^app/', '^src/components/', '^src/providers/'],
      },
    },
    {
      name: 'no-direct-vision-runtime-in-screens',
      severity: 'error',
      comment: 'DIP: Screens must route inference through src/services/yoloService.ts or YieldInferenceAdapter, never raw ONNX/TFLite runtimes.',
      from: { path: '^app/' },
      to: {
        path: ['^node_modules/(onnxruntime|react-native-fast-tflite)'],
      },
    },
    {
      name: 'convex-no-mobile-ui-or-vision-runtime',
      severity: 'error',
      comment:
        'Convex serverless functions may share src/domain/contracts/ only — never mobile UI, providers, adapters, or native vision runtimes.',
      from: { path: '^convex/' },
      to: {
        path: [
          '^app/',
          '^src/(components|providers|adapters|services|theme)',
          '^node_modules/(onnxruntime|react-native|expo)',
        ],
      },
    },
  ],
  options: {
    doNotFollow: {
      path: 'node_modules',
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: 'tsconfig.json',
    },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default'],
    },
  },
};

export default config;
