export type MachineTier =
  | 'high_gpu'
  | 'mid_gpu'
  | 'entry_gpu_or_mps'
  | 'cpu_only';

export type DatasetMode = 'canopy' | 'ground' | 'classify';
export type YoloArch = 'yolov8' | 'yolo11' | 'yolo26';
export type YoloScale = 'n' | 's' | 'm';

export interface MachineCapabilities {
  os: string;
  pythonVersion: string;
  cpu: {
    physicalCores: number;
    logicalThreads: number;
    recommendedWorkers: number;
  };
  memory: {
    totalRamGb: number;
    availableRamGb: number;
  };
  disk: {
    freeGb: number;
  };
  accelerator: {
    type: 'cuda' | 'mps' | 'cpu';
    deviceArg: string;
    gpuName: string | null;
    vramGb: number;
    cudaVersion: string | null;
    mpsAvailable: boolean;
  };
  packages: {
    torchVersion: string;
    ultralyticsVersion: string;
    supportedArchs: Record<YoloArch, boolean>;
    yolo26Note: string;
  };
  machineTier: MachineTier;
  recommendedDefaults: {
    device: string;
    arch: YoloArch;
    size: YoloScale;
    batch: number;
    nbs: number;
    imgsz: number;
    workers: number;
    amp: boolean;
    cache: 'false' | 'ram' | 'disk';
  };
}

export interface DatasetCheckResponse {
  mode: DatasetMode;
  status: 'PASS' | 'WARN' | 'BLOCK';
  dataYaml: string;
  datasetPath: string;
  splits: {
    trainImages: number;
    valImages: number;
    testImages: number;
    trainPct: number;
    valPct: number;
    testPct: number;
  };
  integrity: {
    totalImages: number;
    labeledImages: number;
    backgroundImages: number;
    backgroundPct: number;
    missingLabelsCount: number;
    orphanLabelsCount: number;
    corruptImagesCount: number;
    corruptImages: string[];
    invalidLabelLinesCount: number;
    invalidLabelLines: string[];
  };
  classBalance: {
    classId: number;
    name: string;
    boxes: number;
  }[];
  messages: {
    level: 'info' | 'warn' | 'error';
    text: string;
  }[];
}

export interface TrainingHyperparameters {
  mode: DatasetMode;
  arch: YoloArch;
  size: YoloScale;
  trainPct: number;
  valPct: number;
  testPct: number;
  splitSeed: number;
  epochs: number;
  patience: number;
  batch: number;
  nbs: number;
  freeze: number;
  imgsz: 416 | 512 | 640 | 960;
  device: string;
  workers: number;
  optimizer: 'auto' | 'SGD' | 'AdamW' | 'MuSGD';
  lr0: string;
  amp: boolean;
  cache: 'false' | 'ram' | 'disk';
  augmentPreset:
    | 'orchard_default'
    | 'canopy_dense'
    | 'ground_rotate'
    | 'smoke_minimal';
  customDataYaml: string;
  customWeights: string;
  smokeTest: boolean;
}

export interface GuidanceMessage {
  level: 'ok' | 'warn' | 'block';
  text: string;
}

export interface GuidanceResult {
  datasetTierLabel: string;
  iterationsPerEpoch: number;
  optimizerStepsPerEpoch: number;
  accumulateSteps: number;
  totalIterations: number;
  estimatedVramGb: string;
  estimatedDuration: string;
  recommendedSummary: string;
  splitValid: boolean;
  localCanRun: boolean;
  messages: GuidanceMessage[];
}

export type TrainingPresetId = 'smoke_test' | 'recommended_local' | 'production_gold';

export const DEFAULT_TRAINING_HYPERPARAMETERS: TrainingHyperparameters = {
  mode: 'canopy',
  arch: 'yolo11',
  size: 's',
  trainPct: 80,
  valPct: 15,
  testPct: 5,
  splitSeed: 42,
  epochs: 50,
  patience: 20,
  batch: 16,
  nbs: 64,
  freeze: 0,
  imgsz: 640,
  device: 'auto',
  workers: 4,
  optimizer: 'auto',
  lr0: '',
  amp: true,
  cache: 'false',
  augmentPreset: 'orchard_default',
  customDataYaml: '',
  customWeights: '',
  smokeTest: false,
};

export function resolveCheckpointName(
  arch: YoloArch,
  size: YoloScale,
  mode: DatasetMode,
  customWeights?: string
): string {
  if (customWeights && customWeights.trim()) return customWeights.trim();
  if (mode === 'classify') return `${arch}${size}-cls.pt`;
  return `${arch}${size}.pt`;
}

export function buildPresetHyperparameters(
  preset: TrainingPresetId,
  current: TrainingHyperparameters,
  capabilities: MachineCapabilities | null,
  datasetCheck: DatasetCheckResponse | null
): TrainingHyperparameters {
  const tier = capabilities?.machineTier ?? 'cpu_only';
  const totalImages = datasetCheck?.integrity.totalImages ?? 0;
  const yolo26Supported = capabilities?.packages.supportedArchs.yolo26 ?? false;
  const preferredArch: YoloArch = yolo26Supported ? 'yolo26' : 'yolo11';
  const defaultScale: YoloScale = current.mode === 'canopy' ? 's' : 'n';
  const safeWorkers = capabilities?.cpu.recommendedWorkers ?? 2;

  if (preset === 'smoke_test') {
    const cpuOnly = tier === 'cpu_only';
    return {
      ...current,
      arch: yolo26Supported ? 'yolo26' : 'yolo11',
      size: 'n',
      trainPct: totalImages > 0 && totalImages < 150 ? 70 : 80,
      valPct: totalImages > 0 && totalImages < 150 ? 20 : 15,
      testPct: totalImages > 0 && totalImages < 150 ? 10 : 5,
      epochs: cpuOnly ? 5 : 10,
      patience: 5,
      batch: cpuOnly || tier === 'entry_gpu_or_mps' ? 4 : 8,
      nbs: 64,
      freeze: 10,
      imgsz: cpuOnly ? 416 : 640,
      device: capabilities?.recommendedDefaults.device ?? 'auto',
      workers: cpuOnly ? Math.min(2, safeWorkers) : safeWorkers,
      amp: tier !== 'cpu_only',
      cache: 'false',
      augmentPreset: 'smoke_minimal',
      smokeTest: true,
    };
  }

  if (preset === 'production_gold') {
    return {
      ...current,
      arch: preferredArch,
      size: defaultScale,
      trainPct: totalImages >= 5000 ? 85 : 80,
      valPct: totalImages >= 5000 ? 10 : 15,
      testPct: 5,
      epochs: 120,
      patience: 25,
      batch: tier === 'high_gpu' ? 16 : tier === 'mid_gpu' ? 16 : 8,
      nbs: 64,
      freeze: 0,
      imgsz: current.mode === 'canopy' && tier === 'high_gpu' ? 640 : 640,
      device: capabilities?.recommendedDefaults.device ?? 'auto',
      workers: safeWorkers,
      amp: tier !== 'cpu_only',
      cache:
        tier !== 'cpu_only' && (capabilities?.memory.availableRamGb ?? 0) >= 12
          ? 'ram'
          : 'false',
      augmentPreset: 'orchard_default',
      smokeTest: false,
    };
  }

  // recommended_local: tune by Machine Tier x Dataset Size
  const isTiny = totalImages > 0 && totalImages < 150;
  const isStarter = totalImages >= 150 && totalImages < 600;
  const isCpu = tier === 'cpu_only';

  return {
    ...current,
    arch: isCpu ? 'yolo11' : preferredArch,
    size: isCpu || tier === 'entry_gpu_or_mps' ? 'n' : defaultScale,
    trainPct: isTiny ? 70 : totalImages >= 5000 ? 85 : 80,
    valPct: isTiny ? 20 : totalImages >= 5000 ? 10 : 15,
    testPct: isTiny ? 10 : 5,
    epochs: isCpu ? 10 : isTiny ? 15 : isStarter ? 50 : 100,
    patience: isCpu || isTiny ? 10 : isStarter ? 15 : 20,
    batch:
      tier === 'high_gpu'
        ? 16
        : tier === 'mid_gpu'
          ? 8
          : tier === 'entry_gpu_or_mps'
            ? 4
            : 4,
    nbs: 64,
    freeze: isTiny || isStarter || isCpu ? 10 : 0,
    imgsz: isCpu ? 416 : 640,
    device: capabilities?.recommendedDefaults.device ?? 'auto',
    workers: safeWorkers,
    amp: !isCpu,
    cache: !isCpu && (capabilities?.memory.availableRamGb ?? 0) >= 12 ? 'ram' : 'false',
    augmentPreset: 'orchard_default',
    smokeTest: isCpu || isTiny,
  };
}

export function computeTrainingGuidance(
  params: TrainingHyperparameters,
  capabilities: MachineCapabilities | null,
  datasetCheck: DatasetCheckResponse | null,
  fallbackReadyCount: number
): GuidanceResult {
  const trainImages =
    datasetCheck?.splits.trainImages && datasetCheck.splits.trainImages > 0
      ? datasetCheck.splits.trainImages
      : Math.max(1, Math.round(fallbackReadyCount * (params.trainPct / 100)));
  const valImages = datasetCheck?.splits.valImages ?? 0;
  const totalImages = datasetCheck?.integrity.totalImages ?? fallbackReadyCount;

  const safeBatch = Math.max(1, params.batch || 1);
  const safeNbs = Math.max(safeBatch, params.nbs || safeBatch);
  const safeEpochs = Math.max(1, params.epochs || 1);

  const iterationsPerEpoch = Math.ceil(trainImages / safeBatch);
  const accumulateSteps = Math.max(1, Math.round(safeNbs / safeBatch));
  const optimizerStepsPerEpoch = Math.max(
    1,
    Math.ceil(iterationsPerEpoch / accumulateSteps)
  );
  const totalIterations = iterationsPerEpoch * safeEpochs;

  let datasetTierLabel = 'No Dataset Verified Yet';
  if (totalImages > 0 && totalImages < 150) {
    datasetTierLabel = `Tiny / Smoke Tier (${totalImages} imgs)`;
  } else if (totalImages >= 150 && totalImages < 600) {
    datasetTierLabel = `Starter Tier (${totalImages} imgs)`;
  } else if (totalImages >= 600 && totalImages < 2000) {
    datasetTierLabel = `Balanced Orchard Tier (${totalImages} imgs)`;
  } else if (totalImages >= 2000) {
    datasetTierLabel = `Production Gold Tier (${totalImages} imgs)`;
  }

  const baseScaleVram =
    params.size === 'm' ? 3.4 : params.size === 's' ? 2.1 : 1.3;
  const resFactor = Math.pow(params.imgsz / 640, 2);
  const batchFactor = safeBatch / 8;
  const ampFactor = params.amp ? 0.65 : 1.0;
  const estVramMid = Math.max(
    0.9,
    0.8 + baseScaleVram * resFactor * batchFactor * ampFactor
  );
  const estimatedVramGb =
    capabilities?.machineTier === 'cpu_only' || params.device === 'cpu'
      ? 'System RAM (CPU mode)'
      : `~${estVramMid.toFixed(1)}–${(estVramMid * 1.25).toFixed(1)} GB VRAM`;

  const tier = capabilities?.machineTier ?? 'cpu_only';
  const secPerIter =
    tier === 'high_gpu'
      ? 0.09
      : tier === 'mid_gpu'
        ? 0.18
        : tier === 'entry_gpu_or_mps'
          ? 0.45
          : 2.8;
  const imgszScale = Math.pow(params.imgsz / 640, 1.8);
  const freezeSpeedup = params.freeze >= 10 ? 0.65 : 1.0;
  const estMinutes =
    (totalIterations * secPerIter * imgszScale * freezeSpeedup) / 60;
  const estimatedDuration =
    estMinutes < 1
      ? '< 1 min'
      : estMinutes < 60
        ? `~${Math.round(estMinutes)} min`
        : `~${(estMinutes / 60).toFixed(1)} hrs`;

  const splitSum = params.trainPct + params.valPct + params.testPct;
  const splitValid =
    Math.abs(splitSum - 100) <= 0.01 &&
    params.trainPct >= 50 &&
    params.valPct >= 5 &&
    params.testPct >= 0;

  const messages: GuidanceMessage[] = [];
  let localCanRun = true;

  if (!splitValid) {
    messages.push({
      level: 'block',
      text: `Split percentages must sum to 100% (currently ${splitSum}%), with Train >= 50% and Val >= 5%.`,
    });
  }

  if (datasetCheck) {
    if (datasetCheck.status === 'BLOCK') {
      localCanRun = false;
      messages.push({
        level: 'block',
        text: 'Dataset Health Check returned BLOCK. Fix missing YAML/images/labels below before launching local training.',
      });
    } else if (valImages > 0 && valImages < 10) {
      messages.push({
        level: 'warn',
        text: `Validation split only has ${valImages} images. Raise Val % (e.g. 20%) or label more samples so mAP50 is stable.`,
      });
    }

    if (
      params.mode !== 'classify' &&
      datasetCheck.integrity.backgroundImages > 0 &&
      datasetCheck.integrity.backgroundPct < 3
    ) {
      messages.push({
        level: 'warn',
        text: `Background ratio is ${datasetCheck.integrity.backgroundPct.toFixed(1)}%. Keeping 5-10% blank empty-orchard photos helps suppress false positives.`,
      });
    }

    if (datasetCheck.classBalance.length >= 2) {
      const counts = datasetCheck.classBalance
        .map((c) => c.boxes)
        .filter((b) => b > 0);
      if (counts.length >= 2) {
        const ratio = Math.max(...counts) / Math.max(1, Math.min(...counts));
        if (ratio > 5) {
          messages.push({
            level: 'warn',
            text: `Class imbalance detected (${ratio.toFixed(1)}:1 ratio across walnut classes). Add more minority-class photos or labels in Tabs 1-3.`,
          });
        }
      }
    }
  } else {
    messages.push({
      level: 'warn',
      text: 'Click "Verify Dataset" above to validate YAML paths, bounding boxes, and true image counts before training.',
    });
  }

  if (
    params.arch === 'yolo26' &&
    capabilities &&
    !capabilities.packages.supportedArchs.yolo26
  ) {
    messages.push({
      level: 'block',
      text: `Installed Ultralytics (${capabilities.packages.ultralyticsVersion}) does not support YOLO26 locally. Upgrade with \`pip install -U ultralytics\`, switch to YOLO11/YOLOv8, or run YOLO26 on Google Colab.`,
    });
  }

  if (tier === 'cpu_only' && (params.epochs > 15 || totalIterations > 2500)) {
    messages.push({
      level: 'warn',
      text: `No NVIDIA/MPS GPU detected (CPU Only). ${totalIterations.toLocaleString()} iterations (~${estimatedDuration}) will be slow locally — click "Quick Smoke Test" (5-10 epochs) locally or copy the Colab command for GPU speed.`,
    });
  }

  if (
    tier === 'entry_gpu_or_mps' &&
    (safeBatch > 8 || params.imgsz >= 960)
  ) {
    messages.push({
      level: 'warn',
      text: `Entry GPU/MPS memory risk: lower batch to 4-8 (keep nbs=64) and imgsz <= 640 to avoid CUDA/MPS out-of-memory errors.`,
    });
  }

  if (tier === 'mid_gpu' && params.imgsz === 960 && safeBatch >= 16) {
    messages.push({
      level: 'warn',
      text: 'imgsz=960 with batch >= 16 may exceed 6-8 GB VRAM. Try batch=8 or imgsz=640.',
    });
  }

  if (totalImages >= 600 && params.freeze >= 10) {
    messages.push({
      level: 'warn',
      text: `You have ${totalImages} images with freeze=${params.freeze}. Consider freeze=0 so backbone layers fully adapt to walnut textures.`,
    });
  }

  if (totalImages > 0 && totalImages < 150 && params.freeze === 0 && !params.smokeTest) {
    messages.push({
      level: 'warn',
      text: `Small dataset (${totalImages} images) with freeze=0 risks overfitting. Try freeze=10 or import Step 4 WalnutData.`,
    });
  }

  if (messages.length === 0) {
    messages.push({
      level: 'ok',
      text: `Configuration looks balanced for ${datasetTierLabel} on ${capabilities?.accelerator.gpuName || 'your machine'}.`,
    });
  }

  const recommendedSummary =
    tier === 'cpu_only'
      ? `Recommended locally: Quick Smoke Test (yolo11n / yolov8n, 5-10 epochs, imgsz=416, freeze=10), then run full 100+ epochs on Google Colab GPU.`
      : `Recommended on ${capabilities?.accelerator.gpuName || 'GPU'}: ${
          capabilities?.packages.supportedArchs.yolo26 ? 'YOLO26' : 'YOLO11'
        } (${params.mode === 'canopy' ? 'Small s' : 'Nano n'}), imgsz=${
          params.imgsz
        }, batch=${capabilities?.recommendedDefaults.batch ?? 16} (nbs=64).`;

  return {
    datasetTierLabel,
    iterationsPerEpoch,
    optimizerStepsPerEpoch,
    accumulateSteps,
    totalIterations,
    estimatedVramGb,
    estimatedDuration,
    recommendedSummary,
    splitValid,
    localCanRun,
    messages,
  };
}

export function buildColabCommand(params: TrainingHyperparameters): string {
  const task = params.mode === 'classify' ? 'classify' : 'detect';
  const dataArg =
    params.customDataYaml.trim() ||
    (params.mode === 'canopy'
      ? 'backend/yolo/configs/walnut_canopy.yaml'
      : params.mode === 'ground'
        ? 'backend/yolo/configs/walnut_ground.yaml'
        : 'backend/yolo/datasets/walnut_classify');
  const modelArg = resolveCheckpointName(
    params.arch,
    params.size,
    params.mode,
    params.customWeights
  );

  const args = [
    `!yolo ${task} train`,
    `data=${dataArg}`,
    `model=${modelArg}`,
    `epochs=${params.epochs}`,
    `patience=${params.patience}`,
    `batch=${params.batch}`,
    `nbs=${params.nbs}`,
    `imgsz=${params.imgsz}`,
  ];
  if (params.freeze > 0) args.push(`freeze=${params.freeze}`);
  if (params.optimizer !== 'auto') args.push(`optimizer=${params.optimizer}`);
  if (params.lr0.trim()) args.push(`lr0=${params.lr0.trim()}`);
  if (params.cache !== 'false') args.push(`cache=${params.cache}`);
  if (!params.amp) args.push('amp=False');

  const installNote =
    params.arch === 'yolo26'
      ? '!pip install -U ultralytics'
      : '!pip install ultralytics';

  return `${installNote}\n${args.join(' ')}`;
}
