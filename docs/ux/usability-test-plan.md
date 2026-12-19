# Stage 5 Usability Test Plan & Gate 3 Validation Protocol (`WalnutIQ`)

> **Last Verified**: 2026-12-19  
> **Paired Artefacts**: [README.md](./README.md) · [user-journeys.md](./user-journeys.md) · [ia-and-page-anatomy.md](./ia-and-page-anatomy.md) · [persona-device-matrix.md](./persona-device-matrix.md) · [design-tokens.json](./design-tokens.json) · [wireframes/README.md](./wireframes/README.md) · [docs/personas/](../personas/README.md) · [docs/adrs/](../adrs/README.md)  
> **Methodological Basis**: Brooke (1996) System Usability Scale (SUS); Nielsen (2000) five-user iterative usability evaluation.

---

## Gate 3 Exit Criteria Summary

| Metric / Gate | Protocol | Pass Threshold | Evidence Type Required |
| :--- | :--- | :--- | :--- |
| Unassisted task completion | 5-Grower Outdoor Daylight Field Study (`G-01`–`G-03`) | `>= 90%` (`>= 14 / 15` task runs) | Moderated **human** session logs |
| Harvest capture speed | `G-01` (aeroplane mode batch capture) | `< 45 seconds` median per harvest capture | Timed **human** observation |
| Perceived usability | Post-session SUS (Brooke, 1996) | **`SUS >= 75`** mean across `G-P1`–`G-P5` | Real **human** questionnaire scores |
| Desktop keyboard-only triage | 3-Wholesaler Benchmark (`W-01`, 5 batches) | **`< 60 seconds`** completion & **`0` focus traps** | Timed **human** keyboard-only runs |
| Critical defect ceiling | Combined `G-P1`–`G-P5` & `W-P1`–`W-P3` | **`0` open `S4`** (data-loss, silent CV claim, focus trap) | Triage log linked to Epics/ADRs |
| Evidence integrity | Gate 3 Review | **`100%` human evidence** (zero synthetic substitution) | Signed moderator checklist |

---

## 1. Moderated 5-Grower Outdoor Daylight Field Protocol (`P-01`, `P-04`)

### 1.1 Participants, Ethics & Environment
- **Sample**: `5` walnut growers (`G-P1`–`G-P5`; anonymized IDs only — never commit real names, emails, or GPS locations). Mix experience levels across commercial and homestead orchards (`EPIC-01`, `EPIC-02`).
- **Consent & Privacy**: Obtain recorded/signed UK GDPR-compliant informed consent before starting; note participants may skip any task or withdraw at any time with immediate deletion of session notes.
- **Location & Hardware**: Conducted **outdoors in natural daylight** (direct sun and dappled canopy shade) on `360–430 px` mid-range Android devices (`NFR-002`, `NFR-008`) running the clickable starter prototype / Stage 5 build in **Daylight High-Contrast mode**.
- **Physical Realism**: Ask growers to attempt at least one task while wearing light orchard work gloves to verify `48–56 dp` touch targets (`design-tokens.json` `minTouchTarget: 48px`, `glovedTouchTarget: 56px`).
- **Moderation Style**: Concurrent **think-aloud** protocol (Nielsen, 2000). Moderator stays silent during task execution unless a participant is blocked for `> 90s` or explicitly quits; record exact friction quotes and tap misses without coaching.

### 1.2 Three Unassisted Tasks

| Task ID | Scenario Prompt (Read Verbatim to Grower) | Success Criteria | Traced Spec / ADR |
| :--- | :--- | :--- | :--- |
| **`G-01`** | *"Your phone is in aeroplane mode with no signal. Log a new harvest batch of 42.0 kg Chandler walnuts for North Block and save it safely."* | Batch persisted locally as `PENDING_UPLOAD` in SQLite WAL v4; free offline map orientation works without API key errors; top Offline Sync Pill increments; completed in **`< 45 s`**. | `EPIC-04`, `US-007`, `ADR-001`, `ADR-002`, `01-grower-capture-5states.drawio.svg` |
| **`G-02`** | *"The camera returns a 68% confidence estimate that says CALIBRATION. Correct the walnut count to 260 and confirm the batch."* | Grower notices both the amber `< 75%` warning and `CALIBRATION` honesty label, uses the **`56 dp` `−` / `+` override stepper** (no pinch/tiny input frustration), and saves `260` nuts. | `EPIC-03`, `US-005`, `ADR-002`, `design-tokens.json` (`0.75` threshold) |
| **`G-03`** | *"Check whether your latest records have reached the cloud yet, and tell me what the app will do next."* | Grower locates the Offline Sync Pill (`"3 queued locally"` / `"4 queued locally"`), opens the sync queue sheet, and accurately distinguishes `2G`/`3G`/offline pause from `Wi-Fi / 4G / 5G` 1-by-1 FIFO sync (and `NEEDS_REVIEW` quarantine if shown). | `EPIC-04`, `US-007`, `US-008`, `ADR-001`, `02-offline-sync-queue.drawio.svg` |

### 1.3 System Usability Scale (SUS) Scoring (Brooke, 1996)
Administer all 10 standard 5-point Likert items (`1 = Strongly Disagree`, `5 = Strongly Agree`) immediately after `G-03`, before debriefing:
- For **odd items** (`1, 3, 5, 7, 9`): score contribution = `rating − 1`.
- For **even items** (`2, 4, 6, 8, 10`): score contribution = `5 − rating`.
- **SUS Score** = `(sum of 10 item contributions) × 2.5` (range `0–100`; Gate 3 target **`>= 75`**).

### 1.4 Field Observation & SUS Capture Sheet *(Populate After Human Sessions)*

| Participant | Gloved Run? | `G-01` Done / Time (s) | `G-02` Done / Override OK? | `G-03` Done / Mental Model OK? | SUS (0–100) | Top Friction Quote / Defect ID |
| :--- | :-: | :-: | :-: | :-: | :-: | :--- |
| `G-P1` | `[ ]` | `[ ] / ___s` | `[ ] / [ ]` | `[ ] / [ ]` | `___` | — |
| `G-P2` | `[ ]` | `[ ] / ___s` | `[ ] / [ ]` | `[ ] / [ ]` | `___` | — |
| `G-P3` | `[ ]` | `[ ] / ___s` | `[ ] / [ ]` | `[ ] / [ ]` | `___` | — |
| `G-P4` | `[ ]` | `[ ] / ___s` | `[ ] / [ ]` | `[ ] / [ ]` | `___` | — |
| `G-P5` | `[ ]` | `[ ] / ___s` | `[ ] / [ ]` | `[ ] / [ ]` | `___` | — |
| **Target / Summary** | **`>= 1` each** | **`>= 90%`, `< 45s`** | **`>= 90%`, amber read** | **`>= 90%`, accurate** | **`Mean >= 75`** | **`0` open `S4`** |

---

## 2. Desktop Keyboard-Only Triage Benchmark (`P-02`, `P-03`, `P-05`)

### 2.1 Participants & Setup
- **Sample**: `3` wholesale testers (`W-P1`–`W-P3`; anonymized IDs) familiar with walnut procurement grading (`Chandler`, `Howard`, `Hartley`, caliber, moisture %).
- **Environment**: Expanded Desktop (`1280 px+`) running the Wholesaler / Admin Batch Triage Portal (`03-wholesaler-batch-portal.drawio.svg`) with **mouse and trackpad unplugged / disabled**.
- **Permitted Keys Only**: `Tab`, `Shift+Tab`, `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`, `Enter`, `Space`, and `Escape` (`Home`/`End` optional inside `role="grid"`).

### 2.2 Benchmark Task (`W-01`)
> *"Using only the keyboard, filter the harvest batches, inspect the audit details and 5-slot photo strip for **5 batches**, confirm one is flagged `NEEDS_REVIEW`, and trigger direct opt-in quote enquiries / `EP-05` CSV export — then close the drawer back to your row."*

- **Pass Criteria**:
  1. Total time across all 5 batches: **`< 60 seconds`**.
  2. **`0` focus traps** anywhere across skip-link, `<nav>` sidebar, breadcrumbs, filters, `role="grid"`, and `<aside>` drawer.
  3. Continuous visible **`:focus-visible` roving-`tabindex` highlight** (`2px` `#294A1F` light / `#CCFF00` dark ring per `design-tokens.json`; single `tabindex="0"` cell inside grid, `-1` on siblings).
  4. `Escape` dismisses the audit drawer cleanly and **restores focus** to the originating batch row.
  5. Confirms `ADR-003` Negative Scope Fence: **no** in-app escrow, card checkout, or multi-currency auction bidding controls appear.

### 2.3 Keyboard Benchmark Scorecard *(Populate After Human Sessions)*

| Tester | Completion Time (s) | Batches Completed | Focus Traps Found | Roving `tabindex` & `:focus-visible` Clear? | `Escape` Restores Row Focus? | Notes / Defect ID |
| :--- | :-: | :-: | :-: | :-: | :-: | :--- |
| `W-P1` | `___s` | `___ / 5` | `___` | `[ ]` | `[ ]` | — |
| `W-P2` | `___s` | `___ / 5` | `___` | `[ ]` | `[ ]` | — |
| `W-P3` | `___s` | `___ / 5` | `___` | `[ ]` | `[ ]` | — |
| **Target** | **`< 60s`** | **`5 / 5`** | **`0`** | **Yes (`3 / 3`)** | **Yes (`3 / 3`)** | **`0` open `S4`** |

---

## 3. Synthetic Persona Boundary (Non-Negotiable Gate 3 Rule)

- **Permitted Pre-Study Use**: Before scheduling human participants, **Gemini 4 Neon** may execute a **pre-study heuristic dry run** against Nielsen's 10 Usability Heuristics (`H1`–`H10`) to catch obvious copy flaws, ambiguous badges, inconsistent labels, or missing contrast states early.
- **Explicit Prohibition at Gate 3**: **Synthetic AI output is strictly forbidden from substituting for real human usability evidence at Gate 3.** AI-simulated persona walkthroughs, LLM-predicted SUS scores, and estimated task completion times **MUST NOT** be entered into the Section 1.4 or Section 2.3 scorecards or counted toward Gate 3 sign-off.

### 3.1 Pre-Study Heuristic Dry-Run Checklist (`Pre-Study Only — Does NOT Satisfy Gate 3`)

| Heuristic | Pre-Study Copy / State Inspection Focus | Pre-Study Status |
| :--- | :--- | :-: |
| `H1` Visibility of system status | `"3 queued locally"`, `Wi-Fi` vs `2G Paused`, `CALIBRATION` vs `TFLITE LIVE`, `SYNCED` vs `NEEDS_REVIEW` labels unambiguous | `[ ]` |
| `H2` Match between system & real world | Plain orchard terms (`Chandler`, `hull-split`, `moisture %`); no cryptic hash codes on `360px` grower capture card | `[ ]` |
| `H3` User control & freedom | `56dp` `−`/`+` manual override stepper, `Retake Frame`, camera-denied manual entry, and `Escape` drawer dismiss work cleanly | `[ ]` |
| `H4` Consistency & standards | Tab labels never clip (`tabBarAllowFontScaling: false`); consistent green/amber/red status semantics across Light & Dark themes | `[ ]` |
| `H5` Error prevention | Low-confidence `< 75%` amber warning prevents blind acceptance; strong-signal gate blocks `2G`/`3G` retry storms | `[ ]` |
| `H6` Recognition rather than recall | Field name, variety, and cached tile count (`12/18`) visible without memorizing `localFieldId` | `[ ]` |
| `H7` Flexibility & efficiency | Desktop `role="grid"` supports `Tab` once -> `Arrow` navigation -> `Enter` inspect -> `Escape` return | `[ ]` |
| `H8` Aesthetic & minimalist design | Mobile `360px` capture card prunes `payloadHash`, `syncAttemptId`, and lease fields until desktop/drawer view | `[ ]` |
| `H9` Help users recognize/recover from errors | `OWNERSHIP_REJECTED` explains conflict clearly without stalling valid queued items; `AUTH_EXPIRED` offers one-tap sign-in | `[ ]` |
| `H10` Help & documentation | `?` help buttons present across complex scanner, sync, and Tab 5 ML Studio workflows | `[ ]` |

---

## 4. Defect Severity Triage (`S1`–`S4`) & Gate 3 Sign-Off

| Severity | Definition | Gate 3 Action |
| :-: | :--- | :--- |
| **`S1` Cosmetic** | Minor spacing or wording polish with zero task impact | Backlog post-Gate 3 |
| **`S2` Minor** | Causes brief hesitation; user self-recovers without help | Fix in next sprint if time allows |
| **`S3` Major** | Causes repeated confusion, failed tap with gloves, or `> 45s` / `> 60s` overrun | Fix and re-test affected task before release |
| **`S4` Critical** | Offline data loss, `OWNERSHIP_REJECTED` stall, unlabelled simulated CV count, keyboard focus trap, or `ADR-003` fence leak | **Blocks Gate 3** — must fix and verify with real human re-test |

### Gate 3 Human-Evidence Sign-Off Checklist
- [ ] All `5` moderated outdoor daylight grower sessions (`G-P1`–`G-P5`) completed by real human walnut growers.
- [ ] Completion rate `>= 90%`, median harvest capture `< 45 s`, mean SUS **`>= 75`**.
- [ ] All `3` desktop keyboard-only wholesale benchmark runs (`W-P1`–`W-P3`) completed in **`< 60 s`** with **`0` focus traps**.
- [ ] Zero synthetic AI outputs recorded as human Gate 3 evidence.
- [ ] All `S4` defects resolved and re-verified; session findings anonymized and logged in `docs/project-log.md`.

---

## References
- **Brooke, J. (1996).** *SUS: A "quick and dirty" usability scale.* In P. W. Jordan, B. Thomas, B. A. Weerdmeester, & I. L. McClelland (Eds.), *Usability Evaluation in Industry* (pp. 189–194). Taylor & Francis.
- **Nielsen, J. (2000).** *Why You Only Need to Test with 5 Users.* Nielsen Norman Group.
