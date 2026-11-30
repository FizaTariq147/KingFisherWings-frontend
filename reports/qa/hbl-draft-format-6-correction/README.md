# HBL Draft Format-6 correction visual QA

| File | Meaning |
|------|---------|
| reference-page-N.png | Fresa pin @ 150 dpi |
| generated-page-N.png | Corrected Freightnest output |
| page-N-overlay.png / page-N-diff.png | Compare |
| before-job-page-N.png | JOB-FE-11-26-00016 prior output (if present) |
| GENERATED.pdf | Corrected two-page PDF |
| VISUAL_QA_REPORT.md | After-fix summary + metrics |
| phase1-inspect-2026-11-30/ | Pre-fix diffs, crops, ROOT_CAUSE_REPORT.md |

Page 2 is the pin Forwarder Bill of Lading reverse (image), not Carrier BL Terms.

Regenerate:

```bash
npx vitest run src/features/reports/templates/official/hblDraftFormat6/hblDraftFormat6VisualQa.test.ts
node tools/reports/hbl-draft-format-6-correction-visual-qa.mjs
```
