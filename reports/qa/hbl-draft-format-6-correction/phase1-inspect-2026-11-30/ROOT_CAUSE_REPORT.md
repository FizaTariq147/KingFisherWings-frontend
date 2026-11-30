# HBL Draft Format-6 — Phase 1 root-cause report (before code changes)

**Date:** 2026-11-30  
**Engine confirmed:** measured vector redraw via `generateOfficialMeasuredPdf` + `stampHblDraftFormat6BoundChrome` + `appendHblDraftFormat6ReversePdf`. Not CSS / html2canvas.

## Artifacts compared (150 dpi, pdftoppm)

| Artifact | Path |
|----------|------|
| Pin reference | `src/features/reports/qa/fresa-references/pdfs/hbl-draft-report-format-6.pdf` (595×842, 2 pages) |
| Live job (before) | `%USERPROFILE%\Downloads\JOB-FE-11-26-00016.pdf` |
| Current fixture gen | `reports/qa/hbl-draft-format-6-correction/GENERATED.pdf` |
| Renders / diffs | `reports/qa/hbl-draft-format-6-correction/phase1-inspect-2026-11-30/` |

### Pixelmatch (threshold 0.1)

| Pair | Page 1 | Page 2 |
|------|--------|--------|
| ref vs job | 3.17% | 25.70% (job reverse ≠ pin Forwarder reverse) |
| ref vs gen | 2.40% | **0.00%** (gen reverse matches pin) |
| job vs gen | 1.22% | 25.70% |

## Defect → precise location → technical cause

### 1. Bottom borders missing / not clean (place/date underline)

- **Where:** page-1 raster y≈1702 (PDF y≈25). Ref ink density **0.46** with span first=252..last=803 (~PDF x 121–386 only). Job/gen before fix **~0.06** (underline wiped).
- **Evidence:** `crop-*-bottomFrame.png`; `FRAME_RASTER.json`; `PIXEL_SUMMARY.txt`.
- **Cause (corrected after raster proof):**
  1. Pin does **not** have a full-width outer bottom box. y=25 is the **Place and Date of Issue underline** (x=121–386). Continuous left/right outer verticals are also absent from measured lines (`OUTER.json`).
  2. `inferOuterFrame` returns **null** (`longVCount=0`).
  3. `paintFresaFooterStrip` white-wipes around Printed By @ y≈22 and erases that underline.
  4. **Wrong fix to avoid:** stroking a full-width outer bottom at y=25 cuts through Printed By / Printed Date (verified on after-gen crop).

### 2. Soft / double text (Place and Date, DRAFT)

- **Where:** PDF (21, 29.7) label; (461.7, 30) DRAFT.
- **Cause:** Face redraw already paints these glyphs from measured texts; `stampHblDraftFormat6BoundChrome` stamps the **same strings at the same anchors** → double vector paint → soft/blurry look in preview.

### 3. Dual KGS / CBM (job PDF; risk on gen)

- **Where:** cargo band Gross Weight / Measurement, pin standalone glyphs at **(484.1, 479.5) KGS** and **(555.2, 479.5) CBM**.
- **Cause:** Pin unit glyphs are not in `hblDemoLeftover`, so they redraw; stamp then appends `withUnit(...,'KGS'|'CBM')`. Wipes exist but were easy to miss when frame clamp / coords drift. Job PDF still shows leftover unit glyphs under values.

### 4. Cargo row baseline / packing vs weight

- **Where:** “2 PACKAGES” vs “100 KGS” / “0.98 CBM” (cursorY 479.5).
- **Cause:** Stamp Y is shared; visual offset is mostly leftover pin unit glyphs + description/marks stamped on lower band (436–442) without container identity, plus tight header→value padding matching the pin (values sit high under header rule at 488.5).

### 5. Section border weight inconsistency

- **Where:** freight/totals band (~y 179–204), signature divider (~x 300.5), outer edges.
- **Cause:** Internal lines redraw at measured 0.5 pt; missing outer verticals make T-junctions look open; footer wipe nicks bottom segments; no final Format-6 frame restroke.

### 6. Page label / reverse (job vs gen)

- **Job:** “Page 1 of 1” and non-pin reverse (25.7% page-2 mismatch).
- **Gen path:** `mapHblDraftFormat6FaceData` forces `pageLabel: 'Page 1 of 2'` and appends pin Forwarder reverse — already correct on current fixture. Job download is an older/wrong reverse path, not the Format-6 append helper.

### 7. Agent email truncation / crowding

- **Where:** F/Agent / Prepared By cell (right column).
- **Cause:** Live email longer than pin slot width; `drawSafeText` / preparedBy clip to ~48–200 pt. Allowed live-data difference, but wipe height / issuer stack under logo can crowd the cell rule.

### 8. “By ZZoyan” (job only)

- **Where:** signature band ~y 77.
- **Cause:** Likely incomplete wipe of pin “By” + issuer restack on older job PDF. Gen fixture shows clean “By Zoyan Logistics”. Guard: widen signature wipe; do not double-stamp carrier over branding `signatureBy`.

## Engine path confirmation

- Face: `generateOfficialMeasuredPdf` → `drawFacePage` (lines/rects/Arimo text) → branding slots → `stampHblDraftFormat6BoundChrome`.
- Reverse: `appendHblDraftFormat6ReversePdf` copies pin page 2 (Forwarder conditions raster).
- Fonts: embedded Arimo (metric-compatible); soft look is double-stamp / wipe, not a CSS raster path.

## Out of scope (not changing)

- FG_HBL_* four-format modules, HAWB five, Invoice, Arrival Notice.
- Legal copy, field mappings, business data, PDF engine swap.
- Marking MASTER_PROMPT `accepted` without harness + human sign-off.
