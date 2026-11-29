import { WebHelpContent } from '../components/HelpModal';

export const TRAINING_HELP = {
  tabOverview: {
    title: '5. Local & Cloud Training Studio (Tabs 1–4 -> Tab 5)',
    whatItDoes:
      'Connects directly to the datasets you scraped (Tab 1), CLIP-filtered (Tab 2), labeled/split (Tab 3), and merged from WalnutData (Tab 4), verifies dataset quality, tunes Training Hyperparameters, and launches local smoke tests or full YOLO training.',
    howToDoIt: [
      'Click "Re-Detect Hardware" so WalnutIQ inspects your CPU, RAM, GPU VRAM, and YOLOv8/11/26 support.',
      'Click "Verify Dataset" to confirm your YAML paths, labels, splits, and class counts before training.',
      'Pick a preset ("Quick Smoke Test", "Recommended Local Setup", or "Production Gold") or fine-tune each control under Training Hyperparameters.',
      'Run a short local test first to prove your dataset is clean, then train full epochs locally (on NVIDIA GPU) or copy the live Colab command for cloud A100/L4/T4 training.',
    ],
    whatToExpect:
      'Live epoch progress, loss, mAP50 metrics, and mobile `.pt` / `.tflite` export controls appear below as training completes.',
  },
  machineCapabilities: {
    title: 'Local Machine Capability Detector',
    whatItDoes:
      'Probes the machine running backend/server.py for CPU cores, system RAM, free disk space, NVIDIA CUDA GPU + VRAM, Apple MPS, PyTorch version, and whether Ultralytics supports YOLOv8, YOLO11, and YOLO26.',
    howToDoIt: [
      'Ensure your Python worker (backend/server.py) is running.',
      'Click "Re-Detect Hardware" after changing GPUs or upgrading packages (`pip install -U ultralytics`).',
    ],
    whatToExpect:
      'Smart Guidance uses the detected Machine Tier (High GPU >=12 GB, Mid GPU 6-11 GB, Entry GPU/MPS, or CPU Only) to prevent Out-Of-Memory errors and set safe batch/worker defaults.',
    tables: [
      {
        title: 'Machine Tiers & What They Can Train Comfortably',
        headers: ['Tier', 'Hardware', 'Best Local Use', 'Typical Batch / ImgSz'],
        rows: [
          ['Tier A (High GPU)', 'CUDA >= 12 GB VRAM (e.g. RTX 3060 12G / 4070+ / L4)', 'Full 100-epoch YOLOv8/11/26 Small or Medium runs', 'batch=16-32, imgsz=640-960'],
          ['Tier B (Mid GPU)', 'CUDA 6-11 GB VRAM (e.g. RTX 3060 8G / 4060)', 'Full Nano/Small training (`amp=true`)', 'batch=8-16, imgsz=640'],
          ['Tier C (Entry / MPS)', 'CUDA <= 4 GB VRAM or Apple Silicon MPS', 'Fine-tuning (`freeze=10`), 20-60 epochs', 'batch=4-8 (nbs=64), size=n'],
          ['Tier D (CPU Only)', 'No GPU accelerator detected', 'Dataset validation & 5-epoch Smoke Tests; use Colab for full runs', 'batch=4-8, imgsz=416, epochs=5-10'],
        ],
      },
    ],
  },
  datasetHealth: {
    title: 'Pre-Flight Dataset Health Check',
    whatItDoes:
      'Scans the active dataset before training starts: verifies YAML path resolution, counts train/val/test pairs, detects missing or orphan .txt labels, calculates blank background ratio, runs PIL corrupt-image decoding checks, validates normalized [0,1] bounding boxes, and summarizes class balance.',
    howToDoIt: [
      'Select your Data Target (`canopy`, `ground`, or `classify`) inside Training Hyperparameters.',
      'Click "Verify Dataset" to inspect the exact files built in Tabs 1-4.',
      'Fix any BLOCK items (e.g., missing labels, wrong YAML path, or corrupt files) before starting training.',
    ],
    whatToExpect:
      'Returns PASS, WARN, or BLOCK with exact per-split counts and per-class box totals used by the Smart Guidance Engine.',
  },
  dataTarget: {
    title: 'Hyperparameter: Data Target (`data`) & Background Ratio',
    whatItDoes:
      'Chooses which orchard dataset YAML (`walnut_canopy.yaml` or `walnut_ground.yaml`) feeds images and class labels into YOLO.',
    howToDoIt: [
      'Choose "Canopy Counter" (`datasets/walnut_canopy/`, 3 classes: `walnut_green`, `walnut_hull_split`, `walnut_blight_damaged`) for in-tree counting.',
      'Choose "Ground Picker" (`datasets/walnut_ground/`, 2 classes: `walnut_in_shell`, `walnut_in_hull`) for post-harvest orchard floor sweeps.',
      'Keep 5-10% blank background photos (images paired with empty 0-byte .txt files) to cut false positives on bare leaves/soil.',
    ],
    whatToExpect:
      'Canopy and Ground stay in completely separate folders (`datasets/walnut_canopy/` and `datasets/walnut_ground/`), reading `images/{train,val,test}` and `labels/{train,val,test}` independently.',
    tables: [
      {
        title: 'WalnutIQ Separate Orchard Datasets',
        headers: ['Target Mode', 'Config YAML -> Directory', 'Classes', 'Recommended When'],
        rows: [
          ['canopy', 'configs/walnut_canopy.yaml -> datasets/walnut_canopy/', 'walnut_green, walnut_hull_split, walnut_blight_damaged', 'Estimating unharvested nut count & disease on trees'],
          ['ground', 'configs/walnut_ground.yaml -> datasets/walnut_ground/', 'walnut_in_shell, walnut_in_hull', 'Real-time mobile walking sweeps after shaking trees'],
        ],
      },
    ],
  },
  modelFamilyAndScale: {
    title: 'Hyperparameter: Model Architecture (YOLOv8 / YOLO11 / YOLO26) & Scale',
    whatItDoes:
      'Selects the neural architecture family and capacity scale (`n` Nano, `s` Small, `m` Medium) loaded as pretrained COCO starting weights.',
    howToDoIt: [
      'Pick YOLO26 (`yolo26s.pt` / `yolo26n.pt`) for highest small-cluster canopy recall and NMS-free mobile edge speed (requires modern Ultralytics).',
      'Pick YOLO11 (`yolo11s.pt` / `yolo11n.pt`) for strong all-around accuracy using C2PSA spatial attention on green-on-green walnuts.',
      'Pick YOLOv8 (`yolov8n.pt` / `yolov8s.pt`) for a classic baseline and wide deployment compatibility.',
    ],
    whatToExpect:
      'If your local `ultralytics` version does not yet include YOLO26 checkpoints, Tab 5 warns you cleanly and suggests upgrading or running YOLO26 in Colab.',
    tables: [
      {
        title: 'Architecture & Scale Selection Examples',
        headers: ['Model', 'Architecture Highlight', 'Recommended Task', 'Speed vs Accuracy'],
        rows: [
          ['yolov8n.pt', 'Classic C2f backbone', 'CPU smoke tests & ground baseline', 'Fastest CPU/mobile; good mAP on larger nuts'],
          ['yolo11s.pt', 'C3k2 + C2PSA spatial attention', 'Green canopy nuts in foliage', 'Strong accuracy on occluded green husks (~26 ms phone GPU)'],
          ['yolo26n.pt', 'NMS-free end-to-end + STAL', 'Mobile ground sweep (30-60 FPS)', 'Lowest phone latency; no NMS bottleneck'],
          ['yolo26s.pt', 'NMS-free + Small-Target Label Assign', 'Dense multi-nut canopy clusters', 'Best recall when 3-5 nuts touch high in tree'],
        ],
      },
    ],
  },
  dataSplit: {
    title: 'Hyperparameter: Data Split (`Train / Val / Test %` + `Seed`)',
    whatItDoes:
      'Controls how labeled images from Step 3 `CLIP_Curated/` are partitioned into Train (learns weights), Validation (measures `mAP50` after every epoch for early stopping), and Test (untouched final benchmark).',
    howToDoIt: [
      'Ensure `Train % + Val % + Test % = 100`. Keep `Seed` fixed (e.g. `42`) when comparing YOLOv8 vs YOLO11 vs YOLO26 so splits stay identical.',
      'Click "Re-Apply Split to Dataset" only when re-splitting labeled files from `CLIP_Curated/` into `datasets/`.',
      'Note: If you imported Step 4 WalnutData (which is already pre-split), re-splitting only affects `CLIP_Curated/` source pairs.',
    ],
    whatToExpect:
      'A reliable Val split needs at least 15-20 images so epoch-to-epoch `mAP50` does not jump erratically.',
    tables: [
      {
        title: 'Recommended Split Ratios by Dataset Size',
        headers: ['Total Images', 'Train / Val / Test %', 'Resulting Image Counts', 'Why This Split Works'],
        rows: [
          ['80 (Tiny Smoke Test)', '70% / 20% / 10%', '56 / 16 / 8', 'Higher Val % ensures >=15 val images for stable smoke metrics'],
          ['500 (Starter)', '80% / 15% / 5%', '400 / 75 / 25', 'Balanced standard split for orchard tuning'],
          ['1,500+ (Gold)', '80% / 15% / 5%', '1,200 / 225 / 75', 'Plenty of diverse samples in every split'],
          ['10,000+ (Large Merge)', '85% / 10% / 5%', '8,500 / 1,000 / 500', '1,000 val images is plenty; allocates more data to learning'],
        ],
      },
    ],
  },
  epochsAndPatience: {
    title: 'Hyperparameters: Epochs & Early Stopping (`epochs`, `patience`)',
    whatItDoes:
      '`epochs` sets the maximum full passes over your entire Train dataset. `patience` stops training automatically if Validation `mAP` stops improving for that many consecutive epochs.',
    howToDoIt: [
      'Run `5-10 epochs` (`patience=5`) locally first to verify your dataset loads cleanly and loss decreases.',
      'Use `50 epochs` (`patience=15`) for Starter datasets (150-600 images).',
      'Use `100-150 epochs` (`patience=25`) on GPU/Colab for full production models (`>=600` images).',
    ],
    whatToExpect:
      'Early stopping saves `best.pt` from the highest-scoring validation epoch, not the last epoch, so overfitted late epochs never hurt mobile accuracy.',
    tables: [
      {
        title: 'Epoch & Patience Examples',
        headers: ['Scenario', 'Epochs', 'Patience', 'Expected Duration'],
        rows: [
          ['Local CPU Dataset Smoke Test', '5', '5', '~2-6 min (verifies YAML, boxes, convergence)'],
          ['Local Starter Fine-Tune (RTX 3060)', '50', '15', '~15-35 min'],
          ['Production Gold Run (GPU / Colab L4)', '120', '25', '~45-90 min'],
        ],
      },
    ],
  },
  iterationsAndBatch: {
    title: 'Hyperparameters: Iterations, Batch Size (`batch`) & Nominal Batch (`nbs`)',
    whatItDoes:
      'One Iteration processes `batch` images forward + backward. `Iterations per Epoch = ceil(Train Images / batch)`. `Total Iterations = Iterations per Epoch * epochs`. `nbs` (default 64) triggers automatic gradient accumulation so small batches (`batch=4` or `8`) get the same stable weight-update math as `batch=64`.',
    howToDoIt: [
      'Lower `batch` (`4` or `8`) if your GPU runs out of VRAM or you are on CPU; keep `nbs=64`.',
      'Raise `batch` (`16` or `32`) on 12 GB+ GPUs for faster epochs.',
      'Watch the live calculated `Iterations / Epoch` and `Optimizer Steps / Epoch` badges update as you adjust values.',
    ],
    whatToExpect:
      'Changing `batch` changes VRAM usage and speed per epoch, while `nbs=64` keeps gradient smoothness consistent.',
    tables: [
      {
        title: 'Worked Iteration Examples (Train Split = 240 or 1,200 Images)',
        headers: ['Train Images', 'Batch', 'nbs', 'Iterations / Epoch', 'Optimizer Steps / Epoch', '100 Epochs Total Iters'],
        rows: [
          ['240', '8', '64', '30 iters', '4 steps (8x accum.)', '3,000 iters'],
          ['240', '16', '64', '15 iters', '4 steps (4x accum.)', '1,500 iters'],
          ['1,200', '16', '64', '75 iters', '19 steps (4x accum.)', '7,500 iters'],
          ['1,200', '32', '64', '38 iters', '19 steps (2x accum.)', '3,800 iters'],
        ],
      },
    ],
  },
  layersAndFreeze: {
    title: 'Hyperparameters: Layers & Layer Freezing (`freeze`)',
    whatItDoes:
      'A YOLO network has 3 sections: Backbone (extracts edges/textures, layers `0-9`), Neck (fuses multi-scale features, ~layers `10-21`), and Detection Head (predicts walnut boxes & classes). `freeze` locks the first `N` layers at pretrained COCO weights so only downstream layers update.',
    howToDoIt: [
      'Set `freeze=10` (Freeze Backbone) when training on small datasets (`<400` images) or quick local runs — cuts memory use and prevents memorizing small samples.',
      'Set `freeze=0` (All Layers Trainable) once you have `500+` orchard images so the backbone adapts deeply to green-on-green walnut husks and leaf shadows.',
      'Set `freeze=22` (Head Only, v8/11) only for ultra-fast 5-epoch dataset/pipeline sanity checks.',
    ],
    whatToExpect:
      'Higher `freeze` speeds up training and preserves general edge detectors; `freeze=0` yields the highest orchard mAP when data is plentiful.',
    tables: [
      {
        title: 'Layer Freezing Guide by Dataset Size',
        headers: ['freeze', 'Frozen Scope', 'Trainable Layers', 'Best Dataset Size Example'],
        rows: [
          ['0', 'None (0%)', 'Backbone + Neck + Head', '>= 500 images (Production full adaptation)'],
          ['10', 'Backbone (`0-9`)', 'Neck + Head', '100-499 images (Fast transfer learning)'],
          ['22', 'Backbone + Neck (`0-21`)', 'Detection Head only (v8/11)', '< 100 images (Pipeline smoke test only)'],
        ],
      },
    ],
  },
  imageSize: {
    title: 'Hyperparameter: Image Resolution (`imgsz`)',
    whatItDoes:
      'Resizes input images to `imgsz x imgsz` pixels during training. Larger sizes preserve tiny distant nuts at higher VRAM and compute cost.',
    howToDoIt: [
      'Use `416` for fast CPU smoke tests.',
      'Use `640` for standard Ground Picker and normal Canopy runs (matches mobile export default).',
      'Use `960` only on >=12 GB GPUs when canopy walnuts occupy <20 px in wide orchard shots.',
    ],
    whatToExpect:
      'Going from `640` to `960` roughly doubles VRAM and training time (~2.25x pixels).',
    tables: [
      {
        title: 'Resolution Examples',
        headers: ['imgsz', 'Pixel Grid', 'Use Case Example'],
        rows: [
          ['416', '416 x 416', 'Laptop CPU 5-epoch smoke test'],
          ['640', '640 x 640', 'Standard production model for mobile TFLite/ONNX'],
          ['960', '960 x 960', 'High-crown canopy trees on RTX 12 GB+ / Colab L4/A100'],
        ],
      },
    ],
  },
  optimizerAndLr: {
    title: 'Hyperparameters: Optimizer & Learning Rate (`optimizer`, `lr0`)',
    whatItDoes:
      'Controls how weight steps are updated from gradients. `auto` lets Ultralytics choose (`MuSGD` for YOLO26 where supported, `SGD`/`AdamW` for v8/11). `lr0` sets the initial learning rate.',
    howToDoIt: [
      'Keep `optimizer=auto` and blank `lr0` unless fine-tuning from an existing walnut checkpoint (`--weights best.pt`), where `AdamW` + `lr0=0.001` avoids overwriting earlier orchard features.',
    ],
    whatToExpect:
      'Stable training curves without wild loss spikes on epoch 1-5.',
  },
  hardwareExecution: {
    title: 'Hyperparameters: Device, Workers, AMP & Cache',
    whatItDoes:
      'Tunes compute hardware (`device`), CPU DataLoader prefetch threads (`workers`), FP16 Automatic Mixed Precision (`amp`), and RAM/disk image caching (`cache`).',
    howToDoIt: [
      'Keep `device=auto` so CUDA/MPS is picked automatically and CPU works anywhere.',
      'Enable `amp=true` on NVIDIA GPUs for ~2x speed and ~40% lower VRAM; keep `cache=false` on low-RAM laptops or `ram` when RAM >= 16 GB.',
    ],
    whatToExpect:
      'Workers > CPU cores on Windows can spawn excess processes; Smart Guidance caps safe defaults for your OS.',
  },
  augmentPreset: {
    title: 'Hyperparameter: Orchard Augmentation Preset',
    whatItDoes:
      'Applies domain-tuned HSV color jitter, mosaic stitching, mixup, rotation, and vertical flips tailored to walnuts.',
    howToDoIt: [
      'Choose `orchard_default` (auto-picks `canopy_dense` or `ground_rotate` per target).',
      'Choose `ground_rotate` (`flipud=0.5`, `degrees=45`) when walking around trees with downward phone angles.',
      'Choose `smoke_minimal` to benchmark raw labels cleanly in quick smoke tests.',
    ],
    whatToExpect:
      'Better generalization across harsh sunlit soil, tree shadows, and green leaf clusters.',
  },
  exportWeights: {
    title: 'Export Trained Weights to Mobile `/weights`',
    whatItDoes:
      'Copies `best.pt` into `weights/{canopy,ground}/`, optionally converts it to `.tflite` or `.onnx`, and updates `weights/manifest.json` so the Expo mobile app picks up the trained model.',
    howToDoIt: [
      'Wait for local detection training (`canopy` or `ground`) to complete and show Best Weights path.',
      'Select mobile format (`tflite` recommended for Android Expo, `onnx` cross-platform, or `pt_only`) and click "Export to /weights".',
    ],
    whatToExpect:
      '`weights/manifest.json` updates `ready: true` and `fallbackSimulation: false` for the exported detector.',
  },
} satisfies Record<string, WebHelpContent>;
