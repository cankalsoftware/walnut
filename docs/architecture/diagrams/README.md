# Architecture & Design Diagrams (`WalnutIQ`)

> **Last Verified**: 2026-12-18  
> **Source of Truth**: Derived from `docs/adrs/` (`ADR-001`–`ADR-003`), `docs/epic/` (`EPIC-01`–`EPIC-08`), `convex/schema.ts`, `convex/sync.ts`, `src/services/sqliteCache.ts`, `src/services/offlineSyncService.ts`, `src/services/offlineMapCacheService.ts`, `src/services/yoloService.ts`, `weights/manifest.json`, and `backend/server.py` (paired with machine-enforceable contracts in [../contracts/README.md](../contracts/README.md)).

## 1. Diagram Index & Traceability

| # | File | Standard & View | Mermaid Type | Traced ADRs, Epics & Contracts |
| :-: | :--- | :--- | :--- | :--- |
| 01 | [01-c4-system-context.mmd](./01-c4-system-context.mmd) | **C4 Level 1** — System Context | `flowchart LR` | `EPIC-01`–`EPIC-08`, `ADR-001`, `ADR-002`, `ADR-003` |
| 02 | [02-c4-container.mmd](./02-c4-container.mmd) | **C4 Level 2** — Container View | `flowchart TD` | `ADR-001`, `ADR-002`, `ADR-003`, `openapi.yaml`, `asyncapi.yaml` |
| 03 | [03-c4-component.mmd](./03-c4-component.mmd) | **C4 Level 3** — Component View (Mobile & Vision) | `flowchart TD` | `src/services/`, `convex/sync.ts`, `ADR-001`, `ADR-002` |
| 04 | [04-uml-use-case.mmd](./04-uml-use-case.mmd) | **UML Core 1/6** — Use Case Diagram | `flowchart LR` | `EPIC-01`–`EPIC-07`, `US-001`–`US-014` |
| 05 | [05-uml-activity.mmd](./05-uml-activity.mmd) | **UML Core 2/6** — Activity Diagram (Sync State Machine) | `flowchart TD` | `US-007`, `US-008`, `ADR-001` |
| 06 | [06-uml-sequence.mmd](./06-uml-sequence.mmd) | **UML Core 3/6** — Sequence Diagram | `sequenceDiagram` | `US-003`, `US-007`, `US-008`, `ADR-001`, `ADR-002`, `asyncapi.yaml` |
| 07 | [07-uml-class.mmd](./07-uml-class.mmd) | **UML Core 4/6** — Class Diagram | `classDiagram` | `10-erd.mmd`, `convex/schema.ts`, `sqliteCache.ts`, `*.yaml` |
| 08 | [08-uml-component.mmd](./08-uml-component.mmd) | **UML Core 5/6** — Component Diagram | `flowchart LR` | `openapi.yaml`, `asyncapi.yaml`, `walnut-ml-datasets.odcs.yaml` |
| 09 | [09-uml-deployment.mmd](./09-uml-deployment.mmd) | **UML Core 6/6** — Deployment Diagram | `flowchart TD` | Mobile Field Phone, Vercel Web, Convex Cloud, ML GPU Worker |
| 10 | [10-erd.mmd](./10-erd.mmd) | **ERD** — Entity-Relationship Diagram | `erDiagram` | Cross-checked field-for-field with `07-uml-class.mmd`, `convex/schema.ts`, `sqliteCache.ts` |
| 11 | [11-bpmn-swimlane.mmd](./11-bpmn-swimlane.mmd) | **BPMN 2.0** — Cross-Actor Swimlane Workflow | `flowchart LR` | Grower, Sync Outbox/Cloud, ML Admin & Wholesale Buyer flows |
| 12 | [12-dfd-level-0-and-1.mmd](./12-dfd-level-0-and-1.mmd) | **DFD Levels 0 & 1** — Trust Boundaries & CRISP-ML(Q) Gate | `flowchart TD` | `ADR-001`–`ADR-003`, PII isolation, `walnut-ml-datasets.odcs.yaml` |
| 13 | [13-epic-dependency-roadmap.mmd](./13-epic-dependency-roadmap.mmd) | **Roadmap** — Epic Horizons & Guardrails | `flowchart LR` | `docs/epic/README.md`, `ADR-001`–`ADR-003` |

## 2. Cross-Check Parity Matrix
- **Data Parity (`07-uml-class.mmd` <-> `10-erd.mmd` <-> `../contracts/*.yaml`)**: Entity names, field identifiers (`localFieldId`, `localRecordId`, `orchardFieldId`, `payloadHash`, `weightKg`, `moisturePct`, `hullSplitPct`, `mobileFile`, `fallbackSimulation`), casing (`camelCase` in Convex/SQLite, Pydantic/CamelCase in FastAPI/ODCS), and types match verbatim across domain classes, Convex/SQLite tables, and OpenAPI/AsyncAPI/ODCS schemas.
- **Security & Anonymisation Parity (`12-dfd-level-0-and-1.mmd` <-> `docs/adrs/` <-> `walnut-ml-datasets.odcs.yaml`)**: Trust boundaries enforce Clerk JWT auth, `ADMIN_WORKER_TOKEN` worker protection, single-grower `by_local_field_id` ownership (`ADR-001`), opt-in B2B contact visibility & UK GDPR erasure, server-side SKU pricing with zero custody (`ADR-002` / `ADR-003`), and CRISP-ML(Q) EXIF/PII stripping before isolated `walnut_canopy` / `walnut_ground` dataset training.

## 3. How to View & Export
- **In IDE (VS Code / Antigravity)**: Install a Mermaid preview extension (*Markdown Preview Mermaid Support* or *Mermaid Editor*) and open any `.mmd` file directly.
- **Browser / Quick Render**: Copy any `.mmd` file content into `https://mermaid.live` or inspect directly on GitHub (native `.mmd` and `.md` rendering).
- **Export PNG / SVG (Optional CLI)**:
  ```powershell
  npx -y @mermaid-js/mermaid-cli -i docs/architecture/diagrams/02-c4-container.mmd -o docs/architecture/diagrams/02-c4-container.svg
  ```

## 4. Maintenance Rule
- Whenever an accepted ADR, Convex table, SQLite migration, FastAPI route, trust boundary, or Epic horizon changes, update the affected `.mmd` file(s), sibling YAML contracts (`../contracts/`), and this index table in the same commit.
