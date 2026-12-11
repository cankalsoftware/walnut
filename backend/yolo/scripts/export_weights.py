"""
Walnut Analysis — Mobile Weight Exporter
Copies your trained .pt file into the root /weights folder, exports mobile-ready
TFLite/ONNX formats, and updates /weights/manifest.json for the Expo app.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

_YOLO_ROOT = Path(__file__).resolve().parent.parent
os.environ.setdefault("YOLO_CONFIG_DIR", str(_YOLO_ROOT / ".ultralytics"))


def main() -> None:
    parser = argparse.ArgumentParser(description="Stage and export trained YOLO weights to /weights")
    parser.add_argument(
        "--mode",
        type=str,
        choices=["canopy", "ground"],
        required=True,
        help="Target detector mode: 'canopy' or 'ground'",
    )
    parser.add_argument(
        "--weights",
        type=str,
        required=True,
        help="Path to the trained PyTorch .pt weight file",
    )
    parser.add_argument(
        "--format",
        type=str,
        choices=["tflite", "onnx", "pt_only"],
        default="tflite",
        help="Mobile export format (default: tflite)",
    )
    parser.add_argument("--imgsz", type=int, default=640, help="Inference input resolution")
    args = parser.parse_args()

    yolo_root = Path(__file__).resolve().parent.parent
    repo_root = yolo_root.parent.parent
    weights_root = repo_root / "weights"
    target_dir = weights_root / args.mode
    target_dir.mkdir(parents=True, exist_ok=True)

    source_pt = Path(args.weights).resolve()
    if not source_pt.exists():
        raise FileNotFoundError(f"Trained weight file not found: {source_pt}")

    dest_pt = target_dir / f"walnut_{args.mode}.pt"
    shutil.copy2(source_pt, dest_pt)
    print(f"[Weights] Copied master PyTorch weight to: {dest_pt}")

    exported_mobile_file = dest_pt.name
    if args.format != "pt_only":
        try:
            from ultralytics import YOLO

            model = YOLO(str(dest_pt))
            export_path = model.export(format=args.format, imgsz=args.imgsz, half=True)
            if not export_path:
                raise RuntimeError(f"Ultralytics returned no artifact for format '{args.format}'.")
            resolved_export = Path(str(export_path)).resolve()
            if not resolved_export.exists() or resolved_export.stat().st_size == 0:
                raise FileNotFoundError(f"Exported artifact missing or empty: {resolved_export}")
            if resolved_export.suffix.lower() != f".{args.format}":
                raise ValueError(
                    f"Expected .{args.format} output, got '{resolved_export.name}'."
                )
            if resolved_export.parent != target_dir:
                dest_mobile = target_dir / f"walnut_{args.mode}.{args.format}"
                shutil.copy2(resolved_export, dest_mobile)
                exported_mobile_file = dest_mobile.name
            else:
                exported_mobile_file = resolved_export.name
            print(f"[Weights] Exported mobile weight: {target_dir / exported_mobile_file}")
        except Exception as exc:
            print(
                f"[Weights] ERROR: Mobile '{args.format}' export failed ({exc}). "
                "For .tflite export ensure `onnx2tf`, `tensorflow`, and `tf_keras` are installed. "
                "weights/manifest.json was NOT marked ready.",
                file=sys.stderr,
            )
            sys.exit(1)

    manifest_path = weights_root / "manifest.json"
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    else:
        manifest = {"models": {}}

    manifest["updatedAt"] = datetime.now(timezone.utc).isoformat()
    existing_entry = manifest.get("models", {}).get(args.mode, {})
    existing_entry.update(
        {
            "ptFile": f"weights/{args.mode}/{dest_pt.name}",
            "mobileFile": f"weights/{args.mode}/{exported_mobile_file}",
            "inputSize": args.imgsz,
            "ready": True,
            "fallbackSimulation": False,
            "updatedAt": manifest["updatedAt"],
        }
    )
    manifest.setdefault("models", {})[args.mode] = existing_entry

    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"[Weights] Updated {manifest_path}")


if __name__ == "__main__":
    main()

