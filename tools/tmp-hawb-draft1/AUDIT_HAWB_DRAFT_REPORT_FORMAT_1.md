# HAWB_DRAFT_REPORT_FORMAT_1 audit vs pin

**Pin:** `reports/references/files/hawb-draft-report-format-1.pdf` (9 identical faces, A4 595×842)  
**Live bound:** `tools/tmp-hawb-draft1/live-zoyan-bound-terms.pdf` (entityBound Zoyan, `appendCustomerTerms:true`)  
**Catalogue unbound:** `tools/tmp-hawb-draft1/catalogue-unbound-terms.pdf` (`appendCustomerTerms:true`)  
**Rasters:** `pin-p1.png`, `live-bound-p1.png`  
**Status:** **not accepted** (MASTER_PROMPT). Airway T&C append left as-is (`Airway_Terms_and_Conditions.pdf`).

Product intent (user): **1 face + airway T&C = 2 pages** (not Fresa 9-copy set). Compare face geometry to **pin page 1** only.

---

## Generated outputs

| Artifact | Pages | Notes |
|---|---|---|
| Live Zoyan bound + terms | **10** | 9 measured faces + 1 airway T&C |
| Catalogue unbound + terms | **10** | same |
| Desired | **2** | 1 face + T&C |

Last page of both PDFs is airway **NOTICE CONCERNING CARRIER'S LIMITATION OF LIABILITY** (existing append path OK).

---

## Defects vs pin page 1 (concrete fixes)

### 1. Page count — emits Fresa 9-copy set

| | |
|---|---|
| **Symptom** | Live = 10 pages (9 faces + T&C). Wanted = 2. |
| **Cause** | Measured face `pageCount:9`; `generateHawbOfficialPdf` calls `generateOfficialMeasuredPdf` **without** `maxPages:1`. MAWB already caps entity-bound at 1. |
| **Fix** | `src/features/reports/templates/hawb/official/generateHawbOfficialPdf.ts` **~112**: pass `{ maxPages: 1 }` into `generateOfficialMeasuredPdf` for Draft-1 (always, or at least for product generate / entityBound — user asked always one face). |
| **Also** | `layouts/hawbDraft1.layout.ts` **19–39**: `referencePageCount` / `copyBanners` still document the pin’s 9 copies — update product docs/tests that assert `copyBanners.length === 9` for **generate** page count (`phase2HawbOfficial.test.ts` ~194–196, `phase2_3Acceptance.test.ts` ~118, `phase2_4Acceptance.test.ts` ~65). Pin file stays 9 pages for reference compare. |

### 2. Border / grid gaps from wipes (Draft-1 never restrokes)

| | |
|---|---|
| **Symptom** | Live face shows discontinuous cargo/charges rules and white nicks vs pin’s continuous IATA grid (`live-bound-p1.png` vs `pin-p1.png`). |
| **Cause** | Field/party/chrome `wipeTextSlot` → white rects erase section rules. `strokeHawbDraftSectionGrid` runs only inside `stampHawbDraftDenseChrome` (Draft / Draft-2) at `generateOfficialMeasuredPdf.ts` **8651** / **8675**. `stampHawbDraft1Chrome` (**8196–8298**) never restrokes. |
| **Fix** | End of `stampHawbDraft1Chrome` (~8297): call `strokeHawbDraftSectionGrid(page, face);` (same helper as Draft). Optionally re-label critical captions after restroke if wipes still eat them (Draft path **8653–8665**). |

### 3. Text truncation / overlap

| Defect | Evidence | Fix |
|---|---|---|
| Rate/Charge **`AS ARRAN`** (cut) | Live `281.5,383.7` = `AS ARRAN`; pin = full `AS ARRANGED` (w≈65.5) | `hawbFieldSlotMaxWidth` **`total: 48`** → **≥66** at `generateOfficialMeasuredPdf.ts` **8741** (clip via `drawSafeText` boxWidth). |
| Top HAWB badge truncated | Live badge `HAWB NO. JBJOBAE112600` (drops `024`); job block/footer keep full id | `stampHawbDraft1Chrome` **8217–8228**: `maxW=170` + while-slice. Widen badge (pin text ~157pt @415.9), shrink size, or allow ellipsis only after full serial; align draw x with pin **415.9** (pad currently paints glyphs @422). |
| Shipper line mid-cut | Live line2 ends `…faisalabad,` / line3 `Pakistan` | `wrapPartyLines` in `mapHawbToOfficialFaceData.ts` **9–36** (`maxChars=60`) + `stampHawbMultiLine` width wipe **8789–8803**. Prefer wrap at word boundary into 3 slots; avoid orphan country if address can fit 2+1. |
| Nature only 1 line | Live `General merchandise` only; pin-style STC/CTN second line missing | Face has **one** `nature` slot (`399.5`). `hawbNatureLines` returns 2 but second line unused. Add second nature slot or Draft-1 chrome stamp under first (pin STC @399.5). |
| Under-pieces CTN missing | Pin `CTN - 1-20` @26,364.5; live empty | Second `handling` slot exists but both slots get same `handling` value. Draft-1 chrome should stamp `CTN - …` under pieces (dense chrome does analogous marks; Draft-1 does not). |
| `carrier` slot paints airline under Consignee | Live `EMIRATES` @23,658.9 in consignee band | Mis-keyed fieldSlot `carrier` @658.9 (pin glyph is UAE “EMIRATES” country line). Skip `carrier` fieldSlot for Draft-1 in stamp loop (~8070+) **or** remapon promote. |
| Unbound notify = fixture AL NABHA | Unbound page1 `AL NABHA SHARJAH…` while consignee = Sample | `mergeHawbCatalogPreviewFixture` **97**: empty `notifyLines` fills fixture even when caller supplied `consigneeLines`. Prefer notify←consignee when notify omitted (`mapToHawbOfficialModel` already does this **after** merge — too late). Fix merge or Draft-1 map order. |

### 4. Letterhead / logo / company / footer

| | |
|---|---|
| **Company name** | Live stamps `Zoyan Logistics` @282,744.8 via `stampHawbDraft1Chrome` **8254–8267** — correct slot vs pin FRESA name. |
| **Logo** | Pin page1 has Fresa mark left of company; measured face has **no `logo` slot**; generate path skips inventing HAWB top-left logo (**10592–10594**). Live = text-only letterhead. **Fix:** measure pin logo box → branding/logo slot (or Draft-1 chrome `drawOrgLogoInSlot` near 282,744) so org `logoUrl` paints; empty profile → empty box (MASTER_PROMPT). |
| **Agent / PHONE** | Live AGENT + PHONE under job block OK when companyPhone set (`mapHawbToOfficialFaceData` **73–77** prefixes `PHONE:`). |
| **JOB NO.** | Absent on live sample when `jobNumber` not passed — mapper **83–87** is fine; ensure job hydrate sends `jobNumber`. |
| **Footer HAWB** | Chrome stamps footer HAWB @392,29.9 (**8294–8297**) — matches pin. No invoice Printed-By strip (correct for HAWB). |
| **Footer barcode** | Pin top-right barcode graphic not restamped (reference-only unless product adds barcode slot). |

### 5. `stampHawbDraft1Chrome` issues (summary)

File: `generateOfficialMeasuredPdf.ts` **8196–8298**

1. No `strokeHawbDraftSectionGrid` after wipes → grid gaps (defect 2).  
2. Badge truncate/maxW (**8217–8228**) → long job-style HAWB IDs cut (defect 3).  
3. Company wipe width `company.length * size * 0.55` can under-wipe pin FRESA name if org shorter — usually OK; if residual FRESA ink, widen wipe to pin company advance (~154pt).  
4. Second PP @316.8 (**8277–8280**) OK vs pin; does not stamp byCarrier / flightDate / toCode / under-pieces CTN (those stay on fieldSlots / missing chrome).  
5. `AS ARRANGED` only at weight charge + total prepaid (**8287–8291**); rate column relies on `total` fieldSlot → truncated by maxWidth 48.

### 6. Mapping contract (audit fixture note — not a pin geometry defect)

`mapToHawbOfficialModel.ts` uses **`pol` / `pod` / `vesselFlight` / `jobNumber`**, not `departure` / `flightDate` keys. Bound audit payload that only set `departure`/`flightDate` correctly produced `AEAUH` / `AUABP` / missing `EK9876`. Job hydrate must send the contract fields (or mapper should also accept aliases).

---

## What is already OK

- MediaBox 595×842 matches pin page 1.  
- HOUSE AIR WAYBILL title, legal microcopy, Restricted Articles cert, Notify + Dimensions labels present.  
- Org company replaces FRESA DEMO on bound face (no FRESA identity strings in live text dump).  
- Airway T&C append via `appendOfficialCustomerTermsPdf` (`kind: 'airway'`) — **leave as-is**.  
- Not marked `accepted`.

---

## Suggested fix order

1. `maxPages: 1` in `generateHawbOfficialPdf` (page count → 2 with T&C).  
2. `strokeHawbDraftSectionGrid` at end of `stampHawbDraft1Chrome`.  
3. `hawbFieldSlotMaxWidth.total` ≥ 66; badge maxW / font for long HAWB.  
4. Skip mis-keyed `carrier` @658.9; under-pieces CTN + nature line 2 chrome.  
5. Logo slot / Draft-1 logo paint; unbound notify merge.  
6. Re-gen Zoyan bound + unbound; visual compare pin-p1 vs live-p1; still **not accepted** until harness + sign-off.
