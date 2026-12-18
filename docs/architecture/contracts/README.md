# Interface & Data Contracts (`WalnutIQ`)

> **Last Verified**: 2026-12-18  
> **Paired Diagrams**: [../diagrams/README.md](../diagrams/README.md)

## 1. Contract Inventory & Traceability

All three open standards below reflect verified boundaries present in the WalnutIQ repository (`backend/server.py`, `src/services/offlineSyncService.ts`, `src/services/sqliteCache.ts`, `convex/sync.ts`, `convex/schema.ts`, and `weights/manifest.json`). None were omitted because WalnutIQ implements all three boundary types: synchronous FastAPI ML endpoints, an asynchronous offline-first SQLite WAL outbox, and isolated YOLO dataset/harvest ledger schemas.

| Contract File | Standard | Enforced Scope | Verified By |
| :--- | :--- | :--- | :--- |
| [openapi.yaml](./openapi.yaml) | OpenAPI `3.1.0` | Synchronous HTTP REST API in `backend/server.py` (`/api/status`, `/api/system/capabilities`, `/api/training/dataset-check`, `/api/jobs/*`, `/api/fs/list`) + `ADMIN_WORKER_TOKEN` security schemes | `backend/server.py` |
| [asyncapi.yaml](./asyncapi.yaml) | AsyncAPI `3.1.0` | Sequential 1-by-1 FIFO SQLite WAL outbox -> `convex/sync.ts` `syncSingleOfflineRecord` (`wifi`/`4g`/`5g` gate, single-grower ownership, idempotency ACKs & `NEEDS_REVIEW` / `PENDING_UPLOAD` error states per `ADR-001`) | `tests/offlineSync.adr001.test.ts`, `src/services/offlineSyncService.ts`, `convex/sync.ts` |
| [walnut-ml-datasets.odcs.yaml](./walnut-ml-datasets.odcs.yaml) | ODCS `v3.2.0` (`DataContract`) | `weights/manifest.json` fail-hard `.tflite` readiness flags (`ADR-002`), isolated `walnut_canopy` / `walnut_ground` integrity checks, CRISP-ML(Q) EXIF/PII redaction gate, and `harvestBatches` / `yoloScans` schema parity (`07-uml-class.mmd` <-> `10-erd.mmd`) | `weights/manifest.json`, `convex/schema.ts`, `backend/yolo/scripts/export_weights.py` |

## 2. Build -> Validate -> Consume Downstream Workflow
1. **Build**: Derive field names, enum values, HTTP status codes, and security/PII guards directly from `docs/adrs/` (`ADR-001`, `ADR-002`, `ADR-003`), `docs/architecture/diagrams/`, and shipped TypeScript/Convex/FastAPI code.
2. **Validate**:
   - **OpenAPI `3.1.0`**: `npx -y @redocly/cli lint docs/architecture/contracts/openapi.yaml`
   - **AsyncAPI `3.1.0`**: `npx -y @asyncapi/cli validate docs/architecture/contracts/asyncapi.yaml`
   - **ODCS `v3.2.0`**: Automatic SchemaStore IDE linting via the `*.odcs.yaml` suffix, or `datacontract lint docs/architecture/contracts/walnut-ml-datasets.odcs.yaml`
   - **YAML Syntax**: `python -c "import yaml, glob; [yaml.safe_load(open(f, encoding='utf-8')) for f in glob.glob('docs/architecture/contracts/*.yaml')]"`
3. **Consume Downstream**: Update `tests/offlineSync.adr001.test.ts`, `convex/sync.ts`, `backend/server.py`, and paired Mermaid diagrams (`07-uml-class.mmd`, `10-erd.mmd`, `12-dfd-level-0-and-1.mmd`) whenever a schema field, channel, or endpoint changes.
