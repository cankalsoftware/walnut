import React, { useEffect, useMemo, useState } from 'react';
import { WebHelpButton } from './HelpModal';
import { TRAINING_HELP } from '../data/trainingHelpContent';
import {
  buildColabCommand,
  buildPresetHyperparameters,
  computeTrainingGuidance,
  DatasetCheckResponse,
  DatasetMode,
  DEFAULT_TRAINING_HYPERPARAMETERS,
  MachineCapabilities,
  resolveCheckpointName,
  TrainingHyperparameters,
  YoloArch,
  YoloScale,
} from '../utils/trainingGuidance';

interface LocalTrainingTabProps {
  workerUrl: string;
  workerToken: string;
  workerOnline: boolean;
  colabUrl: string;
  jobStatus: {
    activeJob: string | null;
    status: string;
    lastBestWeights?: string | null;
    logs: string[];
  } | null;
  readyCount: number;
  runJob: (
    endpoint: string,
    payload: Record<string, unknown>,
    label: string
  ) => Promise<void>;
  onRefreshStatus: () => void;
  onNotice: (msg: string) => void;
  onJumpToTab: (tab: 'scrape' | 'clip' | 'label' | 'import' | 'train') => void;
  styles: Record<string, React.CSSProperties>;
}

const ARCH_OPTIONS: { id: YoloArch; label: string; badge: string }[] = [
  { id: 'yolov8', label: 'YOLOv8', badge: 'Baseline' },
  { id: 'yolo11', label: 'YOLO11', badge: 'C2PSA Attention' },
  { id: 'yolo26', label: 'YOLO26', badge: 'NMS-Free + STAL' },
];

const SCALE_OPTIONS: { id: YoloScale; label: string }[] = [
  { id: 'n', label: 'Nano (n)' },
  { id: 's', label: 'Small (s)' },
  { id: 'm', label: 'Medium (m)' },
];

export function LocalTrainingTab({
  workerUrl,
  workerToken,
  workerOnline,
  colabUrl,
  jobStatus,
  readyCount,
  runJob,
  onRefreshStatus,
  onNotice,
  onJumpToTab,
  styles,
}: LocalTrainingTabProps) {
  const [params, setParams] = useState<TrainingHyperparameters>(
    DEFAULT_TRAINING_HYPERPARAMETERS
  );
  const [capabilities, setCapabilities] = useState<MachineCapabilities | null>(
    null
  );
  const [capLoading, setCapLoading] = useState(false);
  const [capError, setCapError] = useState<string | null>(null);

  const [datasetCheck, setDatasetCheck] =
    useState<DatasetCheckResponse | null>(null);
  const [checkLoading, setCheckLoading] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [execTarget, setExecTarget] = useState<'local' | 'colab'>('local');
  const [exportFormat, setExportFormat] = useState<'tflite' | 'onnx' | 'pt_only'>(
    'tflite'
  );
  const [weightsToExport, setWeightsToExport] = useState('');

  const authHeaders = () => {
    const h: Record<string, string> = {};
    if (workerToken.trim()) h['x-admin-token'] = workerToken.trim();
    return h;
  };

  const fetchCapabilities = async (refresh = false) => {
    setCapLoading(true);
    setCapError(null);
    try {
      const res = await fetch(
        `${workerUrl}/api/system/capabilities${refresh ? '?refresh=true' : ''}`,
        { headers: authHeaders() }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: MachineCapabilities = await res.json();
      setCapabilities(json);
    } catch (err) {
      setCapError(
        `Unable to detect hardware at ${workerUrl} (${err instanceof Error ? err.message : 'offline'}). Ensure backend/server.py is running.`
      );
    } finally {
      setCapLoading(false);
    }
  };

  const fetchDatasetCheck = async (
    mode: DatasetMode = params.mode,
    dataYaml: string = params.customDataYaml
  ) => {
    setCheckLoading(true);
    setCheckError(null);
    try {
      const qs = new URLSearchParams({ mode });
      if (dataYaml.trim()) qs.set('data_yaml', dataYaml.trim());
      const res = await fetch(
        `${workerUrl}/api/training/dataset-check?${qs.toString()}`,
        { headers: authHeaders() }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: DatasetCheckResponse = await res.json();
      setDatasetCheck(json);
    } catch (err) {
      setCheckError(
        `Dataset verification failed (${err instanceof Error ? err.message : 'worker offline'}).`
      );
    } finally {
      setCheckLoading(false);
    }
  };

  useEffect(() => {
    if (workerOnline && !capabilities && !capLoading) {
      void fetchCapabilities(false);
    }
  }, [workerOnline]);

  useEffect(() => {
    if (workerOnline) {
      void fetchDatasetCheck(params.mode, params.customDataYaml);
    }
  }, [workerOnline, params.mode]);

  useEffect(() => {
    if (jobStatus?.lastBestWeights) {
      setWeightsToExport(jobStatus.lastBestWeights);
    }
  }, [jobStatus?.lastBestWeights]);

  const guidance = useMemo(
    () => computeTrainingGuidance(params, capabilities, datasetCheck, readyCount),
    [params, capabilities, datasetCheck, readyCount]
  );

  const colabCommand = useMemo(() => buildColabCommand(params), [params]);

  const checkpointName = resolveCheckpointName(
    params.arch,
    params.size,
    params.mode,
    params.customWeights
  );

  const trainingLogs = useMemo(
    () =>
      (jobStatus?.logs ?? []).filter(
        (line) =>
          line.includes('[WalnutIQ YOLO]') ||
          line.includes('[Train]') ||
          line.includes('START JOB: Train') ||
          line.includes('START JOB: Smoke Test') ||
          line.includes('START JOB: Export') ||
          line.includes('[Weights]') ||
          line.includes('[System]') ||
          line.toLowerCase().includes('epoch') ||
          line.toLowerCase().includes('ultralytics')
      ),
    [jobStatus?.logs]
  );

  const liveProgress = useMemo(() => {
    for (let i = trainingLogs.length - 1; i >= 0; i -= 1) {
      const line = trainingLogs[i];
      const match = line.match(
        /\[Train\]\s+Progress\s+(\d+)\/(\d+)\s+\((\d+)%\)(?:\s*\|\s*(.+))?/i
      );
      if (match) {
        return {
          epoch: Number(match[1]),
          total: Number(match[2]),
          pct: Math.min(100, Math.max(0, Number(match[3]))),
          detail: match[4] ? match[4].trim() : '',
        };
      }
    }
    return null;
  }, [trainingLogs]);

  const isRunning = jobStatus?.status === 'RUNNING';

  const applyPreset = (
    presetId: 'smoke_test' | 'recommended_local' | 'production_gold'
  ) => {
    const next = buildPresetHyperparameters(
      presetId,
      params,
      capabilities,
      datasetCheck
    );
    setParams(next);
    onNotice(
      presetId === 'smoke_test'
        ? 'Applied Quick Smoke Test hyperparameters (fast dataset validation).'
        : presetId === 'recommended_local'
          ? 'Applied Recommended Local Setup tuned for your machine & dataset.'
          : 'Applied Production Gold Standard hyperparameters.'
    );
  };

  const handleStopTraining = async () => {
    try {
      const res = await fetch(`${workerUrl}/api/jobs/stop`, {
        method: 'POST',
        headers: authHeaders(),
      });
      const json = await res.json();
      onNotice(
        json.stopped
          ? 'Stop signal sent to local training worker.'
          : json.message || 'No running training job.'
      );
      onRefreshStatus();
    } catch {
      onNotice('Could not contact worker to stop job.');
    }
  };

  const handleApplySplit = async () => {
    if (!guidance.splitValid || params.mode === 'classify') return;
    await runJob(
      '/api/jobs/labeling',
      {
        action: 'finalize_splits',
        target_folder: params.mode,
        train_ratio: Number((params.trainPct / 100).toFixed(4)),
        val_ratio: Number((params.valPct / 100).toFixed(4)),
        test_ratio: Number((params.testPct / 100).toFixed(4)),
        seed: params.splitSeed,
      },
      `Re-Split ${params.mode} (${params.trainPct}/${params.valPct}/${params.testPct}%)`
    );
    setTimeout(() => void fetchDatasetCheck(params.mode, params.customDataYaml), 1200);
  };

  const handleStartLocalTraining = async (forceSmokeTest = false) => {
    const chosenParams = forceSmokeTest
      ? buildPresetHyperparameters('smoke_test', params, capabilities, datasetCheck)
      : params;
    if (forceSmokeTest) {
      setParams(chosenParams);
    }
    if (!guidance.splitValid) {
      onNotice('Fix Train/Val/Test split percentages so they sum to 100% before starting.');
      return;
    }
    await runJob(
      '/api/jobs/train',
      {
        mode: chosenParams.mode,
        arch: chosenParams.arch,
        size: chosenParams.size,
        weights: chosenParams.customWeights.trim() || null,
        data_yaml: chosenParams.customDataYaml.trim() || null,
        epochs: chosenParams.epochs,
        patience: chosenParams.patience,
        batch: chosenParams.batch,
        nbs: chosenParams.nbs,
        imgsz: chosenParams.imgsz,
        freeze: chosenParams.freeze,
        device: chosenParams.device,
        workers: chosenParams.workers,
        optimizer: chosenParams.optimizer,
        lr0: chosenParams.lr0.trim() ? Number(chosenParams.lr0) : null,
        amp: chosenParams.amp,
        cache: chosenParams.cache,
        augment_preset: chosenParams.augmentPreset,
        smoke_test: forceSmokeTest || chosenParams.smokeTest,
      },
      `${forceSmokeTest || chosenParams.smokeTest ? 'Smoke Test' : 'Train'} ${chosenParams.arch.toUpperCase()} (${chosenParams.mode})`
    );
  };

  const handleExportWeights = async () => {
    if (!weightsToExport.trim()) {
      onNotice('Enter or wait for a trained best.pt path before exporting weights.');
      return;
    }
    await runJob(
      '/api/jobs/export-weights',
      {
        mode: params.mode === 'ground' ? 'ground' : 'canopy',
        weights: weightsToExport.trim(),
        format: exportFormat,
        imgsz: params.imgsz,
      },
      `Export ${params.mode} weights (${exportFormat})`
    );
  };

  return (
    <div style={{ ...styles.stepBox, width: '100%', boxSizing: 'border-box', gap: 14 }}>
      {/* Header & Tabs 1-4 -> Tab 5 Lineage */}
      <div style={localStyles.headerRow}>
        <div>
          <h3 style={styles.stepTitle}>
            5. Local &amp; Cloud Training Studio
            <WebHelpButton help={TRAINING_HELP.tabOverview} />
          </h3>
          <p style={{ ...styles.stepDesc, marginBottom: 0 }}>
            Validates datasets created in Tabs 1–4, detects your local hardware, configures{' '}
            <strong>Training Hyperparameters</strong> (YOLOv8 / YOLO11 / YOLO26), and runs
            local smoke tests, full training, or synced Google Colab training.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            style={styles.secondaryBtn}
            onClick={() => onJumpToTab('label')}
          >
            ← Back to Tab 3 (Label &amp; Split)
          </button>
          <button
            type="button"
            style={styles.secondaryBtn}
            onClick={() => onJumpToTab('import')}
          >
            ← Tab 4 (WalnutData)
          </button>
        </div>
      </div>

      {/* SECTION A: MACHINE CAPABILITY DETECTOR */}
      <div style={localStyles.subCard}>
        <div style={localStyles.subCardHeader}>
          <strong style={localStyles.subCardTitle}>
            A. Machine Capabilities &amp; Model Compatibility
            <WebHelpButton help={TRAINING_HELP.machineCapabilities} />
          </strong>
          <button
            type="button"
            style={styles.secondaryBtn}
            disabled={capLoading}
            onClick={() => void fetchCapabilities(true)}
          >
            {capLoading ? 'Detecting...' : 'Re-Detect Hardware'}
          </button>
        </div>

        {capError ? (
          <div style={localStyles.warnBox}>{capError}</div>
        ) : capabilities ? (
          <>
            <div style={localStyles.statGrid}>
              <div style={localStyles.statTile}>
                <div style={localStyles.statLbl}>Accelerator &amp; Tier</div>
                <div style={localStyles.statVal}>
                  {capabilities.accelerator.gpuName || 'CPU Only'}
                </div>
                <div style={localStyles.statSub}>
                  {capabilities.accelerator.type.toUpperCase()} • Tier:{' '}
                  <code>{capabilities.machineTier}</code>
                  {capabilities.accelerator.vramGb > 0
                    ? ` (${capabilities.accelerator.vramGb} GB VRAM)`
                    : ''}
                </div>
              </div>
              <div style={localStyles.statTile}>
                <div style={localStyles.statLbl}>CPU, RAM &amp; Disk</div>
                <div style={localStyles.statVal}>
                  {capabilities.cpu.physicalCores}C/{capabilities.cpu.logicalThreads}T •{' '}
                  {capabilities.memory.totalRamGb} GB RAM
                </div>
                <div style={localStyles.statSub}>
                  Avail RAM: {capabilities.memory.availableRamGb} GB • Disk Free:{' '}
                  {capabilities.disk.freeGb} GB
                </div>
              </div>
              <div style={localStyles.statTile}>
                <div style={localStyles.statLbl}>Runtime Stack</div>
                <div style={localStyles.statVal}>
                  Ultralytics {capabilities.packages.ultralyticsVersion}
                </div>
                <div style={localStyles.statSub}>
                  Python {capabilities.pythonVersion} • PyTorch{' '}
                  {capabilities.packages.torchVersion}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
              {ARCH_OPTIONS.map((a) => {
                const ok = capabilities.packages.supportedArchs[a.id];
                return (
                  <span
                    key={a.id}
                    style={{
                      ...localStyles.badgePill,
                      backgroundColor: ok ? '#E3F2DD' : '#FDECEC',
                      color: ok ? '#1E4620' : '#9B1C1C',
                      borderColor: ok ? '#9BC486' : '#F5A3A3',
                    }}
                  >
                    {ok ? '✓' : '✕'} {a.label} ({a.badge})
                  </span>
                );
              })}
            </div>
            {!capabilities.packages.supportedArchs.yolo26 && (
              <div style={{ fontSize: 11.5, color: '#7A2E2E', marginTop: 6 }}>
                {capabilities.packages.yolo26Note}
              </div>
            )}
          </>
        ) : (
          <div style={{ fontSize: 12, color: '#4A5D43' }}>
            Start your Python worker and click &quot;Re-Detect Hardware&quot; to inspect GPU/CPU specs.
          </div>
        )}
      </div>

      {/* SECTION B: DATASET READINESS & HEALTH CHECK */}
      <div style={localStyles.subCard}>
        <div style={localStyles.subCardHeader}>
          <strong style={localStyles.subCardTitle}>
            B. Dataset Readiness &amp; Health Check ({params.mode})
            <WebHelpButton help={TRAINING_HELP.datasetHealth} />
          </strong>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {datasetCheck && (
              <span
                style={{
                  ...localStyles.badgePill,
                  backgroundColor:
                    datasetCheck.status === 'PASS'
                      ? '#DCFCE7'
                      : datasetCheck.status === 'WARN'
                        ? '#FEF3C7'
                        : '#FEE2E2',
                  color:
                    datasetCheck.status === 'PASS'
                      ? '#166534'
                      : datasetCheck.status === 'WARN'
                        ? '#92400E'
                        : '#991B1B',
                  borderColor:
                    datasetCheck.status === 'PASS'
                      ? '#86EFAC'
                      : datasetCheck.status === 'WARN'
                        ? '#FCD34D'
                        : '#FCA5A5',
                }}
              >
                {datasetCheck.status}
              </span>
            )}
            <button
              type="button"
              style={styles.secondaryBtn}
              disabled={checkLoading}
              onClick={() =>
                void fetchDatasetCheck(params.mode, params.customDataYaml)
              }
            >
              {checkLoading ? 'Checking...' : 'Verify Dataset'}
            </button>
          </div>
        </div>

        {checkError ? (
          <div style={localStyles.warnBox}>{checkError}</div>
        ) : datasetCheck ? (
          <>
            <div style={{ fontSize: 11.5, color: '#3F5A34', marginBottom: 8 }}>
              Config: <code>{datasetCheck.dataYaml}</code> → Path:{' '}
              <code>{datasetCheck.datasetPath || '(unresolved)'}</code>
            </div>
            <div style={localStyles.statGrid}>
              <div style={localStyles.statTile}>
                <div style={localStyles.statLbl}>Split Breakdown</div>
                <div style={localStyles.statVal}>
                  {datasetCheck.splits.trainImages} / {datasetCheck.splits.valImages} /{' '}
                  {datasetCheck.splits.testImages}
                </div>
                <div style={localStyles.statSub}>
                  Train ({datasetCheck.splits.trainPct}%) • Val (
                  {datasetCheck.splits.valPct}%) • Test ({datasetCheck.splits.testPct}%)
                </div>
              </div>
              <div style={localStyles.statTile}>
                <div style={localStyles.statLbl}>Integrity &amp; Labels</div>
                <div style={localStyles.statVal}>
                  {datasetCheck.integrity.totalImages} imgs (
                  {datasetCheck.integrity.backgroundPct}% bg)
                </div>
                <div style={localStyles.statSub}>
                  Missing lbl: {datasetCheck.integrity.missingLabelsCount} • Orphan:{' '}
                  {datasetCheck.integrity.orphanLabelsCount} • Corrupt:{' '}
                  {datasetCheck.integrity.corruptImagesCount} • Bad lines:{' '}
                  {datasetCheck.integrity.invalidLabelLinesCount}
                </div>
              </div>
              <div style={localStyles.statTile}>
                <div style={localStyles.statLbl}>Class Box Counts</div>
                <div style={{ fontSize: 11.5, color: '#1A2616', marginTop: 4 }}>
                  {datasetCheck.classBalance.length === 0 ? (
                    <span style={{ color: '#6B7D65' }}>No classes parsed yet</span>
                  ) : (
                    datasetCheck.classBalance.map((c) => (
                      <div key={c.classId}>
                        <strong>{c.name}</strong>: {c.boxes}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
            {datasetCheck.messages.length > 0 && (
              <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {datasetCheck.messages.map((m, i) => (
                  <div
                    key={i}
                    style={
                      m.level === 'error'
                        ? localStyles.errorBox
                        : m.level === 'warn'
                          ? localStyles.warnBox
                          : localStyles.okBox
                    }
                  >
                    {m.text}
                  </div>
                ))}
                {datasetCheck.status === 'BLOCK' && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {params.mode === 'canopy' && (
                      <button
                        type="button"
                        style={{ ...styles.secondaryBtn, flex: 'none', padding: '5px 10px' }}
                        onClick={() =>
                          setParams((p) => ({
                            ...p,
                            mode: 'ground',
                            size: 'n',
                          }))
                        }
                      >
                        Switch to Ground Picker (walnut_ground.yaml)
                      </button>
                    )}
                    <button
                      type="button"
                      style={{ ...styles.secondaryBtn, flex: 'none', padding: '5px 10px' }}
                      onClick={() => onJumpToTab('label')}
                    >
                      Go to Tab 3 (Label &amp; Split {params.mode})
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div style={{ fontSize: 12, color: '#4A5D43' }}>
            Click &quot;Verify Dataset&quot; to check split counts, YAML paths, and bounding-box integrity.
          </div>
        )}
      </div>

      {/* SECTION C: SMART GUIDANCE & ONE-CLICK PRESETS */}
      <div style={localStyles.subCard}>
        <div style={localStyles.subCardHeader}>
          <strong style={localStyles.subCardTitle}>
            C. Smart Guidance &amp; Quick Presets ({guidance.datasetTierLabel})
          </strong>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              style={styles.pillSwitch}
              onClick={() => applyPreset('smoke_test')}
            >
              Quick Smoke Test (Verify Data)
            </button>
            <button
              type="button"
              style={styles.pillSwitch}
              onClick={() => applyPreset('recommended_local')}
            >
              Recommended Local Setup
            </button>
            <button
              type="button"
              style={styles.pillSwitch}
              onClick={() => applyPreset('production_gold')}
            >
              Production Gold
            </button>
          </div>
        </div>
        <p style={{ margin: '0 0 8px', fontSize: 12.5, color: '#294A1F', fontWeight: 600 }}>
          {guidance.recommendedSummary}
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
          <span style={localStyles.metricPill}>
            Iterations / Epoch: <strong>{guidance.iterationsPerEpoch}</strong>
          </span>
          <span style={localStyles.metricPill}>
            Optimizer Steps / Epoch:{' '}
            <strong>
              {guidance.optimizerStepsPerEpoch} ({guidance.accumulateSteps}x accum.)
            </strong>
          </span>
          <span style={localStyles.metricPill}>
            Total Iterations:{' '}
            <strong>{guidance.totalIterations.toLocaleString()}</strong>
          </span>
          <span style={localStyles.metricPill}>
            Est. Memory: <strong>{guidance.estimatedVramGb}</strong>
          </span>
          <span style={localStyles.metricPill}>
            Est. Time: <strong>{guidance.estimatedDuration}</strong>
          </span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {guidance.messages.map((msg, idx) => (
            <div
              key={idx}
              style={
                msg.level === 'block'
                  ? localStyles.errorBox
                  : msg.level === 'warn'
                    ? localStyles.warnBox
                    : localStyles.okBox
              }
            >
              {msg.text}
            </div>
          ))}
        </div>
      </div>

      {/* SECTION D: TRAINING HYPERPARAMETERS */}
      <div style={localStyles.subCard}>
        <div style={localStyles.subCardHeader}>
          <strong style={localStyles.subCardTitle}>
            D. Training Hyperparameters (Active Checkpoint: <code>{checkpointName}</code>)
          </strong>
          <button
            type="button"
            style={styles.secondaryBtn}
            onClick={() => setAdvancedOpen((p) => !p)}
          >
            {advancedOpen
              ? 'Hide Advanced Hyperparameters ▲'
              : 'Show Advanced Hyperparameters ▼'}
          </button>
        </div>

        {/* Core Hyperparameters */}
        <div style={localStyles.hyperGrid}>
          {/* 1. Data */}
          <div style={localStyles.hyperCell}>
            <label style={localStyles.hyperLabel}>
              Data Target (<code>data</code>)
              <WebHelpButton help={TRAINING_HELP.dataTarget} />
            </label>
            <select
              style={styles.select}
              value={params.mode}
              onChange={(e) =>
                setParams((p) => ({
                  ...p,
                  mode: e.target.value as DatasetMode,
                  size: e.target.value === 'canopy' ? 's' : 'n',
                }))
              }
            >
              <option value="canopy">Canopy Counter (walnut_canopy.yaml)</option>
              <option value="ground">Ground Picker (walnut_ground.yaml)</option>
            </select>
            <div style={localStyles.hyperHint}>
              Uses datasets produced by Tabs 1–4.
            </div>
          </div>

          {/* 2. Model Family & Scale */}
          <div style={localStyles.hyperCell}>
            <label style={localStyles.hyperLabel}>
              Model Architecture &amp; Scale
              <WebHelpButton help={TRAINING_HELP.modelFamilyAndScale} />
            </label>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
              {ARCH_OPTIONS.map((arch) => (
                <button
                  key={arch.id}
                  type="button"
                  style={{
                    ...styles.pillSwitch,
                    ...(params.arch === arch.id ? styles.pillSwitchActive : {}),
                    padding: '5px 10px',
                    fontSize: 11.5,
                  }}
                  onClick={() => setParams((p) => ({ ...p, arch: arch.id }))}
                >
                  {arch.label}
                </button>
              ))}
            </div>
            <select
              style={styles.select}
              value={params.size}
              onChange={(e) =>
                setParams((p) => ({ ...p, size: e.target.value as YoloScale }))
              }
            >
              {SCALE_OPTIONS.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.label} — {params.arch}
                  {sc.id}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Data Split */}
          <div style={localStyles.hyperCell}>
            <label style={localStyles.hyperLabel}>
              Data Split (Train / Val / Test % + Seed)
              <WebHelpButton help={TRAINING_HELP.dataSplit} />
            </label>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="number"
                min={50}
                max={90}
                title="Train %"
                style={{ ...styles.numInput, width: 52 }}
                value={params.trainPct}
                onChange={(e) =>
                  setParams((p) => ({ ...p, trainPct: Number(e.target.value) || 0 }))
                }
              />
              <span>/</span>
              <input
                type="number"
                min={5}
                max={40}
                title="Validation %"
                style={{ ...styles.numInput, width: 52 }}
                value={params.valPct}
                onChange={(e) =>
                  setParams((p) => ({ ...p, valPct: Number(e.target.value) || 0 }))
                }
              />
              <span>/</span>
              <input
                type="number"
                min={0}
                max={30}
                title="Test %"
                style={{ ...styles.numInput, width: 52 }}
                value={params.testPct}
                onChange={(e) =>
                  setParams((p) => ({ ...p, testPct: Number(e.target.value) || 0 }))
                }
              />
              <input
                type="number"
                title="Random Seed"
                style={{ ...styles.numInput, width: 56 }}
                value={params.splitSeed}
                onChange={(e) =>
                  setParams((p) => ({ ...p, splitSeed: Number(e.target.value) || 42 }))
                }
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, gap: 6 }}>
              <span
                style={{
                  fontSize: 11,
                  color: guidance.splitValid ? '#4A5D43' : '#991B1B',
                  fontWeight: 700,
                }}
              >
                Sum: {params.trainPct + params.valPct + params.testPct}%
              </span>
              {params.mode !== 'classify' && (
                <button
                  type="button"
                  style={{ ...styles.secondaryBtn, flex: 'none', padding: '4px 8px' }}
                  disabled={!guidance.splitValid || isRunning}
                  onClick={() => void handleApplySplit()}
                >
                  Re-Apply Split
                </button>
              )}
            </div>
          </div>

          {/* 4. Epochs & Patience */}
          <div style={localStyles.hyperCell}>
            <label style={localStyles.hyperLabel}>
              Epochs &amp; Early Stopping Patience
              <WebHelpButton help={TRAINING_HELP.epochsAndPatience} />
            </label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <div>
                <div style={localStyles.miniLbl}>Epochs</div>
                <input
                  type="number"
                  min={1}
                  max={500}
                  style={{ ...styles.numInput, width: 76 }}
                  value={params.epochs}
                  onChange={(e) =>
                    setParams((p) => ({
                      ...p,
                      epochs: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                />
              </div>
              <div>
                <div style={localStyles.miniLbl}>Patience</div>
                <input
                  type="number"
                  min={1}
                  max={100}
                  style={{ ...styles.numInput, width: 76 }}
                  value={params.patience}
                  onChange={(e) =>
                    setParams((p) => ({
                      ...p,
                      patience: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                />
              </div>
            </div>
            <div style={localStyles.hyperHint}>
              Stops early if Val mAP50 stalls for {params.patience} epochs.
            </div>
          </div>

          {/* 5. Iterations, Batch & NBS */}
          <div style={localStyles.hyperCell}>
            <label style={localStyles.hyperLabel}>
              Iterations, Batch &amp; Nominal Batch (<code>nbs</code>)
              <WebHelpButton help={TRAINING_HELP.iterationsAndBatch} />
            </label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <div>
                <div style={localStyles.miniLbl}>Batch</div>
                <input
                  type="number"
                  min={1}
                  max={128}
                  style={{ ...styles.numInput, width: 72 }}
                  value={params.batch}
                  onChange={(e) =>
                    setParams((p) => ({
                      ...p,
                      batch: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                />
              </div>
              <div>
                <div style={localStyles.miniLbl}>Nominal (nbs)</div>
                <input
                  type="number"
                  min={1}
                  max={256}
                  style={{ ...styles.numInput, width: 76 }}
                  value={params.nbs}
                  onChange={(e) =>
                    setParams((p) => ({
                      ...p,
                      nbs: Math.max(1, Number(e.target.value) || 64),
                    }))
                  }
                />
              </div>
            </div>
            <div style={localStyles.hyperHint}>
              Live: <strong>{guidance.iterationsPerEpoch} iters/epoch</strong> •{' '}
              <strong>{guidance.totalIterations.toLocaleString()} total</strong>
            </div>
          </div>

          {/* 6. Layers & Freeze */}
          <div style={localStyles.hyperCell}>
            <label style={localStyles.hyperLabel}>
              Layers &amp; Freezing (<code>freeze</code>)
              <WebHelpButton help={TRAINING_HELP.layersAndFreeze} />
            </label>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
              {[
                { val: 0, lbl: '0 (All Layers)' },
                { val: 10, lbl: '10 (Backbone)' },
                { val: 22, lbl: '22 (Head)' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  style={{
                    ...styles.pillSwitch,
                    ...(params.freeze === opt.val ? styles.pillSwitchActive : {}),
                    padding: '4px 8px',
                    fontSize: 11,
                  }}
                  onClick={() => setParams((p) => ({ ...p, freeze: opt.val }))}
                >
                  {opt.lbl}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="number"
                min={0}
                max={30}
                style={{ ...styles.numInput, width: 68 }}
                value={params.freeze}
                onChange={(e) =>
                  setParams((p) => ({
                    ...p,
                    freeze: Math.max(0, Math.min(30, Number(e.target.value) || 0)),
                  }))
                }
              />
              <span style={{ fontSize: 11, color: '#3F5A34' }}>
                {params.freeze === 0
                  ? 'Trainable: Backbone + Neck + Head'
                  : params.freeze <= 10
                    ? `Frozen: ${params.freeze} backbone layers`
                    : `Frozen: ${params.freeze} layers (Neck + Head fine-tune)`}
              </span>
            </div>
          </div>
        </div>

        {/* Advanced Hyperparameters */}
        {advancedOpen && (
          <div
            style={{
              ...localStyles.hyperGrid,
              marginTop: 10,
              paddingTop: 10,
              borderTop: '1px solid #DCEAD3',
            }}
          >
            <div style={localStyles.hyperCell}>
              <label style={localStyles.hyperLabel}>
                Image Resolution (<code>imgsz</code>)
                <WebHelpButton help={TRAINING_HELP.imageSize} />
              </label>
              <select
                style={styles.select}
                value={params.imgsz}
                onChange={(e) =>
                  setParams((p) => ({
                    ...p,
                    imgsz: Number(e.target.value) as 416 | 512 | 640 | 960,
                  }))
                }
              >
                <option value={416}>416 px (Fast CPU Smoke Test)</option>
                <option value={512}>512 px (Balanced Low VRAM)</option>
                <option value={640}>640 px (Standard Mobile Export)</option>
                <option value={960}>960 px (High-Crown Canopy, 12GB+ VRAM)</option>
              </select>
            </div>

            <div style={localStyles.hyperCell}>
              <label style={localStyles.hyperLabel}>
                Optimizer &amp; Initial LR (<code>optimizer</code>, <code>lr0</code>)
                <WebHelpButton help={TRAINING_HELP.optimizerAndLr} />
              </label>
              <div style={{ display: 'flex', gap: 6 }}>
                <select
                  style={styles.select}
                  value={params.optimizer}
                  onChange={(e) =>
                    setParams((p) => ({
                      ...p,
                      optimizer: e.target.value as TrainingHyperparameters['optimizer'],
                    }))
                  }
                >
                  <option value="auto">auto</option>
                  <option value="AdamW">AdamW</option>
                  <option value="SGD">SGD</option>
                  <option value="MuSGD">MuSGD (YOLO26)</option>
                </select>
                <input
                  type="text"
                  placeholder="lr0 (blank=auto)"
                  style={{ ...styles.numInput, width: 110 }}
                  value={params.lr0}
                  onChange={(e) => setParams((p) => ({ ...p, lr0: e.target.value }))}
                />
              </div>
            </div>

            <div style={localStyles.hyperCell}>
              <label style={localStyles.hyperLabel}>
                Device, Workers, AMP &amp; Cache
                <WebHelpButton help={TRAINING_HELP.hardwareExecution} />
              </label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                <select
                  style={{ ...styles.select, minWidth: 90 }}
                  value={params.device}
                  onChange={(e) =>
                    setParams((p) => ({ ...p, device: e.target.value }))
                  }
                >
                  <option value="auto">auto</option>
                  <option value="0">cuda:0</option>
                  <option value="mps">mps</option>
                  <option value="cpu">cpu</option>
                </select>
                <input
                  type="number"
                  min={0}
                  max={16}
                  title="Workers"
                  style={{ ...styles.numInput, width: 58 }}
                  value={params.workers}
                  onChange={(e) =>
                    setParams((p) => ({
                      ...p,
                      workers: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                />
                <select
                  style={styles.select}
                  value={params.cache}
                  onChange={(e) =>
                    setParams((p) => ({
                      ...p,
                      cache: e.target.value as 'false' | 'ram' | 'disk',
                    }))
                  }
                >
                  <option value="false">cache=false</option>
                  <option value="ram">cache=ram</option>
                  <option value="disk">cache=disk</option>
                </select>
              </div>
              <label style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="checkbox"
                  checked={params.amp}
                  onChange={(e) =>
                    setParams((p) => ({ ...p, amp: e.target.checked }))
                  }
                />
                <span>Mixed Precision FP16 (AMP)</span>
              </label>
            </div>

            <div style={localStyles.hyperCell}>
              <label style={localStyles.hyperLabel}>
                Orchard Augmentation Preset
                <WebHelpButton help={TRAINING_HELP.augmentPreset} />
              </label>
              <select
                style={styles.select}
                value={params.augmentPreset}
                onChange={(e) =>
                  setParams((p) => ({
                    ...p,
                    augmentPreset: e.target
                      .value as TrainingHyperparameters['augmentPreset'],
                  }))
                }
              >
                <option value="orchard_default">orchard_default (Auto Canopy/Ground)</option>
                <option value="canopy_dense">canopy_dense (Foliage Occlusion)</option>
                <option value="ground_rotate">ground_rotate (45° Rotations + Flip)</option>
                <option value="smoke_minimal">smoke_minimal (Minimal Aug)</option>
              </select>
            </div>

            <div style={localStyles.hyperCell}>
              <label style={localStyles.hyperLabel}>Custom Data YAML Override</label>
              <input
                type="text"
                placeholder="Blank = default walnut_{canopy,ground}.yaml"
                style={{ ...styles.input, marginBottom: 0 }}
                value={params.customDataYaml}
                onChange={(e) =>
                  setParams((p) => ({ ...p, customDataYaml: e.target.value }))
                }
              />
            </div>

            <div style={localStyles.hyperCell}>
              <label style={localStyles.hyperLabel}>Custom Base .pt Weights Override</label>
              <input
                type="text"
                placeholder={`Blank = ${params.arch}${params.size}.pt`}
                style={{ ...styles.input, marginBottom: 0 }}
                value={params.customWeights}
                onChange={(e) =>
                  setParams((p) => ({ ...p, customWeights: e.target.value }))
                }
              />
            </div>
          </div>
        )}
      </div>

      {/* SECTION E: EXECUTION CONSOLE & MOBILE EXPORT */}
      <div style={localStyles.subCard}>
        <div style={localStyles.subCardHeader}>
          <strong style={localStyles.subCardTitle}>
            E. Run Training &amp; Export Mobile Weights
          </strong>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              style={{
                ...styles.pillSwitch,
                ...(execTarget === 'local' ? styles.pillSwitchActive : {}),
              }}
              onClick={() => setExecTarget('local')}
            >
              Run Locally on Worker
            </button>
            <button
              type="button"
              style={{
                ...styles.pillSwitch,
                ...(execTarget === 'colab' ? styles.pillSwitchActive : {}),
              }}
              onClick={() => setExecTarget('colab')}
            >
              Run on Google Colab
            </button>
          </div>
        </div>

        {execTarget === 'local' ? (
          <>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <button
                type="button"
                style={styles.trainBtn}
                disabled={isRunning || !workerOnline}
                onClick={() => void handleStartLocalTraining(false)}
              >
                {isRunning
                  ? 'Training Running...'
                  : `Validate & Start Local ${params.arch.toUpperCase()} (${params.mode})`}
              </button>
              <button
                type="button"
                style={{ ...styles.secondaryBtn, flex: 'none', padding: '10px 12px' }}
                disabled={isRunning || !workerOnline}
                onClick={() => void handleStartLocalTraining(true)}
              >
                Run Quick 5-Epoch Smoke Test
              </button>
              {isRunning && (
                <button
                  type="button"
                  style={{
                    ...styles.secondaryBtn,
                    flex: 'none',
                    backgroundColor: '#FEE2E2',
                    borderColor: '#FCA5A5',
                    color: '#991B1B',
                    padding: '10px 14px',
                  }}
                  onClick={() => void handleStopTraining()}
                >
                  Stop Job
                </button>
              )}
            </div>

            {liveProgress && (
              <div style={{ marginBottom: 10 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#294A1F',
                    marginBottom: 4,
                  }}
                >
                  <span>
                    Epoch {liveProgress.epoch}/{liveProgress.total} ({liveProgress.pct}%)
                  </span>
                  <span>{liveProgress.detail}</span>
                </div>
                <div
                  style={{
                    width: '100%',
                    height: 8,
                    backgroundColor: '#DCEAD3',
                    borderRadius: 999,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${liveProgress.pct}%`,
                      height: '100%',
                      backgroundColor: '#2E7D32',
                      transition: 'width 0.25s ease',
                    }}
                  />
                </div>
              </div>
            )}

            <pre style={styles.console}>
              {!workerOnline
                ? `[Worker Offline] Start backend/server.py to run local training at ${workerUrl}`
                : trainingLogs.length > 0
                  ? trainingLogs.join('\n')
                  : '[Tab 5 Training Console] Ready. Verify dataset & hyperparameters above, then start local training or run a 5-epoch smoke test.'}
            </pre>

            {params.mode !== 'classify' && (
              <div
                style={{
                  marginTop: 12,
                  paddingTop: 10,
                  borderTop: '1px solid #DCEAD3',
                  display: 'flex',
                  gap: 8,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}
              >
                <strong style={{ fontSize: 12, color: '#294A1F' }}>
                  Stage Mobile Weights
                  <WebHelpButton help={TRAINING_HELP.exportWeights} />
                </strong>
                <input
                  type="text"
                  style={{ ...styles.input, flex: 1, minWidth: 220, marginBottom: 0 }}
                  placeholder="Path to trained best.pt (auto-filled after training)"
                  value={weightsToExport}
                  onChange={(e) => setWeightsToExport(e.target.value)}
                />
                <select
                  style={{ ...styles.select, flex: 'none', width: 110 }}
                  value={exportFormat}
                  onChange={(e) =>
                    setExportFormat(
                      e.target.value as 'tflite' | 'onnx' | 'pt_only'
                    )
                  }
                >
                  <option value="tflite">TFLite</option>
                  <option value="onnx">ONNX</option>
                  <option value="pt_only">.pt Only</option>
                </select>
                <button
                  type="button"
                  style={{ ...styles.secondaryBtn, flex: 'none', padding: '9px 12px' }}
                  disabled={!workerOnline || isRunning}
                  onClick={() => void handleExportWeights()}
                >
                  Export to /weights
                </button>
              </div>
            )}
          </>
        ) : (
          <div style={styles.colabBox}>
            <p style={styles.cardDesc}>
              Copy this dynamically synced command into your{' '}
              <a href={colabUrl} target="_blank" rel="noreferrer">
                Google Colab Notebook
              </a>
              , then export <code>best.pt</code> back into <code>/weights</code>:
            </p>
            <pre style={styles.console}>{colabCommand}</pre>
            <button
              type="button"
              style={{ ...styles.secondaryBtn, marginTop: 8 }}
              onClick={() => {
                void navigator.clipboard?.writeText(colabCommand);
                onNotice('Copied synced Google Colab training command to clipboard.');
              }}
            >
              Copy Colab Command
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const localStyles: Record<string, React.CSSProperties> = {
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: 10,
  },
  subCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #CFE3C4',
    borderRadius: 10,
    padding: 12,
  },
  subCardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  subCardTitle: {
    fontSize: 13.5,
    color: '#294A1F',
  },
  statGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
    gap: 8,
  },
  statTile: {
    backgroundColor: '#F6FAF3',
    border: '1px solid #DCEAD3',
    borderRadius: 8,
    padding: 10,
  },
  statLbl: {
    fontSize: 11,
    fontWeight: 700,
    color: '#4A5D43',
  },
  statVal: {
    fontSize: 13.5,
    fontWeight: 800,
    color: '#1A2616',
    marginTop: 2,
  },
  statSub: {
    fontSize: 11,
    color: '#4A5D43',
    marginTop: 3,
    lineHeight: 1.35,
  },
  badgePill: {
    display: 'inline-block',
    padding: '3px 9px',
    borderRadius: 999,
    border: '1px solid #CFE3C4',
    fontSize: 11,
    fontWeight: 700,
  },
  metricPill: {
    backgroundColor: '#EDF5E8',
    border: '1px solid #CFE3C4',
    borderRadius: 8,
    padding: '4px 9px',
    fontSize: 11.5,
    color: '#1A2616',
  },
  hyperGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: 10,
  },
  hyperCell: {
    backgroundColor: '#F7FAF5',
    border: '1px solid #DCEAD3',
    borderRadius: 8,
    padding: 10,
    display: 'flex',
    flexDirection: 'column',
  },
  hyperLabel: {
    fontSize: 12,
    fontWeight: 800,
    color: '#25421B',
    marginBottom: 6,
  },
  hyperHint: {
    fontSize: 11,
    color: '#4A5D43',
    marginTop: 6,
  },
  miniLbl: {
    fontSize: 10.5,
    fontWeight: 700,
    color: '#4A5D43',
    marginBottom: 2,
  },
  okBox: {
    backgroundColor: '#EDF5E8',
    border: '1px solid #A8CC96',
    borderRadius: 8,
    padding: '6px 10px',
    fontSize: 12,
    color: '#1E4620',
  },
  warnBox: {
    backgroundColor: '#FEF3C7',
    border: '1px solid #F59E0B',
    borderRadius: 8,
    padding: '6px 10px',
    fontSize: 12,
    color: '#92400E',
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    border: '1px solid #EF4444',
    borderRadius: 8,
    padding: '6px 10px',
    fontSize: 12,
    color: '#991B1B',
  },
};
