"""
Content: Pure Python domain tests (unittest, pytest-compatible) verifying exact
BVA parity with `src/domain/contracts/moisture.ts`, seeded property checks,
ADR-002 dataset isolation, and static AST enforcement of `backend/importlinter.toml`.
"""

from __future__ import annotations

import ast
import math
import random
import unittest
from pathlib import Path

from backend.domain.contracts import (
    HARVEST_MOISTURE_DRY_SAFE_MAX_PCT,
    HARVEST_MOISTURE_MAX_PCT,
    HARVEST_MOISTURE_MIN_PCT,
    HARVEST_MOISTURE_MOLD_RISK_PCT,
    validate_dataset_target,
    validate_harvest_moisture_pct,
)

REPO_ROOT = Path(__file__).resolve().parent.parent
FORBIDDEN_MODULES = {
    "fastapi",
    "ultralytics",
    "torch",
    "onnxruntime",
    "cv2",
    "PIL",
    "backend.server",
}


class BackendDomainContractsTest(unittest.TestCase):
    def test_harvest_moisture_three_value_bva(self) -> None:
        valid_cases = [
            (0.01, "dry_safe"),
            (7.99, "dry_safe"),
            (8.0, "dry_safe"),
            (8.01, "borderline"),
            (9.99, "borderline"),
            (10.0, "borderline"),
            (10.01, "mold_risk"),
            (99.99, "mold_risk"),
            (100.0, "mold_risk"),
        ]
        for value, expected in valid_cases:
            with self.subTest(value=value):
                self.assertEqual(validate_harvest_moisture_pct(value), expected)

        invalid_cases = [-0.01, 0.0, 100.01, math.nan, math.inf, -math.inf]
        for value in invalid_cases:
            with self.subTest(invalid=value):
                with self.assertRaises(ValueError):
                    validate_harvest_moisture_pct(value)

    def test_harvest_moisture_seeded_property_check(self) -> None:
        rng = random.Random(42)
        for _ in range(200):
            val = rng.uniform(-50.0, 150.0)
            if HARVEST_MOISTURE_MIN_PCT < val <= HARVEST_MOISTURE_MAX_PCT:
                band = validate_harvest_moisture_pct(val)
                if val > HARVEST_MOISTURE_MOLD_RISK_PCT:
                    self.assertEqual(band, "mold_risk")
                elif val > HARVEST_MOISTURE_DRY_SAFE_MAX_PCT:
                    self.assertEqual(band, "borderline")
                else:
                    self.assertEqual(band, "dry_safe")
            else:
                with self.assertRaises(ValueError):
                    validate_harvest_moisture_pct(val)

    def test_dataset_target_isolation(self) -> None:
        self.assertEqual(validate_dataset_target("canopy"), "canopy")
        self.assertEqual(validate_dataset_target("  GROUND  "), "ground")
        for bad in ("all", "combined", "mixed", ""):
            with self.subTest(bad=bad):
                with self.assertRaises(ValueError):
                    validate_dataset_target(bad)

    def test_ast_importlinter_boundaries(self) -> None:
        domain_dir = REPO_ROOT / "backend" / "domain"
        py_files = sorted(domain_dir.glob("*.py"))
        self.assertGreater(len(py_files), 0)

        for py_file in py_files:
            tree = ast.parse(py_file.read_text(encoding="utf-8"), filename=str(py_file))
            for node in ast.walk(tree):
                if isinstance(node, ast.Import):
                    for alias in node.names:
                        top = alias.name.split(".")[0]
                        self.assertNotIn(alias.name, FORBIDDEN_MODULES, msg=str(py_file))
                        self.assertNotIn(top, FORBIDDEN_MODULES, msg=str(py_file))
                elif isinstance(node, ast.ImportFrom) and node.module:
                    top = node.module.split(".")[0]
                    self.assertNotIn(node.module, FORBIDDEN_MODULES, msg=str(py_file))
                    self.assertNotIn(top, FORBIDDEN_MODULES, msg=str(py_file))


if __name__ == "__main__":
    unittest.main()
