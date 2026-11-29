"""
WalnutIQ: Tree Care & AI Count — Unified YOLO Training Script
Supports YOLOv8, YOLO11, and YOLO26 architectures for:
  1. 'canopy'   (In-tree walnut counting — defaults to 's' small scale for dense occluded clusters)
  2. 'ground'   (Post-harvest ground walnut finder — defaults to 'n' nano scale for 30-60 FPS mobile sweeps)
  3. 'classify' (Orchard walnut health classifier — defaults to 'n' nano scale)
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path
from typing import Any

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

# Keep Ultralytics settings & cache inside the project workspace
_YOLO_ROOT = Path(__file__).resolve().parent.parent
os.environ.setdefault("YOLO_CONFIG_DIR", str(_YOLO_ROOT / ".ultralytics"))

from ultralytics import YOLO

AUGMENT_PRESETS: dict[str, dict[str, float]] = {
    "canopy_dense": {
        "hsv_h": 0.015,
        "hsv_s": 0.7,
        "hsv_v": 0.4,
        "mosaic": 1.0,
        "mixup": 0.10,
        "flipud": 0.0,
        "degrees": 10.0,
    },
    "ground_rotate": {
        "hsv_h": 0.015,
        "hsv_s": 0.7,
        "hsv_v": 0.5,
        "mosaic": 1.0,
        "mixup": 0.15,
        "flipud": 0.5,
        "degrees": 45.0,
    },
    "smoke_minimal": {
        "hsv_h": 0.01,
        "hsv_s": 0.4,
        "hsv_v": 0.3,
        "mosaic": 0.5,
        "mixup": 0.0,
        "flipud": 0.0,
        "degrees": 0.0,
    },
}


def resolve_checkpoint(
    arch: str, size: str | None, mode: str, custom_model: str | None
) -> str:
    """Resolve the Ultralytics checkpoint filename or custom weights path."""
    if custom_model:
        return custom_model
    if mode == "classify":
        chosen_size = size if size else "n"
        return f"{arch}{chosen_size}-cls.pt"
    chosen_size = size if size else ("s" if mode == "canopy" else "n")
    return f"{arch}{chosen_size}.pt"


def resolve_classify_dir(target: Path) -> Path:
    """Resolve classification YAML (`walnut_classify.yaml`) to its folder containing train/val."""
    if not target.is_file() or target.suffix.lower() not in (".yaml", ".yml"):
        return target
    raw_path = ""
    try:
        import yaml

        loaded = yaml.safe_load(target.read_text(encoding="utf-8")) or {}
        raw_path = str(loaded.get("path", "") or "").strip()
    except Exception:
        for line in target.read_text(encoding="utf-8").splitlines():
            stripped = line.strip()
            if stripped.startswith("path:"):
                raw_path = stripped.split(":", 1)[1].strip()
                break
    return (target.parent / raw_path).resolve() if raw_path else target.parent


def resolve_augment_kwargs(mode: str, preset: str) -> dict[str, float]:
    """Return augmentation kwargs tuned for detection vs classification."""
    if mode == "classify":
        return {"hsv_h": 0.015, "hsv_s": 0.5, "hsv_v": 0.4}
    if preset in AUGMENT_PRESETS:
        return dict(AUGMENT_PRESETS[preset])
    return dict(AUGMENT_PRESETS["ground_rotate" if mode == "ground" else "canopy_dense"])


def _safe_float(val: Any) -> float | None:
    try:
        num = float(val)
        return num if num == num else None
    except (TypeError, ValueError):
        return None


def attach_progress_callback(model: YOLO, total_epochs: int, mode: str) -> None:
    """Attach an Ultralytics fit callback emitting structured progress lines for UI streaming."""

    def _on_fit_epoch_end(trainer: Any) -> None:
        epoch = int(getattr(trainer, "epoch", 0)) + 1
        epochs = max(1, int(getattr(trainer, "epochs", total_epochs)))
        pct = min(100, max(1, round((epoch / epochs) * 100)))
        metrics = getattr(trainer, "metrics", {}) or {}
        loss_items = getattr(trainer, "loss_items", None)

        parts = [f"[Train] Progress {epoch}/{epochs} ({pct}%)"]
        if mode == "classify":
            top1 = _safe_float(metrics.get("metrics/accuracy_top1"))
            top5 = _safe_float(metrics.get("metrics/accuracy_top5"))
            train_loss = _safe_float(metrics.get("train/loss"))
            if train_loss is not None:
                parts.append(f"loss={train_loss:.4f}")
            if top1 is not None:
                parts.append(f"top1={top1:.4f}")
            if top5 is not None:
                parts.append(f"top5={top5:.4f}")
        else:
            box_loss = _safe_float(
                metrics.get("train/box_loss")
                or (loss_items[0] if loss_items is not None and len(loss_items) > 0 else None)
            )
            cls_loss = _safe_float(
                metrics.get("train/cls_loss")
                or (loss_items[1] if loss_items is not None and len(loss_items) > 1 else None)
            )
            map50 = _safe_float(metrics.get("metrics/mAP50(B)"))
            map50_95 = _safe_float(metrics.get("metrics/mAP50-95(B)"))
            if box_loss is not None:
                parts.append(f"box_loss={box_loss:.4f}")
            if cls_loss is not None:
                parts.append(f"cls_loss={cls_loss:.4f}")
            if map50 is not None:
                parts.append(f"mAP50={map50:.4f}")
            if map50_95 is not None:
                parts.append(f"mAP50_95={map50_95:.4f}")

        print(" | ".join(parts), flush=True)

    model.add_callback("on_fit_epoch_end", _on_fit_epoch_end)


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Train YOLOv8 / YOLO11 / YOLO26 models for WalnutIQ: Tree Care & AI Count"
    )
    parser.add_argument("--mode", type=str, choices=["canopy", "ground", "classify"], required=True)
    parser.add_argument("--arch", type=str, choices=["yolov8", "yolo11", "yolo26"], default="yolo11")
    parser.add_argument("--size", type=str, choices=["n", "s", "m"], default=None)
    parser.add_argument("--weights", type=str, default=None)
    parser.add_argument("--data", type=str, default=None, help="Optional YAML or folder override")
    parser.add_argument("--epochs", type=int, default=100)
    parser.add_argument("--patience", type=int, default=20)
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--batch", type=int, default=16)
    parser.add_argument("--nbs", type=int, default=64, help="Nominal batch size for gradient accumulation")
    parser.add_argument("--freeze", type=int, default=0, help="Number of leading layers to freeze")
    parser.add_argument("--device", type=str, default="auto", help="auto | cpu | 0 | mps")
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--optimizer", type=str, default="auto")
    parser.add_argument("--lr0", type=float, default=None)
    parser.add_argument("--amp", type=str, choices=["true", "false"], default="true")
    parser.add_argument("--cache", type=str, choices=["false", "ram", "disk"], default="false")
    parser.add_argument(
        "--augment-preset",
        type=str,
        choices=["orchard_default", "canopy_dense", "ground_rotate", "smoke_minimal"],
        default="orchard_default",
    )
    parser.add_argument("--smoke-test", action="store_true", help="Short validation smoke run")
    return parser


def main() -> None:
    args = build_arg_parser().parse_args()

    yolo_dir = Path(__file__).resolve().parent.parent
    config_map = {
        "canopy": yolo_dir / "configs" / "walnut_canopy.yaml",
        "ground": yolo_dir / "configs" / "walnut_ground.yaml",
        "classify": yolo_dir / "datasets" / "walnut_classify",
    }
    data_target = Path(args.data).expanduser().resolve() if args.data else config_map[args.mode]
    if not data_target.exists():
        raise FileNotFoundError(f"Training data config/folder not found: {data_target}")
    if args.mode == "classify":
        data_target = resolve_classify_dir(data_target)

    checkpoint = resolve_checkpoint(args.arch, args.size, args.mode, args.weights)
    run_tag = "smoke" if args.smoke_test else args.arch
    print(
        f"[WalnutIQ YOLO] Mode: {args.mode} | Arch: {args.arch} | Checkpoint: {checkpoint} | "
        f"Data: {data_target} | Epochs: {args.epochs} | Batch: {args.batch} (nbs={args.nbs}) | "
        f"Freeze: {args.freeze} | ImgSz: {args.imgsz} | Device: {args.device}",
        flush=True,
    )

    model = YOLO(checkpoint)
    attach_progress_callback(model, args.epochs, args.mode)

    train_kwargs: dict[str, Any] = {
        "data": str(data_target),
        "epochs": args.epochs,
        "patience": args.patience,
        "imgsz": args.imgsz,
        "batch": args.batch,
        "nbs": args.nbs,
        "workers": args.workers,
        "optimizer": args.optimizer,
        "amp": args.amp == "true",
        "cache": False if args.cache == "false" else args.cache,
        "project": str(yolo_dir / "runs"),
        "name": f"walnut_{args.mode}_{run_tag}",
        **resolve_augment_kwargs(args.mode, args.augment_preset),
    }
    if args.freeze > 0:
        train_kwargs["freeze"] = args.freeze
    if args.device and args.device.lower() != "auto":
        train_kwargs["device"] = args.device
    if args.lr0 is not None and args.lr0 > 0:
        train_kwargs["lr0"] = args.lr0

    results = model.train(**train_kwargs)
    best_pt = Path(results.save_dir) / "weights" / "best.pt"

    print(f"[WalnutIQ YOLO] Training complete! Results saved to: {results.save_dir}", flush=True)
    print(f"[Train] Best weights: {best_pt}", flush=True)
    if args.mode in ("canopy", "ground"):
        print(
            f"Next step: Export weights with `python backend/yolo/scripts/export_weights.py "
            f"--mode {args.mode} --weights \"{best_pt}\"`",
            flush=True,
        )


if __name__ == "__main__":
    main()
