# HBL Draft Format-6 — Visual QA report (2026-11-30)

## Verdict

Format-6 measured path corrected for wiped place/date underline, dual cargo units, signature wipe, and pin chrome restroke. **Not** marked `accepted` (needs harness + human sign-off).

## Engines / paths

| Item | Path |
|------|------|
| Code | `HBL_DRAFT_REPORT_FORMAT_6` |
| Face | `generateOfficialMeasuredPdf` + `stampHblDraftFormat6BoundChrome` |
| Reverse | `appendHblDraftFormat6ReversePdf` (pin page 2 Forwarder conditions) |
| Pin PDF | `src/features/reports/qa/fresa-references/pdfs/hbl-draft-report-format-6.pdf` |
| Fixture PDF | `reports/qa/hbl-draft-format-6-correction/GENERATED.pdf` |
| Root cause | `reports/qa/hbl-draft-format-6-correction/phase1-inspect-2026-11-30/ROOT_CAUSE_REPORT.md` |

## Pixelmatch @ 150 dpi (after fix)

| Pair | Page 1 | Page 2 |
|------|--------|--------|
| ref vs GENERATED | **2.38%** | **0.00%** |
| Before (job download) vs ref | 3.17% | 25.70% (wrong reverse) |

Live-data / branding deltas vs Fresa demo are expected under MASTER_PROMPT rule 1.

## Bottom-rule ink (page 1, y≈1702)

| Source | dens @ y=1702 | Notes |
|--------|---------------|-------|
| Pin ref | 0.46 | Place/date underline only (span ≈252–803 px) |
| Job before | ~0.06 | Underline wiped by footer strip |
| Gen after (wrong full stroke) | ~0.96 | Full-width line cut through Printed By — reverted |
| Gen after (final) | **0.487** | Matches pin underline density |

## Regression tests

```
npx vitest run src/features/reports/templates/official/hblDraftFormat6
                 src/features/reports/templates/official/hblDraftFormat6Generate.test.ts
→ Test Files  2 passed (2)
→ Tests       5 passed (5)
```

## Artifacts

| File | Role |
|------|------|
| `GENERATED.pdf` | Final 2-page fixture |
| `reference-page-1.png` / `generated-page-1.png` | 150 dpi faces |
| `page-1-overlay.png` / `page-1-diff.png` | Compare |
| `before-job-page-1.png` | JOB-FE-11-26-00016 prior |
| `phase1-inspect-2026-11-30/` | Diffs, crops, geometry, root cause |

## Remaining allowed / residual deltas

- Org logo, Zoyan name/address/phone/email vs Fresa demo (allowed).
- Long email may clip in F/Agent / Prepared By cell width.
- Party/cargo live values differ from pin demo (allowed).
- Preview softness in browser PDF.js is partly rasterization; face is vector Arimo.
