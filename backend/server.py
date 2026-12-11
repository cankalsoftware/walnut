from __future__ import annotations

"""
WalnutIQ Background Worker & Admin API Server (`backend/server.py`)
---------------------------------------------------------------------
Separates heavy dataset & ML background processes from the Expo mobile app:
  1. Web Image Scraping (`1_scrape_images.py` — Bing / Flickr / DuckDuckGo / etc.)
  2. Zero-Shot CLIP Filtering & Classification (`2_clip_filter_and_classify.py`)
  3. Labeling Setup & Train/Val/Test Split (`3_prepare_for_labeling.py` / `labelImg`)
  4. Hugging Face `1wuming/WalnutData` Importer (`4_import_walnutdata_hf.py`)
  5. Local & Cloud YOLO Training (`train.py` & `export_weights.py`) + System/Dataset Checks
"""

import hmac
import json
import os
import platform
import shutil
import subprocess
import sys
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

BACKEND_DIR = Path(__file__).resolve().parent
REPO_ROOT = BACKEND_DIR.parent
YOLO_DIR = BACKEND_DIR / "yolo"
os.environ.setdefault("YOLO_CONFIG_DIR", str(YOLO_DIR / ".ultralytics"))
BUILDER_DIR = YOLO_DIR / "dataset_builder"
WEIGHTS_MANIFEST = REPO_ROOT / "weights" / "manifest.json"
DEFAULT_SCRAPE_DIR = BUILDER_DIR / "raw_scraped"
ACTIVE_SCRAPE_DIR = DEFAULT_SCRAPE_DIR
ADMIN_WORKER_TOKEN = os.environ.get("ADMIN_WORKER_TOKEN", "").strip()

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
_CAPABILITIES_CACHE: dict[str, Any] | None = None
_CAPABILITIES_LOCK = threading.Lock()

_DEFAULT_CORS_ORIGINS = [
    "https://walnut.pinarlik.com",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]
ALLOWED_CORS_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("ALLOWED_CORS_ORIGINS", "").split(",")
    if origin.strip()
] or _DEFAULT_CORS_ORIGINS

app = FastAPI(
    title="WalnutIQ Background ML & Dataset Admin API",
    version="1.1.0",
)


@app.middleware("http")
async def enforce_admin_worker_token(request: Request, call_next):
    if (
        ADMIN_WORKER_TOKEN
        and request.method != "OPTIONS"
        and request.url.path not in {"/health", "/api/health"}
    ):
        provided = (
            request.headers.get("x-admin-token")
            or request.headers.get("x-worker-token")
            or ""
        ).strip()
        if not provided:
            auth_header = request.headers.get("authorization", "").strip()
            if auth_header.lower().startswith("bearer "):
                provided = auth_header[7:].strip()
        if not provided or not hmac.compare_digest(provided, ADMIN_WORKER_TOKEN):
            return JSONResponse(
                status_code=401,
                content={"detail": "Invalid or missing worker token."},
            )
    return await call_next(request)


app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class JobState:
    def __init__(self) -> None:
        self.active_job: str | None = None
        self.status: str = "IDLE"  # IDLE | RUNNING | COMPLETED | FAILED | STOPPED
        self.started_at: str | None = None
        self.finished_at: str | None = None
        self.last_best_weights: str | None = None
        self.process: subprocess.Popen[str] | None = None
        self.logs: list[str] = [
            "[System] WalnutIQ Background Worker initialized and ready.",
            f"[System] Python executable: {sys.executable}",
        ]
        self.lock = threading.Lock()

    def append_log(self, line: str) -> None:
        with self.lock:
            self.logs.append(line.rstrip())
            if len(self.logs) > 2000:
                self.logs = self.logs[-2000:]


JOB_STATE = JobState()


def run_background_command(job_name: str, cmd: list[str]) -> bool:
    if JOB_STATE.status == "RUNNING":
        JOB_STATE.append_log(
            f"[!] Cannot start '{job_name}': '{JOB_STATE.active_job}' is already running."
        )
        return False

    def _worker() -> None:
        with JOB_STATE.lock:
            JOB_STATE.logs = []
            JOB_STATE.last_best_weights = None
        JOB_STATE.active_job = job_name
        JOB_STATE.status = "RUNNING"
        JOB_STATE.started_at = datetime.now(timezone.utc).isoformat()
        JOB_STATE.finished_at = None
        JOB_STATE.append_log(f"=== [START JOB: {job_name}] ===")
        JOB_STATE.append_log(f"$ {' '.join(cmd)}")

        try:
            proc = subprocess.Popen(
                cmd,
                cwd=str(REPO_ROOT),
                env={**os.environ, "PYTHONIOENCODING": "utf-8"},
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                encoding="utf-8",
                errors="replace",
                bufsize=1,
            )
            JOB_STATE.process = proc
            assert proc.stdout is not None
            for raw_line in proc.stdout:
                line = raw_line.rstrip()
                if line.startswith("[Train] Best weights:"):
                    JOB_STATE.last_best_weights = line.split(":", 1)[1].strip()
                JOB_STATE.append_log(line)
            code = proc.wait()
            JOB_STATE.finished_at = datetime.now(timezone.utc).isoformat()
            if JOB_STATE.status == "STOPPED":
                JOB_STATE.append_log(f"=== [STOPPED: {job_name}] ===")
            elif code == 0:
                JOB_STATE.status = "COMPLETED"
                JOB_STATE.append_log(f"=== [COMPLETED: {job_name} (exit 0)] ===")
            else:
                JOB_STATE.status = "FAILED"
                JOB_STATE.append_log(f"=== [FAILED: {job_name} (exit {code})] ===")
        except Exception as exc:
            if JOB_STATE.status != "STOPPED":
                JOB_STATE.status = "FAILED"
            JOB_STATE.finished_at = datetime.now(timezone.utc).isoformat()
            JOB_STATE.append_log(f"[Error] {exc}")
        finally:
            JOB_STATE.process = None

    threading.Thread(target=_worker, daemon=True).start()
    return True


def count_images_in(folder: Path) -> int:
    if not folder.exists():
        return 0
    return sum(
        1 for p in folder.rglob("*") if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS
    )


def count_labels_in(folder: Path) -> int:
    if not folder.exists():
        return 0
    return sum(
        1
        for p in folder.rglob("*.txt")
        if p.is_file() and p.name.lower() not in {"classes.txt", "readme.txt"}
    )


def _parse_version_tuple(version_str: str) -> tuple[int, ...]:
    nums: list[int] = []
    for part in version_str.split("+")[0].split("."):
        digits = "".join(ch for ch in part if ch.isdigit())
        if digits:
            nums.append(int(digits))
        else:
            break
    return tuple(nums)


def get_system_capabilities(refresh: bool = False) -> dict[str, Any]:
    """Inspect local CPU, RAM, disk, CUDA/MPS GPU, and PyTorch/Ultralytics support."""
    global _CAPABILITIES_CACHE
    with _CAPABILITIES_LOCK:
        if _CAPABILITIES_CACHE is not None and not refresh:
            return _CAPABILITIES_CACHE

        logical_threads = os.cpu_count() or 2
        physical_cores = max(1, logical_threads // 2)
        total_ram_gb = 8.0
        avail_ram_gb = 4.0

        try:
            import psutil

            physical_cores = psutil.cpu_count(logical=False) or physical_cores
            logical_threads = psutil.cpu_count(logical=True) or logical_threads
            vm = psutil.virtual_memory()
            total_ram_gb = round(vm.total / (1024**3), 1)
            avail_ram_gb = round(vm.available / (1024**3), 1)
        except Exception:
            pass

        disk_free_gb = 0.0
        try:
            target_disk = YOLO_DIR if YOLO_DIR.exists() else REPO_ROOT
            disk_free_gb = round(shutil.disk_usage(target_disk).free / (1024**3), 1)
        except Exception:
            pass

        accel_type = "cpu"
        device_arg = "cpu"
        gpu_name: str | None = None
        vram_gb = 0.0
        cuda_version: str | None = None
        mps_available = False
        torch_version = "not installed"

        try:
            import torch

            torch_version = str(getattr(torch, "__version__", "unknown"))
            if torch.cuda.is_available():
                accel_type = "cuda"
                device_arg = "0"
                cuda_version = getattr(torch.version, "cuda", None)
                props = torch.cuda.get_device_properties(0)
                gpu_name = str(props.name)
                vram_gb = round(props.total_memory / (1024**3), 1)
            elif hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
                accel_type = "mps"
                device_arg = "mps"
                mps_available = True
                gpu_name = "Apple Silicon MPS"
        except Exception:
            pass

        ultralytics_version = "not installed"
        yolo8_ok = False
        yolo11_ok = False
        yolo26_ok = False
        yolo26_note = "Ultralytics not installed"
        try:
            import ultralytics

            ultralytics_version = str(getattr(ultralytics, "__version__", "unknown"))
            ver_tuple = _parse_version_tuple(ultralytics_version)
            yolo8_ok = True
            yolo11_ok = ver_tuple >= (8, 3) if ver_tuple else True
            cfg_root = Path(ultralytics.__file__).resolve().parent / "cfg" / "models"
            has_26_cfg = cfg_root.exists() and any(cfg_root.rglob("*26*.yaml"))
            yolo26_ok = has_26_cfg or (ver_tuple >= (8, 4) if ver_tuple else False)
            yolo26_note = (
                "Supported"
                if yolo26_ok
                else f"Installed ultralytics {ultralytics_version} lacks YOLO26 configs; run `pip install -U ultralytics` or use Colab."
            )
        except Exception:
            pass

        if accel_type == "cuda" and vram_gb >= 11.5:
            machine_tier = "high_gpu"
        elif accel_type == "cuda" and vram_gb >= 5.5:
            machine_tier = "mid_gpu"
        elif accel_type == "cuda" or mps_available:
            machine_tier = "entry_gpu_or_mps"
        else:
            machine_tier = "cpu_only"

        recommended_workers = min(
            6 if os.name != "nt" else 4,
            max(1, physical_cores // 2),
        )
        recommended_arch = "yolo26" if (yolo26_ok and machine_tier != "cpu_only") else "yolo11"
        recommended_batch = (
            16
            if machine_tier == "high_gpu"
            else 8
            if machine_tier == "mid_gpu"
            else 4
        )

        result: dict[str, Any] = {
            "os": f"{platform.system()} {platform.release()} ({platform.machine()})",
            "pythonVersion": platform.python_version(),
            "cpu": {
                "physicalCores": physical_cores,
                "logicalThreads": logical_threads,
                "recommendedWorkers": recommended_workers,
            },
            "memory": {
                "totalRamGb": total_ram_gb,
                "availableRamGb": avail_ram_gb,
            },
            "disk": {
                "freeGb": disk_free_gb,
            },
            "accelerator": {
                "type": accel_type,
                "deviceArg": device_arg,
                "gpuName": gpu_name,
                "vramGb": vram_gb,
                "cudaVersion": cuda_version,
                "mpsAvailable": mps_available,
            },
            "packages": {
                "torchVersion": torch_version,
                "ultralyticsVersion": ultralytics_version,
                "supportedArchs": {
                    "yolov8": yolo8_ok,
                    "yolo11": yolo11_ok,
                    "yolo26": yolo26_ok,
                },
                "yolo26Note": yolo26_note,
            },
            "machineTier": machine_tier,
            "recommendedDefaults": {
                "device": device_arg,
                "arch": recommended_arch,
                "size": "n" if machine_tier in ("cpu_only", "entry_gpu_or_mps") else "s",
                "batch": recommended_batch,
                "nbs": 64,
                "imgsz": 416 if machine_tier == "cpu_only" else 640,
                "workers": recommended_workers,
                "amp": machine_tier != "cpu_only",
                "cache": "ram" if (machine_tier != "cpu_only" and avail_ram_gb >= 12) else "false",
            },
        }
        _CAPABILITIES_CACHE = result
        return result


def _load_yaml_metadata(yaml_path: Path) -> tuple[Path, dict[int, str]]:
    """Parse dataset root path and class names from a YOLO YAML config."""
    text = yaml_path.read_text(encoding="utf-8")
    raw_path = ""
    names: dict[int, str] = {}

    try:
        import yaml

        loaded = yaml.safe_load(text) or {}
        raw_path = str(loaded.get("path", "") or "").strip()
        raw_names = loaded.get("names", {}) or {}
        if isinstance(raw_names, dict):
            for k, v in raw_names.items():
                names[int(k)] = str(v)
        elif isinstance(raw_names, list):
            for idx, v in enumerate(raw_names):
                names[idx] = str(v)
    except Exception:
        in_names = False
        for line in text.splitlines():
            stripped = line.strip()
            if not stripped or stripped.startswith("#"):
                continue
            if stripped.startswith("path:"):
                raw_path = stripped.split(":", 1)[1].strip()
                in_names = False
            elif stripped.startswith("names:"):
                in_names = True
            elif in_names and ":" in stripped:
                left, right = stripped.split(":", 1)
                if left.strip().isdigit():
                    names[int(left.strip())] = right.strip()

    dataset_root = (
        (yaml_path.parent / raw_path).resolve()
        if raw_path
        else (YOLO_DIR / "datasets" / yaml_path.stem).resolve()
    )
    return dataset_root, names


def _check_classify_dataset(dataset_root: Path, yaml_label: str = "") -> dict[str, Any]:
    messages: list[dict[str, str]] = []
    config_display = yaml_label or str(dataset_root)
    if not dataset_root.exists():
        return {
            "mode": "classify",
            "status": "BLOCK",
            "dataYaml": config_display,
            "datasetPath": str(dataset_root),
            "splits": {
                "trainImages": 0,
                "valImages": 0,
                "testImages": 0,
                "trainPct": 0.0,
                "valPct": 0.0,
                "testPct": 0.0,
            },
            "integrity": {
                "totalImages": 0,
                "labeledImages": 0,
                "backgroundImages": 0,
                "backgroundPct": 0.0,
                "missingLabelsCount": 0,
                "orphanLabelsCount": 0,
                "corruptImagesCount": 0,
                "corruptImages": [],
                "invalidLabelLinesCount": 0,
                "invalidLabelLines": [],
            },
            "classBalance": [],
            "messages": [
                {
                    "level": "error",
                    "text": f"Classifier folder missing ({dataset_root}). Run Tab 2 CLIP Auto-Filter with yolo_cls export first.",
                }
            ],
        }

    train_dir = dataset_root / "train"
    val_dir = dataset_root / "val"
    scan_root = train_dir if train_dir.exists() else dataset_root
    class_names = sorted({d.name for d in scan_root.iterdir() if d.is_dir()})
    if val_dir.exists():
        class_names = sorted(
            set(class_names) | {d.name for d in val_dir.iterdir() if d.is_dir()}
        )

    class_balance = [
        {
            "classId": idx,
            "name": cname,
            "boxes": (
                count_images_in(train_dir / cname) if train_dir.exists() else count_images_in(dataset_root / cname)
            )
            + (count_images_in(val_dir / cname) if val_dir.exists() else 0),
        }
        for idx, cname in enumerate(class_names)
    ]
    train_count = count_images_in(train_dir) if train_dir.exists() else count_images_in(dataset_root)
    val_count = count_images_in(val_dir) if val_dir.exists() else 0
    total = train_count + val_count
    status = "BLOCK" if total == 0 else "WARN" if val_count < 10 else "PASS"
    if total == 0:
        messages.append({"level": "error", "text": "No classification images found yet."})
    elif val_count < 10:
        messages.append(
            {
                "level": "warn",
                "text": f"Only {val_count} validation images found in walnut_classify/val.",
            }
        )
    return {
        "mode": "classify",
        "status": status,
        "dataYaml": config_display,
        "datasetPath": str(dataset_root),
        "splits": {
            "trainImages": train_count,
            "valImages": val_count,
            "testImages": 0,
            "trainPct": round((train_count / total) * 100, 1) if total else 0.0,
            "valPct": round((val_count / total) * 100, 1) if total else 0.0,
            "testPct": 0.0,
        },
        "integrity": {
            "totalImages": total,
            "labeledImages": total,
            "backgroundImages": 0,
            "backgroundPct": 0.0,
            "missingLabelsCount": 0,
            "orphanLabelsCount": 0,
            "corruptImagesCount": 0,
            "corruptImages": [],
            "invalidLabelLinesCount": 0,
            "invalidLabelLines": [],
        },
        "classBalance": class_balance,
        "messages": messages,
    }


def check_dataset(mode: str = "canopy", data_yaml: str = "") -> dict[str, Any]:
    """Validate dataset YAML, split pairs, PIL image integrity, bbox bounds, and class distribution."""
    clean_mode = mode if mode in ("canopy", "ground", "classify") else "canopy"
    if clean_mode == "classify":
        default_cls_yaml = (YOLO_DIR / "configs" / "walnut_classify.yaml").resolve()
        if data_yaml.strip():
            candidate = Path(data_yaml).expanduser().resolve()
            if candidate.is_file() and candidate.suffix.lower() in (".yaml", ".yml"):
                cls_root, _ = _load_yaml_metadata(candidate)
                return _check_classify_dataset(cls_root, yaml_label=str(candidate))
            return _check_classify_dataset(candidate, yaml_label=str(candidate))
        if default_cls_yaml.exists():
            cls_root, _ = _load_yaml_metadata(default_cls_yaml)
            return _check_classify_dataset(cls_root, yaml_label=str(default_cls_yaml))
        return _check_classify_dataset((YOLO_DIR / "datasets" / "walnut_classify").resolve())

    yaml_path = (
        Path(data_yaml).expanduser().resolve()
        if data_yaml.strip()
        else (YOLO_DIR / "configs" / f"walnut_{clean_mode}.yaml").resolve()
    )
    if not yaml_path.exists():
        return {
            "mode": clean_mode,
            "status": "BLOCK",
            "dataYaml": str(yaml_path),
            "datasetPath": "",
            "splits": {
                "trainImages": 0,
                "valImages": 0,
                "testImages": 0,
                "trainPct": 0.0,
                "valPct": 0.0,
                "testPct": 0.0,
            },
            "integrity": {
                "totalImages": 0,
                "labeledImages": 0,
                "backgroundImages": 0,
                "backgroundPct": 0.0,
                "missingLabelsCount": 0,
                "orphanLabelsCount": 0,
                "corruptImagesCount": 0,
                "corruptImages": [],
                "invalidLabelLinesCount": 0,
                "invalidLabelLines": [],
            },
            "classBalance": [],
            "messages": [{"level": "error", "text": f"Dataset YAML file not found: {yaml_path}"}],
        }

    dataset_root, class_names = _load_yaml_metadata(yaml_path)
    max_class_id = max(class_names.keys()) if class_names else 10
    class_boxes: dict[int, int] = {cid: 0 for cid in sorted(class_names.keys())}

    messages: list[dict[str, str]] = []
    if not dataset_root.exists():
        messages.append(
            {
                "level": "error",
                "text": (
                    f"Detection dataset directory does not exist yet: {dataset_root}. "
                    "Run Tab 3 (Finalize Splits) or Tab 4 (Import WalnutData) to build detection pairs."
                ),
            }
        )
        curated_mode_count = count_images_in(BUILDER_DIR / "CLIP_Curated" / clean_mode)
        other_mode = "ground" if clean_mode == "canopy" else "canopy"
        other_count = count_images_in(YOLO_DIR / "datasets" / f"walnut_{other_mode}" / "images")
        if curated_mode_count > 0 or other_count > 0:
            messages.append(
                {
                    "level": "info",
                    "text": (
                        f"CLIP_Curated/{clean_mode} currently holds {curated_mode_count} curated photos awaiting Tab 3 labeling/split "
                        f"(or use Tab 4 WalnutData). Separate walnut_{other_mode} detection dataset currently has {other_count} images."
                    ),
                }
            )
        return {
            "mode": clean_mode,
            "status": "BLOCK",
            "dataYaml": str(yaml_path),
            "datasetPath": str(dataset_root),
            "splits": {
                "trainImages": 0,
                "valImages": 0,
                "testImages": 0,
                "trainPct": 0.0,
                "valPct": 0.0,
                "testPct": 0.0,
            },
            "integrity": {
                "totalImages": 0,
                "labeledImages": 0,
                "backgroundImages": 0,
                "backgroundPct": 0.0,
                "missingLabelsCount": 0,
                "orphanLabelsCount": 0,
                "corruptImagesCount": 0,
                "corruptImages": [],
                "invalidLabelLinesCount": 0,
                "invalidLabelLines": [],
            },
            "classBalance": [
                {"classId": cid, "name": cname, "boxes": 0}
                for cid, cname in sorted(class_names.items())
            ],
            "messages": messages,
        }

    try:
        from PIL import Image

        has_pil = True
    except Exception:
        has_pil = False

    split_counts = {"train": 0, "val": 0, "test": 0}
    missing_labels = 0
    orphan_labels = 0
    background_images = 0
    labeled_images = 0
    corrupt_images: list[str] = []
    invalid_label_lines: list[str] = []
    checked_pil = 0

    for split_name in ("train", "val", "test"):
        img_dir = dataset_root / "images" / split_name
        lbl_dir = dataset_root / "labels" / split_name
        imgs = (
            [p for p in img_dir.rglob("*") if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS]
            if img_dir.exists()
            else []
        )
        lbls = (
            [
                p
                for p in lbl_dir.rglob("*.txt")
                if p.is_file() and p.name.lower() not in {"classes.txt", "readme.txt"}
            ]
            if lbl_dir.exists()
            else []
        )
        split_counts[split_name] = len(imgs)

        img_stems = {p.stem for p in imgs}
        for lbl_p in lbls:
            if lbl_p.stem not in img_stems:
                orphan_labels += 1

        for img_p in imgs:
            if has_pil and checked_pil < 400:
                checked_pil += 1
                try:
                    with Image.open(img_p) as im:
                        im.verify()
                except Exception:
                    if len(corrupt_images) < 10:
                        corrupt_images.append(img_p.name)

            lbl_p = lbl_dir / f"{img_p.stem}.txt"
            if not lbl_p.exists():
                missing_labels += 1
                continue

            raw_txt = lbl_p.read_text(encoding="utf-8", errors="replace").strip()
            if not raw_txt:
                background_images += 1
                continue

            labeled_images += 1
            for line_no, raw_line in enumerate(raw_txt.splitlines(), start=1):
                tokens = raw_line.strip().split()
                if len(tokens) != 5:
                    if len(invalid_label_lines) < 10:
                        invalid_label_lines.append(
                            f"{lbl_p.name}:{line_no} expected 5 tokens, got {len(tokens)}"
                        )
                    continue
                try:
                    cid = int(tokens[0])
                    xc, yc, bw, bh = (float(t) for t in tokens[1:])
                    if cid < 0 or cid > max_class_id:
                        if len(invalid_label_lines) < 10:
                            invalid_label_lines.append(
                                f"{lbl_p.name}:{line_no} invalid class_id {cid} (max {max_class_id})"
                            )
                    elif not (
                        0.0 <= xc <= 1.0
                        and 0.0 <= yc <= 1.0
                        and 0.0 < bw <= 1.0
                        and 0.0 < bh <= 1.0
                    ):
                        if len(invalid_label_lines) < 10:
                            invalid_label_lines.append(
                                f"{lbl_p.name}:{line_no} bbox outside normalized (0..1] range"
                            )
                    else:
                        class_boxes[cid] = class_boxes.get(cid, 0) + 1
                except ValueError:
                    if len(invalid_label_lines) < 10:
                        invalid_label_lines.append(f"{lbl_p.name}:{line_no} non-numeric label values")

    total_images = sum(split_counts.values())
    bg_pct = round((background_images / total_images) * 100, 1) if total_images else 0.0

    status = "PASS"
    if split_counts["train"] == 0:
        status = "BLOCK"
        messages.append(
            {
                "level": "error",
                "text": "Train split has 0 images. Run Tab 3 (Finalize Splits) or Tab 4 (WalnutData) first.",
            }
        )
        curated_mode_count = count_images_in(BUILDER_DIR / "CLIP_Curated" / clean_mode)
        other_mode = "ground" if clean_mode == "canopy" else "canopy"
        other_count = count_images_in(YOLO_DIR / "datasets" / f"walnut_{other_mode}" / "images")
        if curated_mode_count > 0 or other_count > 0:
            messages.append(
                {
                    "level": "info",
                    "text": (
                        f"CLIP_Curated/{clean_mode} has {curated_mode_count} curated photos ready for Tab 3 labeling/split. "
                        f"Separate walnut_{other_mode} detection dataset currently has {other_count} images."
                    ),
                }
            )
    if len(corrupt_images) > 0:
        status = "BLOCK"
        messages.append(
            {
                "level": "error",
                "text": f"Found {len(corrupt_images)} unreadable/corrupt image(s): {', '.join(corrupt_images[:3])}",
            }
        )
    if len(invalid_label_lines) > 0:
        status = "BLOCK"
        messages.append(
            {
                "level": "error",
                "text": f"Found {len(invalid_label_lines)} invalid YOLO label line(s): {invalid_label_lines[0]}",
            }
        )
    if split_counts["train"] > 0 and split_counts["val"] == 0:
        status = "BLOCK"
        messages.append(
            {
                "level": "error",
                "text": "Validation split has 0 images. YOLO requires images in val/ to evaluate mAP.",
            }
        )
    elif 0 < split_counts["val"] < 10:
        if status == "PASS":
            status = "WARN"
        messages.append(
            {
                "level": "warn",
                "text": f"Only {split_counts['val']} val images; aim for >=15 val images for reliable early stopping.",
            }
        )

    if missing_labels > 0:
        if status == "PASS":
            status = "WARN"
        messages.append(
            {
                "level": "warn",
                "text": f"{missing_labels} image(s) have no matching .txt label file (YOLO treats unlabeled images as empty background).",
            }
        )
    if orphan_labels > 0:
        if status == "PASS":
            status = "WARN"
        messages.append(
            {
                "level": "warn",
                "text": f"{orphan_labels} orphan .txt label file(s) have no matching image.",
            }
        )
    if total_images > 0 and total_images < 150 and status == "PASS":
        status = "WARN"
        messages.append(
            {
                "level": "warn",
                "text": f"Tiny dataset ({total_images} images): ideal for Smoke Test, or merge Tab 4 WalnutData before final production training.",
            }
        )

    return {
        "mode": clean_mode,
        "status": status,
        "dataYaml": str(yaml_path),
        "datasetPath": str(dataset_root),
        "splits": {
            "trainImages": split_counts["train"],
            "valImages": split_counts["val"],
            "testImages": split_counts["test"],
            "trainPct": round((split_counts["train"] / total_images) * 100, 1) if total_images else 0.0,
            "valPct": round((split_counts["val"] / total_images) * 100, 1) if total_images else 0.0,
            "testPct": round((split_counts["test"] / total_images) * 100, 1) if total_images else 0.0,
        },
        "integrity": {
            "totalImages": total_images,
            "labeledImages": labeled_images,
            "backgroundImages": background_images,
            "backgroundPct": bg_pct,
            "missingLabelsCount": missing_labels,
            "orphanLabelsCount": orphan_labels,
            "corruptImagesCount": len(corrupt_images),
            "corruptImages": corrupt_images,
            "invalidLabelLinesCount": len(invalid_label_lines),
            "invalidLabelLines": invalid_label_lines,
        },
        "classBalance": [
            {
                "classId": cid,
                "name": class_names.get(cid, f"class_{cid}"),
                "boxes": class_boxes.get(cid, 0),
            }
            for cid in sorted(set(class_names.keys()) | set(class_boxes.keys()))
        ],
        "messages": messages,
    }


@app.get("/api/status")
def get_pipeline_status() -> dict[str, Any]:
    raw_dir = BUILDER_DIR / "raw_scraped"
    curated_dir = BUILDER_DIR / "CLIP_Curated"
    rejected_dir = BUILDER_DIR / "rejected_by_clip"
    datasets_dir = YOLO_DIR / "datasets"

    manifest_data = {}
    if WEIGHTS_MANIFEST.exists():
        try:
            manifest_data = json.loads(WEIGHTS_MANIFEST.read_text(encoding="utf-8"))
        except Exception:
            manifest_data = {}

    return {
        "job": {
            "activeJob": JOB_STATE.active_job,
            "status": JOB_STATE.status,
            "startedAt": JOB_STATE.started_at,
            "finishedAt": JOB_STATE.finished_at,
            "lastBestWeights": JOB_STATE.last_best_weights,
            "logs": list(JOB_STATE.logs),
        },
        "counts": {
            "rawScrapedTotal": (
                count_images_in(raw_dir)
                if ACTIVE_SCRAPE_DIR.resolve() == raw_dir.resolve()
                else count_images_in(ACTIVE_SCRAPE_DIR) + count_images_in(raw_dir)
            ),
            "rawCanopy": (
                count_images_in(raw_dir / "canopy")
                if ACTIVE_SCRAPE_DIR.resolve() == raw_dir.resolve()
                else count_images_in(ACTIVE_SCRAPE_DIR / "canopy") + count_images_in(raw_dir / "canopy")
            ),
            "rawGround": (
                count_images_in(raw_dir / "ground")
                if ACTIVE_SCRAPE_DIR.resolve() == raw_dir.resolve()
                else count_images_in(ACTIVE_SCRAPE_DIR / "ground") + count_images_in(raw_dir / "ground")
            ),
            "curatedTotal": count_images_in(curated_dir),
            "curatedCanopy": count_images_in(curated_dir / "canopy"),
            "curatedGround": count_images_in(curated_dir / "ground"),
            "curatedLabels": count_labels_in(curated_dir),
            "rejectedByClip": count_images_in(rejected_dir),
            "datasetCanopyImages": count_images_in(datasets_dir / "walnut_canopy" / "images"),
            "datasetCanopyLabels": count_labels_in(datasets_dir / "walnut_canopy" / "labels"),
            "datasetGroundImages": count_images_in(datasets_dir / "walnut_ground" / "images"),
            "datasetGroundLabels": count_labels_in(datasets_dir / "walnut_ground" / "labels"),
        },
        "defaultDownloadsDir": str(DEFAULT_SCRAPE_DIR),
        "activeScrapeDir": str(ACTIVE_SCRAPE_DIR),
        "weightsManifest": manifest_data,
    }


@app.get("/api/system/capabilities")
def system_capabilities(refresh: bool = False) -> dict[str, Any]:
    return get_system_capabilities(refresh=refresh)


@app.get("/api/training/dataset-check")
def training_dataset_check(mode: str = "canopy", data_yaml: str = "") -> dict[str, Any]:
    return check_dataset(mode=mode, data_yaml=data_yaml)


@app.post("/api/jobs/stop")
def stop_active_job() -> dict[str, Any]:
    proc = JOB_STATE.process
    if proc is None or JOB_STATE.status != "RUNNING":
        return {"stopped": False, "message": "No active background job running."}
    JOB_STATE.status = "STOPPED"
    JOB_STATE.finished_at = datetime.now(timezone.utc).isoformat()
    JOB_STATE.append_log("[System] Stop requested by admin — terminating active job...")
    try:
        proc.terminate()
        try:
            proc.wait(timeout=2)
        except subprocess.TimeoutExpired:
            proc.kill()
    except Exception as exc:
        JOB_STATE.append_log(f"[System] Process stop note: {exc}")
    return {"stopped": True}


class ScrapeRequest(BaseModel):
    target: str = "all"
    engine: str = "all"
    max_per_query: int = 40
    max_total: int = 40
    output_dir: str = ""
    selected_queries: list[str] | None = None


@app.post("/api/jobs/scrape")
def trigger_scrape(req: ScrapeRequest) -> dict[str, Any]:
    global ACTIVE_SCRAPE_DIR
    chosen_dir = (
        Path(req.output_dir).expanduser().resolve()
        if req.output_dir.strip()
        else DEFAULT_SCRAPE_DIR
    )
    ACTIVE_SCRAPE_DIR = chosen_dir
    cmd = [
        sys.executable,
        str(BUILDER_DIR / "1_scrape_images.py"),
        "--target",
        req.target,
        "--engine",
        req.engine,
        "--max-per-query",
        str(req.max_per_query),
        "--max-total",
        str(req.max_total),
        "--output-dir",
        str(chosen_dir),
    ]
    if req.selected_queries:
        cmd.extend(["--queries-json", json.dumps(req.selected_queries)])
    started = run_background_command(f"Scrape Images ({req.target} / {req.engine})", cmd)
    return {"started": started, "outputDir": str(chosen_dir)}


class ClipFilterRequest(BaseModel):
    target: str = "all"
    confidence: float = 0.28
    export_yolo_cls: bool = False
    input_dir: str | None = None


@app.post("/api/jobs/clip-filter")
def trigger_clip_filter(req: ClipFilterRequest) -> dict[str, Any]:
    target = req.target if req.target in ("all", "ground", "canopy") else "all"
    cmd = [
        sys.executable,
        str(BUILDER_DIR / "2_clip_filter_and_classify.py"),
        "--target",
        target,
        "--confidence",
        str(req.confidence),
    ]
    if req.input_dir and req.input_dir.strip():
        cmd.extend(["--input", req.input_dir.strip()])
    if req.export_yolo_cls:
        cmd.append("--export-yolo-cls")
    started = run_background_command(f"Zero-Shot CLIP Filter & Classify ({target})", cmd)
    return {"started": started}


class LabelingActionRequest(BaseModel):
    action: str = "setup_classes"
    target_folder: str = "all"
    train_ratio: float = 0.80
    val_ratio: float = 0.15
    test_ratio: float = 0.05
    seed: int = 42


@app.post("/api/jobs/labeling")
def trigger_labeling(req: LabelingActionRequest) -> dict[str, Any]:
    target = req.target_folder if req.target_folder in ("all", "ground", "canopy") else "all"

    if req.action == "finalize_splits":
        ratio_sum = req.train_ratio + req.val_ratio + req.test_ratio
        if abs(ratio_sum - 1.0) > 0.015 or req.train_ratio < 0.5 or req.val_ratio < 0.05:
            raise HTTPException(
                status_code=400,
                detail="Split ratios must sum to 1.0 with train >= 0.50 and val >= 0.05",
            )
        cmd = [
            sys.executable,
            str(BUILDER_DIR / "3_prepare_for_labeling.py"),
            "--target",
            target,
            "--finalize-splits",
            "--train-ratio",
            f"{req.train_ratio:.4f}",
            "--val-ratio",
            f"{req.val_ratio:.4f}",
            "--test-ratio",
            f"{req.test_ratio:.4f}",
            "--seed",
            str(req.seed),
        ]
        started = run_background_command(f"Finalize Train/Val/Test Splits ({target})", cmd)
        return {"started": started}

    if req.action == "launch_labelimg":
        curated_root = BUILDER_DIR / "CLIP_Curated"
        target_dir = curated_root if target == "all" else (curated_root / target)
        classes_file = target_dir / "classes.txt"
        if not classes_file.exists():
            subprocess.run(
                [
                    sys.executable,
                    str(BUILDER_DIR / "3_prepare_for_labeling.py"),
                    "--target",
                    target,
                    "--setup-classes",
                ],
                check=False,
            )
        scripts_labelimg = Path(sys.executable).parent / "Scripts" / "labelImg.exe"
        labelimg_bin = (
            shutil.which("labelImg")
            or (str(scripts_labelimg) if scripts_labelimg.exists() else None)
        )
        if not labelimg_bin:
            raise HTTPException(
                status_code=500,
                detail="labelImg is not installed. Run: python -m pip install labelImg",
            )
        cmd = [labelimg_bin, str(target_dir), str(classes_file)]
        started = run_background_command(f"Launch labelImg ({target})", cmd)
        return {"started": started}

    cmd = [
        sys.executable,
        str(BUILDER_DIR / "3_prepare_for_labeling.py"),
        "--target",
        target,
        "--setup-classes",
    ]
    started = run_background_command(f"Setup classes.txt for Labeling ({target})", cmd)
    return {"started": started}


class ImportWalnutDataRequest(BaseModel):
    source_path: str = ""
    download_hf: bool = False
    remap_mode: str = "unified"
    max_samples: int = 3000


@app.post("/api/jobs/import-walnutdata")
def trigger_import_walnutdata(req: ImportWalnutDataRequest) -> dict[str, Any]:
    cmd = [
        sys.executable,
        str(BUILDER_DIR / "4_import_walnutdata_hf.py"),
        "--remap-mode",
        req.remap_mode,
        "--max-samples",
        str(req.max_samples),
    ]
    if req.download_hf:
        cmd.append("--download-hf")
    elif req.source_path.strip():
        cmd.extend(["--source", req.source_path.strip()])
    started = run_background_command("Import 1wuming/WalnutData (Hugging Face)", cmd)
    return {"started": started}


class TrainYoloRequest(BaseModel):
    mode: str = "canopy"
    arch: str = "yolo11"
    size: str | None = None
    weights: str | None = None
    data_yaml: str | None = None
    epochs: int = 50
    patience: int = 20
    batch: int = 16
    nbs: int = 64
    imgsz: int = 640
    freeze: int = 0
    device: str = "auto"
    workers: int = 4
    optimizer: str = "auto"
    lr0: float | None = None
    amp: bool = True
    cache: str = "false"
    augment_preset: str = "orchard_default"
    smoke_test: bool = False


@app.post("/api/jobs/train")
@app.post("/api/jobs/train-yolo11")
def trigger_train_yolo(req: TrainYoloRequest) -> dict[str, Any]:
    clean_arch = req.arch if req.arch in ("yolov8", "yolo11", "yolo26") else "yolo11"
    clean_mode = req.mode if req.mode in ("canopy", "ground", "classify") else "canopy"
    cmd = [
        sys.executable,
        str(YOLO_DIR / "scripts" / "train.py"),
        "--mode",
        clean_mode,
        "--arch",
        clean_arch,
        "--epochs",
        str(max(1, req.epochs)),
        "--patience",
        str(max(1, req.patience)),
        "--batch",
        str(max(1, req.batch)),
        "--nbs",
        str(max(1, req.nbs)),
        "--imgsz",
        str(req.imgsz),
        "--freeze",
        str(max(0, req.freeze)),
        "--device",
        req.device or "auto",
        "--workers",
        str(max(0, req.workers)),
        "--optimizer",
        req.optimizer or "auto",
        "--amp",
        "true" if req.amp else "false",
        "--cache",
        req.cache if req.cache in ("false", "ram", "disk") else "false",
        "--augment-preset",
        req.augment_preset,
    ]
    if req.size in ("n", "s", "m"):
        cmd.extend(["--size", req.size])
    if req.weights and req.weights.strip():
        cmd.extend(["--weights", req.weights.strip()])
    if req.data_yaml and req.data_yaml.strip():
        cmd.extend(["--data", req.data_yaml.strip()])
    if req.lr0 is not None and req.lr0 > 0:
        cmd.extend(["--lr0", str(req.lr0)])
    if req.smoke_test:
        cmd.append("--smoke-test")

    tag = "Smoke Test" if req.smoke_test else "Train"
    started = run_background_command(f"{tag} {clean_arch.upper()} ({clean_mode})", cmd)
    return {"started": started}


class ExportWeightsRequest(BaseModel):
    mode: str = "canopy"
    weights: str
    format: str = "tflite"
    imgsz: int = 640


@app.post("/api/jobs/export-weights")
def trigger_export_weights(req: ExportWeightsRequest) -> dict[str, Any]:
    if req.mode not in ("canopy", "ground"):
        raise HTTPException(
            status_code=400,
            detail="Mobile weight export supports 'canopy' or 'ground' detection models.",
        )
    cmd = [
        sys.executable,
        str(YOLO_DIR / "scripts" / "export_weights.py"),
        "--mode",
        req.mode,
        "--weights",
        req.weights.strip(),
        "--format",
        req.format if req.format in ("tflite", "onnx", "pt_only") else "tflite",
        "--imgsz",
        str(req.imgsz),
    ]
    started = run_background_command(f"Export {req.mode} mobile weights ({req.format})", cmd)
    return {"started": started}


@app.get("/api/fs/list")
def list_directories(path: str = "") -> dict[str, Any]:
    target = (
        Path(path).expanduser().resolve()
        if path.strip()
        else DEFAULT_SCRAPE_DIR.resolve()
    )
    if not target.exists():
        target = target.parent if target.parent.exists() else Path.home()
    if not target.is_dir():
        target = target.parent

    dirs: list[dict[str, str]] = []
    try:
        for entry in sorted(target.iterdir(), key=lambda p: p.name.lower()):
            if entry.is_dir() and not entry.name.startswith("."):
                dirs.append({"name": entry.name, "path": str(entry)})
    except PermissionError:
        pass

    shortcuts: list[dict[str, str]] = [
        {"label": "Default (raw_scraped)", "path": str(DEFAULT_SCRAPE_DIR)},
        {"label": "Downloads", "path": str(Path.home() / "Downloads")},
        {"label": "Home", "path": str(Path.home())},
    ]
    if os.name == "nt":
        import string

        for letter in string.ascii_uppercase:
            drive = Path(f"{letter}:\\")
            if drive.exists():
                shortcuts.append({"label": f"{letter}:\\", "path": str(drive)})

    parent = target.parent if target.parent != target else None
    return {
        "currentPath": str(target),
        "parentPath": str(parent) if parent else None,
        "dirs": dirs[:200],
        "shortcuts": shortcuts,
    }


if __name__ == "__main__":
    import uvicorn

    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "8000"))
    print(f"[WalnutIQ Background Worker] Starting FastAPI server on http://{host}:{port} ...")
    uvicorn.run(app, host=host, port=port)
