"""
Content: Pure Python domain contracts mirroring `src/domain/contracts/moisture.ts`
and ADR-002 isolated dataset targets (`canopy` vs `ground`).
Must remain free of FastAPI, Ultralytics, PyTorch, ONNX, OpenCV, and Pillow imports.
"""

from __future__ import annotations

import math

HARVEST_MOISTURE_MIN_PCT = 0.0
HARVEST_MOISTURE_MAX_PCT = 100.0
HARVEST_MOISTURE_DRY_SAFE_MAX_PCT = 8.0
HARVEST_MOISTURE_MOLD_RISK_PCT = 10.0
ISOLATED_DATASET_TARGETS = frozenset({"canopy", "ground"})


def validate_harvest_moisture_pct(value: float) -> str:
    """Validate harvest moisture percentage in (0, 100] and return storage band."""
    if not math.isfinite(value) or value <= HARVEST_MOISTURE_MIN_PCT or value > HARVEST_MOISTURE_MAX_PCT:
        raise ValueError(
            f"Harvest moisture percentage must be finite and in (>{HARVEST_MOISTURE_MIN_PCT}%, {HARVEST_MOISTURE_MAX_PCT}%]."
        )
    if value > HARVEST_MOISTURE_MOLD_RISK_PCT:
        return "mold_risk"
    if value > HARVEST_MOISTURE_DRY_SAFE_MAX_PCT:
        return "borderline"
    return "dry_safe"


def validate_dataset_target(target: str) -> str:
    """Enforce ADR-002 dataset isolation: target must be 'canopy' or 'ground'."""
    normalized = target.strip().lower()
    if normalized not in ISOLATED_DATASET_TARGETS:
        raise ValueError(
            f"Invalid isolated dataset target {target!r}; expected one of {sorted(ISOLATED_DATASET_TARGETS)}."
        )
    return normalized
