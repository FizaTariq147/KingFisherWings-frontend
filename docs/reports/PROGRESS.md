# Report format progress

Phase 0 is the inventory. No report code is accepted.

## HAWB drafts, 2026-12-24

HAWB Draft Report Format, Format-1 and Format-2 are rebuilt from their official PDFs. The chargeable weight now comes from the job (`chargeable_weight`); before, the volume was printed there. It stays blank when the job has none. The charge boxes print 0.00 (Draft, Format-2) or AS ARRANGED (Format-1) as on the official pages, because the job has no air waybill rate. Not checked with a signed-in company. Not committed or deployed.

## All HBL drafts, 2026-12-24

Every HBL draft (114 codes) now prints through a page measured from its official PDF. Format 122 has its annexure. FG_HBL_FORMAT_1 follows the KingFisher reference, because the Fresa file listed for it is an air waybill. The barcode on FG_HBL_HKG, Format 6 and Jasper is drawn from the live number only. Seal numbers and marks print on every draft that has a place for them. Six official pages have no box for one value, so it is not printed: volume on 20, FG 20 and 143, port of loading on 10 and 23, vessel on 138. Not checked with a signed-in company. Not committed or deployed.

## HBL drafts 147 and up, 2026-12-24

HBL Draft Report Formats 147, 148, 149, 151, 171 and 172 are rebuilt from their official PDFs. 147 and 151 also print the official second page, the container list with totals. 171 and 172 carry the organization's letterhead where the samples show another company's; the MTO registration number of the 171 sample is left out. The record holds one weight per shipment, so with several containers it prints in the total row only. Not checked with a signed-in company. Not committed or deployed.

## My Reports extras removed, 2026-12-24

87 entries that Fresa does not publish are off the dashboard and catalogue: Daily Status 3-22, Job Status List 1-20, Pending Shipments List 1-25, Booking Confirmation 3-10 plus two repeated codes, Pre Alert 1-12. My Reports lists 62 entries (was 149), the dashboard 535 (was 622). The codes still generate from saved links.

## Fresa catalogue mapping, 2026-12-24

Every entry on the Fresa sample page now has a dashboard entry: 401 lines in the eight Accounts subsections and 206 in the main table, which open 450 different documents. 358 kept as they were, 72 rebuilt from the official PDF, 17 had sample or tax values fixed, 3 built new, 0 missing. Details: `docs/reports/FRESA_CATALOGUE_RECONCILIATION.md`. Not checked with a signed-in company. Not committed or deployed.

## My Reports (149), 2026-12-23

All 149 existing entries now print live records through the shared Accounts renderer. No entry was added, renamed or removed. 34 PASS, 30 REVIEW (confirm with real data), 85 NO REFERENCE. Details: `docs/reports/MY_REPORTS_149_AUDIT.md`. Not committed or deployed.

## Repo map

This workspace is the React frontend. There is no NestJS app and no PostgreSQL schema here.

| Piece | Path |
|---|---|
| Catalogue registry (852 codes) | `src/features/reports/data/fresaReportRegistry.generated.ts` |
| Registry load and schema | `src/features/reports/registry/reportRegistryV2.ts`, `src/features/reports/registry/reportRegistry.schema.ts`, `src/features/reports/registry/enrichReportMeta.ts` |
| Sample URL catalogues | `src/features/reports/data/fresaExtractedSampleEntries.generated.ts`, `src/features/reports/data/fresaOfficialSampleCatalogue.ts`, `src/features/reports/constants/hblOfficialCatalog.generated.ts` |
| Catalogue page | `src/features/reports/pages/ReportCatalogPage.tsx` |
| Catalogue lists | `src/features/reports/components/ReportCatalog/FresaSamplePageTable.tsx`, `src/features/reports/components/ReportCatalog/ReportCatalogBrowseList.tsx` |
| Generate panel | `src/features/reports/components/ReportCatalog/ReportGeneratePanel.tsx` |
| Existing format badge | `src/features/reports/utils/catalogFormatStatus.ts`, `src/features/reports/components/ReportCatalog/FormatStatusBadge.tsx` |
| Conformance badge | `src/features/reports/utils/reportConformanceStatus.ts` |
| Catalogue generate | `src/features/reports/utils/generateCatalogLayoutPdf.ts` |
| Record hydration | `src/features/reports/utils/resolveCatalogContextPdfData.ts` |
| Organization profile | `src/features/reports/utils/resolveReportOrgChrome.ts`, `src/features/organization/services/organization.service.ts` |
| Classic invoice PDF (left unchanged) | `src/features/invoices/utils/generateInvoicePdf.ts` |
| Classic quotation PDF (left unchanged) | `src/features/quotations/utils/generateQuotationPdf.ts` |
| Six current templates | `src/features/reports/templates/referenceAccurate/`, `src/features/reports/templates/hawb/official/`, `src/features/reports/engines/pdf/playwrightHtml/` |
| Reports buttons | `src/features/jobs/pages/JobDetailPage.tsx` (Reports), `src/features/shipments/pages/ShipmentDetailPage.tsx` (`openShipmentReportsCatalog`), `src/features/quotations/pages/QuotationDetailPage.tsx` (`buildCatalogHref`), `src/features/invoices/pages/InvoiceDetailPage.tsx` (Generate PDF, Formats, Reports catalog) |
| Older local pins | `src/features/reports/qa/fresa-references/pdfs`, `src/features/reports/qa/fresa-references/xlsx` |
| Phase 0 tool | `tools/reports/build-manifest.mjs` (`npm run report:manifest`) |
| Code map | `tools/reports/build-code-map.mjs` (`npm run report:code-map`) |
| Status | `tools/reports/build-status.mjs` (`npm run report:status`), `reports/signoff.csv`, `reports/status.json` |
| Layout counts | `tools/reports/fingerprint-counts.mjs` (`npm run report:layout-counts`) |
| Phase 0 outputs | `reports/references/manifest.csv`, `reports/references/layouts.csv`, `reports/references/unmatched.csv`, `reports/references/code-map.csv`, `reports/references/files/`, `reports/references/text/`, `reports/references/png/` |

## Decisions

- **Invoice Format-5 charge row (2026-12-23):** Bound Format-5 now opens the live charge row to the pin two-line height of 23.2 pt and keeps the description and values at 7.9 pt. `Ocean Freight international` / `carriage and handling` stay inside the Charges cell, and Qty, Amount/Qty, Ex.Rate, FCY Amount and Total Amount use the pin right inset, with Currency centered. The second line clears the row rule, the empty tax box and the footer. Cargo still shows `2.000`, `200.000` and `0.660`, and Volume Weight stays blank. Compared with `invoice-report-format-5-tax-invoice-india.pdf`. Charge-table header labels are still regular weight; the pin headers are bold. The live face still differs from the pin in letterhead, party wrap and the empty tax box. **Not `accepted`**. Shared rendering, other invoice formats and classic invoice Generate PDF were not changed.
- **Invoice Format-5 charge wrap and 116-row mapping audit (2026-12-23):** Format-5 long charge descriptions wrap onto a second line inside the existing charge row. A Format-5 cargo restamp regression found during that revalidation was repaired: cargo values stay on the pin value x, and the value wipe no longer covers the cargo headers. Formats 1 and 3 were regenerated after that Format-5-only change and still show the live job values. All 116 dashboard invoice rows were generated with live job `JOB/FE/11/26/00029` and pin-compared by charge band or page crop. Serials 28, 33, 46, and 56 draw a different measured face from their own pin. Vietnam Invoice has no official pin. Aliases were not rewritten. **Not `accepted`**. Classic invoice Generate PDF was not changed. Browser modal was not reopened.
- **Shared invoice render fix (2026-12-23):** Measured invoice text no longer clips overflowing glyphs; wrap keeps the full live string. Charge and cargo values use pin vertical rules as cell edges. Invoice Generate collapses the repeated bank/footer restamp and restores table rules in one final pass. Format-1 wrapping uses Helvetica widths. Validated generated PDFs for Format-1, Format-3, and Format-5 against the pinned references with live job `JOB/FE/11/26/00029`. Format-3 leaves Volume Weight blank; live CBM is not stamped there. **Not `accepted`**. The other invoice rows were not individually pin-compared. Vietnam Invoice and classic invoice Generate PDF were not changed.
- **Invoice Formats dashboard faces (2026-12-22):** `/reports/dashboard` on localhost:5174 still lists **INVOICE FORMATS(116)**, first Format-1, last Proforma All Charges, with Vietnam Invoice and Outstanding Letter present. Bound Generate stamps live org/job values; missing dates, bank, tax split, notify, carrier, and final destination stay blank. Confirmed face repairs this pass: Purchase Invoice Format-1 live total `12,000.00` with pin demo `13,335.00` covered; Proforma All Charges pin cargo/charge leftovers covered and live Ocean Freight / AED / `12,000.00` stamped; leftover TAX Invoice India narration and charge row; Format-3 terms, branch address, and footer bar; Format-6 office address and computer-generated line; Format-9 amount column; Format-10 consignee and `$50` telex line; Format-11 office address and footer; Format-13 single Job No.; Format-15 terms box; Format-20 narration, volume `0.66`, and footer. Full 116-row Node generate wrote `section-now` with `_failures.txt` = `none`. **Not `accepted`**. Formats 22–97 and most leftover/proforma/purchase rows were generated but not pin-compared this pass. Vietnam Invoice has no official sample and is not a pin match. Classic invoice Generate PDF was not changed. Browser modal was not reopened; Playwright dashboard count and PDF crops were the substitute.
- **Accounts Formats (91) audited (2026-12-23):** 29 have a Fresa reference and print through the Accounts renderer (28 PDF, plus the Bank Cash Book Summary from its workbook). 62 numbered variants have NO REFERENCE and were removed from the dashboard and catalogue, as were Credit Note formats 2-10 (`retiredAccountsFormatCatalog.ts`; codes stay registered). Dashboard rows 690 -> 619. Corrected: branch and date filters, mixed currencies, opening balances, supplier ledgers, twelve-month profit and loss, repeated headings. Not tried against the live backend. See `ACCOUNTS_FORMATS_91_AUDIT.md`.
- **Additional Formats (Accounts) deduplicated (2026-12-23):** 145 → 4 rows. 141 codes printing the same reference PDF as an Invoices entry are no longer listed but still generate. Debit Note prints the chosen debit note. AR Job Not Invoice has a new layout that is not connected yet. See `docs/reports/ADDITIONAL_FORMATS_AUDIT.md`.
- **Invoice Formats catalogue section (2026-12-22):** User asked the invoice section UI to match https://fresatechnologies.com/sample-report-formats/. Dashboard and catalogue **Invoice Formats** now list the official 116 rows in that page order, with the official link text and serials 1–116. Jasper leftover invoice names that the Fresa page lists inside Invoice Formats stay in that band. Format-22+ renumbers and FG twins that are not on the official list stay in Additional Formats. Proforma Format-2 is listed because it is official row 26. Generate stays on the measured official faces. **Not `accepted`**. Dashboard `/reports/dashboard` and catalogue `/reports/catalog` Accounts → Invoice Formats each showed 116 rows, first **Invoice Report Format-1 Tax Invoice India**, last **Proforma Invoice All Charges Report Format**. Clicking Format-1 opened `/reports/formats/INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA`. Screenshot `reports/qa/fresa-multi-format/invoice-formats-1-8-audit/dashboard-invoice-section.png`. The official **Standard Invoice** sample is scanned, so Generate for that row uses the measured `FG_STANDARD_INVOICE_RPM_REF_217` face.
- **Invoice Formats 1/2/3/4/5/7/8 live face cleanup (2026-12-22):** User asked these seven invoices to match their official pins, with no truncated labels/values and no overlapping table rules. Bound generate still uses live job/org values; empty bank fields stay empty and pin `HDFC` is not invented. Format-1 keeps both containers on the pin cargo baseline. Format-2 charge values sit inside the rotated columns, the total stays inside the right rule, and Terms no longer sit on Bank Details. Format-3 tax amount sits in the shifted Tax cell, Volume Weight stays on the cargo header, and the bank address wraps clear of ACCOUNT/SWIFT. Format-4 charge row no longer leaks a clipped amount past the right edge. Format-8 Terms, wire heading, and bank block are separate. QA PNGs `reports/qa/fresa-multi-format/invoice-formats-1-8-audit/live10-1.png`, `live12-2.png`, `live13-3.png`, `live10-4.png`, `live10-5.png`, `live10-7.png`, `live11-8.png`. Vitest Formats 1–10 bound, Format-1 overlap, Format-3/4/5/7/8 generate, Format-3 cargo clearance, and `referenceAccurate.layout.test.ts` passed. `format2Letterhead.test.ts` still fails: logo slot media x 34 vs expected >= 50, and unbound text no longer contains pin `HDFC` / `XXXXXXXXXXX`. Those pin bank values stay stripped. **Not `accepted`**. Browser modal not re-verified this pass (PNG substitute).
- **HBL Kingfisher Wings Draft 1.1 top line (2026-12-21):** User asked to add a line on top of Draft 1.1. Generate now draws a full-width rule across the top of the face. The outer left, right, and bottom page frame stays off. QA PNG `reports/qa/kf-house-faces/draft11-top.png`. **Not `accepted`**.
- **HBL Kingfisher Wings Draft 1.1 dashboard red highlight (2026-12-21):** User asked to highlight Draft 1.1 in red the same way as HBL Kingfisher Wings above it. Dashboard and catalogue rows for `HBL_KINGFISHER_WINGS_DRAFT_1_1` now use the same bold red house highlight. The display name stays **HBL Kingfisher Wings Draft 1.1**. Dashboard `/reports/dashboard` search **Kingfisher Wings**: Draft 1.1 is second and red; click opens `/reports/formats/HBL_KINGFISHER_WINGS_DRAFT_1_1`. QA PNGs `reports/qa/kf-house-faces/dashboard-hbl-draft.png`, `catalog-hbl-order.png`. **Not `accepted`**.
- **HBL Kingfisher Wings Draft 1.1 Bill of Lading Number right corner (2026-12-21):** User asked to move Bill of Lading Number to the right corner on Draft 1.1. Generate now draws that boxed field in the top-right, with DRAFT to its left and the logo/company block below. The number still binds live `hblNo`. QA PNG `reports/qa/kf-house-faces/draft11-top.png`. **Not `accepted`**.
- **HBL Kingfisher Wings Draft 1.1 Bill of Lading Number box (2026-12-21):** User asked to use a box for Bill of Lading Number on Draft 1.1. Generate now draws a full four-sided box around that field. The outer page frame stays off. QA PNG `reports/qa/kf-house-faces/draft11-top.png`. **Not `accepted`**.
- **HBL Kingfisher Wings Draft 1.1 page frame + HBL bottom gap (2026-12-21):** User asked to remove the border box around the Draft 1.1 page, and to leave a little space below HBL Kingfisher Wings matching the top. Draft 1.1 now draws internal grid lines only; the outer page frame is gone. House HBL last box sits 7 pt above the footer bar, matching the 7 pt gap under the top bar. QA PNGs `reports/qa/kf-house-faces/hbl-1.png`, `hbl-bottom.png`, `draft11-1.png`. **Not `accepted`**.
- **HBL Kingfisher Wings length + Draft 1.1 (2026-12-21):** User asked HBL Kingfisher Wings to fill the page to the same length as AWB Kingfisher Wings, and to add `KingFisher Wings Logistics (SMC-PRIVATE) LIMITED Draft 1.1.pdf` directly below HBL Kingfisher Wings, job-bound. House HBL cargo now grows so the last box sits on the footer bar with no empty band below. Dashboard and catalogue order: 1. HBL Kingfisher Wings, 2. HBL Kingfisher Wings Draft 1.1, 3. HBL Shipping Instructions. New dedicated `HBL_KINGFISHER_WINGS_DRAFT_1_1` (display **HBL Kingfisher Wings Draft 1.1**) recreates the Draft 1.1 face: DRAFT mark, parties, routing, demurrage, cargo, freight, dates. Generate stamps live job/org fields; missing freight, load type and originals stay blank. Dashboard `/reports/dashboard` search **Kingfisher Wings**: HBL Kingfisher Wings first (red), Draft 1.1 directly under it. Vitest Draft 1.1 + HBL catalogue order. QA PNGs `reports/qa/kf-house-faces/hbl-1.png`, `draft11-1.png`, `dashboard-hbl-draft.png`. **Not `accepted`**.
- **AWB Kingfisher Wings account fields (2026-12-21):** User asked for boxed **Shipper's Account Number** and **Consignee's Account Number** fields on the house AWB. Generate draws those boxes under the headers. Live values come from job `shipper_account_number` / `consignee_account_number` (and nested party `account_number` / `account_no`). Party `code` is not used. Missing values stay blank. The vertical divider between the party block and the account column was removed. Vitest generateHawbKingfisherWingsPdf + jobFields. QA PNG `reports/qa/kf-house-faces/awb-top.png`. **Not `accepted`**. Browser modal not re-verified this pass (PNG substitute).
- **AWB Kingfisher Wings charges footer (2026-12-21):** User asked the Prepaid / Weight Charge / Collect block to match `KF_Document (1).pdf`. Generate now draws the IATA tab layout: Prepaid | Weight Charge | Collect header tabs; Weight Charge (Prepaid)/(Collect); Valuation / Tax / Agent / Carrier tabs with prepaid-collect labels; grey bar; Total Prepaid | Total Collect; Currency Conversion Rates | CC Charges in Dest. Currency; For Carriers Use only at Destination | Charges at Destination; Total Collect Charges box. **Not `accepted`**.
- **HBL / AWB Kingfisher Wings house faces (2026-12-21):** User asked to add `KF_Document (1).pdf` as a house AWB, keep both house formats job-bound and dynamic, drop the HBL terms page, and use the reference navy/orange on both faces. Dedicated `HAWB_KINGFISHER_WINGS` (display name **AWB Kingfisher Wings**) recreates the IATA-style house Air Waybill. `HBL_KINGFISHER_WINGS` is now a 1-page face only. Shared chrome: navy `#0D357A`, orange `#FD7B01`. Catalogue pins: first in SEA FREIGHT → HBL and AIR FREIGHT → HAWB; dashboard rows stay red-highlighted. Generate uses live job/org fields; missing values stay blank. **Not `accepted`**. Dashboard `/reports/dashboard` verified: both house rows first and red. QA PNGs `reports/qa/kf-house-faces/`.
- **HBL Kingfisher Wings house BL (2026-12-21):** User asked to add `KF_Document.pdf` to the HBL dashboard section, with the HBL number as a bold red heading. Dedicated `HBL_KINGFISHER_WINGS` A4 face recreates the house Bill of Lading (parties, routing, demurrage tariff, cargo, freight, signature). Live HBL number stamps bold red under **Bill of Lading Number**. Catalogue pin: first in SEA FREIGHT → HBL. Vitest generateHblKingfisherWingsPdf. **Not `accepted`**.
- **Invoice Formats 1/2/3/4/5/7/8 visual cleanup (2026-12-21):** User asked for pin-matched, non-truncated, non-overlapping tables on Formats 1–5, 7, 8. Fixes: Format-1 `fitPartyLine` + charge `numericEndFit` (no Taxable=amount mirror); Format-2 rotate-90 party wrap steps media +X; Format-7 letterhead normalizer + party/Reference restamp + totals band + bank left; Format-8 tall header fill skip + bank ACCOUNT/SWIFT wipe+restamp + charge row below bilingual header; charge columns shrink-to-fit between neighbors; Cur./Tax% header matching; demo leftover expands (XXXX / 500138 / HBL NO.); Narration/Remarks `clearWhenEmpty`. QA PNGs `reports/qa/fresa-multi-format/invoice-formats-1-8-audit/live5-f*.png`. Vitest Format-1 overlap 3/3, Format-4/5/7/8 generate + Format-5 job-bound pass. **Remaining (honest):** Format-2 meta still crowded on rotate-90; Format-4 charge row can sit on a H rule; Format-8 second container still tight under the cargo floor; long Shipper/Consignee still shrink/clip on dense single-row pins; bank live account empty when org has none. **Not `accepted`**. Browser modal not re-verified this pass (PNG substitute). pdfjs can still extract wiped pin glyphs.
- **Invoice live charges + multi-container cargo (2026-12-19):** Bound Summary Invoice and sibling measured invoices were reprinting pin charge leftovers and a one-row container cell. Fix: live charge row stays on the pin baseline; charge/cargo headers restamp after wipe; extra containers get their own row inside the grid; Format-11 Remarks stay above cargo; Format-1 stacks both container numbers inside the cargo cell. Live-like job `JOB/FE/11/26/00029` PNG check: Format-3 Ocean Freight / AED / 12,000.00, CUD89304 + FCIU828705 inside the container table; Format-11 cargo headers and charge headers readable; Format-5 pcs/weight/volume in their columns; Format-1 both containers above the Charges header. Vitest Format-3 compact/cargo/generate 8/8 and Format-1 overlap 3/3. **Not `accepted`**. Live browser modal was not reopened this pass (Computer Use sidecar unavailable). pdfjs can still extract wiped pin glyphs.
- **Invoice catalogue family bind + dynamic charges (2026-12-19):** User asked for Invoice Formats (114). Registry catalogue invoice family is **119** codes (`INVOICE_REPORT_FORMAT_*` / purchase / proforma / leftover). Formats **1–21** have dedicated measured pins. Formats **22–85** (and leftover / most proforma 3–17) have no dedicated Fresa pin (`codes-without-reference.csv`); Generate aliases them to the closest official/FG measured twin (`invoiceFormatMeasuredAliases.ts`). Outstanding letter 5 is not an invoice document. Bound generate stamps live invoice/job, org chrome, and charge lines; Total is the charge-line sum. Charge tables grow/shrink with live lines (catalogue audit uses **9** lines, total **1,335.00**) and shift Total/Terms/Bank when the pin table is too short. Format-19 combined `Invoice ref no. : …` is restamped in place (label-only `Invoice No. :` / `INVOICE# :` rows stay). Debit Note filename crumbs are dropped. Classic invoice Generate PDF is unchanged. **Not `accepted`** — no pixel harness / sign-off; 22–85 are alias twins, not dedicated pin matches; pdfjs can still see wiped pin glyphs; Format 84 pin has Invoice No. and no Job No. slot (job is not invented).
- **Invoice Formats 11–19 bound + live charges (2026-12-18):** Formats 14/15/17 kept pin title/job (INVOICE MAAINV… / JOB NUMBER); 18 missed Invoice Number; 19 charge band missed DESCRIPTION header and DEBIT NOTE title; pin FREIGHT/SEAL/STC leftovers. Fix: title skip+restamp for INVOICE/DEBIT NOTE+doc no; Job Number / Invoice Number / Invoice ref no labels; charge header DETAILS OF CHARGES + DESCRIPTION+NO/QTY + Amount/Qty fallback; expand invoiceDemoLeftover. Vitest `invoiceFormats11to19BoundGenerate` (10). Not `accepted`.
- **Invoice Formats 1–10 meta truncate + charge grid (2026-12-18):** Format-3 Consignee/Shipper/Shipment/POR looked cut (tall value wipes / fieldSlots / single-row drop); charge H/V rules broke (3-segment pin H, wipe left of descX, short Total stubs, Vs ending ~483). Fix: dense single-row shrink-to-fit + tight wipe/baseline nudge; skip invoice fieldSlots when bound; charge wipe from outer V; restroke snapFullWidth + stretch main Vs through Total floor; gridTop includes header H @526. Vitest `invoiceFormat3CargoClearance` + Formats 1–10 bound + Format-2 letterhead. Not `accepted`.
- **Invoice Format-3 cargo clip / Total-in-cargo (2026-12-18):** Bound Summary Invoice stamped live Total/`AED` onto the Container Pcs/Weight row (pinBareTotal sorted lowest-Y and hit cargo `16.000` @419), so digits looked cut by cell rules. Fix: pinBareTotal above Container No + highest-Y under charges; cargo stamp uses pin `valueY` + grid restroke; pin Remarks demo leftover skip. Vitest `invoiceFormat3CargoClearance` + Formats 1–10 bound. Not `accepted`.
- **Invoice Formats 1–10 bound job/invoice data (2026-12-18):** All ten measured faces bind live invoice/job parties, meta, charges, and charge-line Total sum (`entityBound`). Format-2 `/Rotate 90` previously returned before labeled/charge stamps — invoice faces now continue; fieldSlots still skipped. Format-2 charges use media-X rows / +Y columns (`stampInvoiceFormat2RotatedCharges`); labeled values wipe/draw with `face.rotateDeg`; sample-nearness finds same-X +Y values (Invoice No → live number). Vitest `invoiceFormats1to10BoundGenerate` (11) + `format2Letterhead` (2). Not `accepted`.
- **Charge-line Total sum (2026-12-18):** Formats that include one or more charge lines stamp Total as the sum of those line amounts (`sumInvoiceFormatChargeAmounts` / `withTotalFromChargeLines` in catalog resolve + invoice/quotation mappers; measured invoice faces prefer charge sum in `invoiceLiveChargeTotal`). Not `accepted`.
- **HBL Sea Waybill (TP-251218) (2026-12-18):** Dedicated `HBL_SEA_WAYBILL` uses pin page-1 underlay (`HBL_Sea_Waybill_Pin_Page1.pdf`) for exact grid/colors/mid-page watermark — no invented outer page border; wipe+stamp job/org values; catalogue under Shipping Instructions. BL Terms page 2. Vitest generateHblSeaWaybillPdf. Not `accepted`.
- **HBL Sea Waybill text (2026-12-26):** KingFisher's own form, not a Fresa format; layout unchanged. The pinned page no longer holds the sample shipment, so nothing is wiped at print time. Values print in the form's typewriter face and shrink to fit; more than eight containers or a description that does not fit continues on an attached list.
- **HBL Draft Jasper (2026-12-28):** the report screen opened this one code through the older Jasper pilot; it now opens the measured face like every other HBL. On it and FG HBL HKG, long ports take two lines, the container total is in words, and Job No., pre-carriage and prepared-by print.
- **HBL official BL Terms as page 2 (2026-12-18):** Every HBL Generate path appends `BL_Terms_and_Conditions.pdf` (same asset as Downloads “BL Terms & Conditions.pdf”) after the face. `appendOfficialCustomerTermsPdf` paints terms into a page matching the face page size (A4/Letter/etc.). Dedicated catalogue early-returns + measured faces use `withOptionalCustomerTerms`; Format 6 drops pin Forwarder reverse in favor of official BL T&C; measured faces drop pin page-2 stubs except Format-122 annex. Vitest appendOfficialCustomerTermsPdf + Format 6/23. Not `accepted`.
- **HBL Jasper 23–147 truncate + Format 147 container dedupe (2026-12-18):** BoundChrome `put()` / `fitText` char-slice across formats 40–146; Format 147 dedicated cargo joined marks+containers. Fix: `hblFitWholeWords` put upgrades (waves 40–72, 86–109, 114–146) + strip per-field `.slice(0,20–60)` on routing/cargo/parties; 23/25/26 raised wrap maxLines; 27/36 BL put whole-word; `drawSafeText` whole-word box fit; Format 147 family `marksCell`/`containerCell` dedupe. Vitest 147 family + 23/25/27/88/140/10. Not `accepted`.
- **HBL Draft Jasper 1 container dedupe (2026-12-18):** Dedicated `generateFgHblFormat1Pdf` painted `containerNo` and echo `marks` in the same marks cell. Fix: `hblSplitContainerNumbers` (one line each) + `hblRealMarksOnly`. Vitest fgHblFormat1Generate. Not `accepted`.
- **HBL Jasper 1–87 container dedupe + no truncated text (2026-12-18):** Marks echo of container nos double-printed with the container stack; local `put()` used `slice(0, 72)` / per-field char slices. Fix: shared `stampHblRpmRefMarksContainerBand` + `hblRealMarksOnly` / `hblSplitContainerNumbers` / `hblFitWholeWords` for rpm_ref formats **75/77/83/84/85/87**; Format **6** measured chrome + dedicated `generateHblDraftFormat678FamilyPdf` marks column; FG **14** measured chrome + dedicated `generateFgHblFormat14Pdf` container/marks columns; labeled-routing already aligned. Layout geometry unchanged. Vitest cluster: hblRealMarksOnly, Format 6/75/87, FG14, FG10, Draft 29. Not `accepted`. Out of scope: formats **88+**.
- **HBL CMA CGM Shipping Instructions (2026-12-17):** Dedicated Generate face `HBL_CMA_CGM_SHIPPING_INSTRUCTIONS` from pinned CMA-CGM PDF. Dashboard visibility fix: register `HBL_CMA_CGM_UI_LAYOUT` first in `hblFormatUiLayouts` + pin rank in `FresaSamplePageTable` / `listAllRegisteredFormatCatalogEntries` (SEA FREIGHT → HBL band top). Vitest generateHblCmaCgmShippingInstructionsPdf. Not `accepted`.
- **HBL Jasper 20 labels + BL No. (2026-12-17):** Tall footer value wipes nicked Place of Issue / Freight Terms / SOB / Originals labels; pin BL/booking chips skipped when bound left top+bottom BL blank. Fix: value-only wipes below label baselines; stamp booking + hblNo at top chips and bottom Bill of Lading Number. Vitest fgHblFormat20Generate. Not `accepted`.
- **HBL Jasper 20 footer + container dedupe (2026-12-17):** Marks fell back to container nos and double-printed with the dynamic container stack; pin `0 (ZERO)` / empty Type of Service / Place/Date of Issue / SOB / Charges/Terms/Invoice Party. Fix: marks-only-containers guard; wipe+stamp footer from loadType / executedAt / executedOn / numberOfBls / SOB / freight / billTo|consignee / charge line; Destination Agent hub+TEL/EMAIL (no mid-char address clip). Vitest fgHblFormat20Generate. Not `accepted`.
- **HBL Jasper 10 company name wipe (2026-12-17):** Under-logo org name looked truncated because bound chrome stamped the name then wiped a tall address band (y 668 h 70) over baseline @736.3. Fix: address wipeCeiling stays below company; stamp name last with wrap; branding `company`/`addressLines` null (wipe-only) so applyBranding does not paint a name the address band erases. Vitest fgHblFormat10Generate long name. Not `accepted`.
- **HBL Jasper 16/20/23/25 batch (2026-12-17):** 16: full section grid restroke after cargo wipes + `hblBoundText` wrap. 20: stamp every container identity row (was `firstContainer` only); pass `containerRows` into face data. 23: whole-word wrap + section grid; Generate `maxPages: 1` (drop pin T&C page 2). 25: marks-from-containers no longer double-prints with the container stack. Vitest f16/f20/f23/f25. Not `accepted`.
- **HBL Draft Jasper 13 address + Jasper 14 page border (2026-12-17):** Jasper 13 (`FG_HBL_MAGICLOGISYS`): issuerCompany wipe replaced full address with Tel/Email; post-logo company restamp nicked the band. Fix: issuerCompany null, bound chrome wraps full address (6 lines), skip post-logo company restamp; section grid no longer doubles outer page frame. Jasper 14: never `strokeOuterFrame` (pin is section boxes only; PdfFlow inset already 0). Vitest Magic long-address + Format 14 no full-page border. Not `accepted`.
- **HBL Draft Jasper 10 address + borders (2026-12-17):** `FG_HBL_FORMAT_10` / Magic shared pin. Defects: addressLines width 32 (city-only), bound chrome stamped first comma token only, wide issuer wipe + no section restroke → truncated org address, mid-word cargo clip, broken grid. Fix: `normalizeFgHblMagiclogisysBrandingSlots` full-width multi-line address under logo; Magic bound chrome uses `hblBoundText` wrap for parties/address/goods + `strokeFgHblMagiclogisysSectionGrid` (late restroke too). Vitest fgHblFormat10Generate. Not `accepted`.
- **HBL batch no mid-word truncate + border restroke (2026-12-17):** Shared `hblBoundText` whole-word fit/wrap. Format 29 routing grid restroke after cargo wipes; 25/26/20/16/HKG restroke section grids at end of bound chrome; removed `slice(0,N)` / char-chop fit on HKG/Magic/16/20/23/29 routing. Vitest hblBoundText + f29 long-port no TERMINAL C / UNITED ARA stubs. Not `accepted`.
- **HBL Jasper batch bind + Jasper 14 border (2026-12-17):** Batch: Draft 29, Jasper (HKG), Jasper 10/13 (Magic), 14, 16, 20, 23, 25, 26. Fixes: Format 25/26 dedicated routing+cargo pin chrome (25 clears NIL MARKS leftovers; 26 Place of acceptance = receipt not delivery); Magic/10 stamps marks + wraps goods; HKG stops inventing NIL MARKS; 16/20/23 wrap commodity; Format 14 `PdfFlow` inset 0 (no outer page border) + no invent FCL/N/M/originals when bound; shared label stamper Place-of-acceptance → receipt. Vitest f25/f26 routing, f14 no-border, f29 routing. Not `accepted`.
- **HBL job routing/cargo bind all faces (2026-12-17):** Bound HBL Draft 29 (and sparse siblings) wiped pin POR/POL/POD/marks/goods then left cells empty — Format 29 chrome only restamped BL/Job. Fix: (1) measured `values` map now keeps job `commodity` / `vesselFlight` / `measurement` / `bookingNo` / routing aliases (was HAWB-biased); (2) Format 29 pin-anchor stamps receipt/POL/POD/delivery/vessel/marks/pkgs/goods/weights/freight/SOB/booking; (3) shared `stampHblLabeledRoutingCargo` for sparse HBL/FG_HBL faces without dedicated chrome; (4) `marksFromJob` falls back to container nos; (5) leftover wipe for orphan ACCOUNT/INDIA/EMIRATES. Vitest hblFormat29RoutingCargo + jobFields marks fallback. Not `accepted`.
- **Hide FG HBL FORMAT10 RPM REF 472 (2026-12-17):** Removed `FG_HBL_FORMAT10_RPM_REF_472` from dashboard/catalogue (`shouldExposeHblMeasuredFaceInCatalogue`). Specs stay on disk; duplicate of Jasper `FG_HBL_FORMAT_10`. Vitest hblMeasuredDuplicateCatalog. Not `accepted`.
- **All HBL formats job-bound hydrate (2026-12-17):** Expand `jobRecordToFormatPdfData` for HBL faces — cargo packages/descriptions (not container count as pkgs), notify party, booking/MBL/HBL, container type/seal/rows, net weight, pre-carriage, SOB date, load type, originals; enrich show_all + booking_form notify. `isHblCatalogFormatCode` + `LEFTOVER_HBL_*` force client PDF so Job Generate always uses FE hydrate (never sea.hbl pack). Vitest jobFields + prefersDedicatedClientPdfOverPack. Not `accepted`.
- **Hide Job House Format-1 + HAWB Draft/Original dynamic (2026-12-17):** Removed `JOB_HOUSE_RECORD_LIST_REPORT_FORMAT_1` from catalogue (`shouldExposeJobHouseRecordListFaceInCatalogue`); Generate aliases to Job Houses list face. HAWB Draft / Draft-1 / Draft-2 / Original Pre Printed 1–2: raise party/nature capacity, no mid-line ellipsis on sparse; overflow → continuation page(s) **before** unchanged Airway T&C (`appendOfficialCustomerTermsPdf`). `prefersDedicatedClientPdfOverPack` for official HAWB codes. Vitest jobHouseRecordListDuplicateCatalog + hawbDynamicOverflowTerms. Not `accepted`.
- **DO Report Format-16 House dynamic (2026-12-17):** `DELIVERY_ORDER_REPORT_FORMAT_16` fell through measured/html2canvas (FG Format-16 path excludes it). Fix: dedicated `generateDeliveryOrderFormat16HousePdf` — House B/L title/badge, House/Master B/L meta first, growing wrap cargo/parties. Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest generateDeliveryOrderFormat16HousePdf. Not `accepted`.
- **DO Report Format 3/8/9/10/13/14 dynamic (2026-12-17):** Formats shared html2canvas/measured path and risked truncate. Fix: dedicated `generateDeliveryOrderReportFormatSeaBatchPdf` — unique title/badge/band/party mode per code; growing cargo/party/meta wrap; Format-8 FG SEA layout tag. Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest generateDeliveryOrderReportFormatSeaBatchPdf. Not `accepted`.
- **Hide ASN Location Wise 1 / REF (2026-12-17):** Measured duplicates `ADVANCE_SHIPPING_NOTE_LOCATION_WISE_1` and `ADVANCE_SHIPPING_NOTE_LOCATION_WISE_REF` removed from WMS – ASN catalogue via `shouldExposeWmsAsnFaceInCatalogue`. Generate aliases map to dedicated `LOCATION_WISE_2` face (growing cells). Canonical kept: `LOCATION_WISE` + `LOCATION_WISE_2`. Vitest wmsAsnDuplicateCatalog. Not `accepted`.
- **WMS – ASN family unique dynamic (2026-12-17):** WMS browse strip (~61 layouts: ASN + Stock + GRN + GDO) shared html2canvas/measured paths and collapsed faces. Fix: dedicated `generateWmsFamilyPdf` — per-code title/badge/section order/header colour from UI layout; growing product/SKU tables; parties/summary/container/aging/stamp variants. Wired early return + `prefersDedicatedClientPdfOverPack` for all WMS UI codes. Vitest generateWmsFamilyPdf (unique badges + bound wrap). Not `accepted`.
- **FCL / Air / Air+Airline / Quotation flow layout dynamic (2026-12-17):** Reference-accurate and pdfmake flow paths squeezed charges into one page and truncated long parties/terms. Fix: dedicated `generateNamedCommercialQuotationFormatsPdf` — FCL (cyan band, container + charge tables, 4 terms), Air (consignment + charges + airline exchange term), Air With Airline (parties + airline/carrier meta, orange charge header), Quotation flow (Offer to, simple 4-col charges, bank, dual sig). Wired early return + `prefersDedicatedClientPdfOverPack`; catalogue/Generate skip flow pdfmake for `QUOTATION_FLOW_1`. Vitest generateNamedCommercialQuotationFormatsPdf. Not `accepted`.
- **Quotation Report Format-1…15 distinct dynamic faces (2026-12-17):** Shared `quotation.offer` collapsed every format. Fix: dedicated `generateQuotationReportFormat1to15FamilyPdf` — per-format title/badge, charge columns (sea6 / air Chg Wt / buy-sell / compact3 / particulars3), section order (letter, parties, meta cols, container, aging, bank, dual/triple sig), growing cells. Formats 11–15 included (planning, particulars, revision, air+VAT, executive approval). Formats 1–10 no longer identical. Wired early return + `prefersDedicatedClientPdfOverPack`. `forceCatalogFormatEntityBound` includes `quotation_id`. Vitest generateQuotationReportFormat1to15FamilyPdf. Not `accepted`.
- **Quotation Report Format-1…10 dynamic (2026-12-17):** Initial dedicated path (later expanded to 1–15 with distinct faces). `quotationRecordToFormatPdfData` no longer stuffs route into bill-to address. Not `accepted`.
- **SEA FREIGHT (`sea_docs`) job-data client path (2026-12-17):** Shared `sea.*` packs ignored FE job hydrate and clipped/truncated labels when pack-ready. Fix: `isSeaFreightCatalogCode` (registry `family === 'sea_docs'` + sea-facing aliases) early-true in `prefersDedicatedClientPdfOverPack` so Job Generate always uses client PDF with `resolveCatalogContextPdfData` — existing measured / dedicated / classic faces, **no layout/UI redesign**. Vitest prefersDedicatedClientPdfOverPack. Not `accepted`.
- **HBL Draft Format 1–89 job-data client path (2026-12-16):** Classic-only codes (e.g. 21–39) preferred the shared `sea.hbl_*` pack when pack-ready, so FE `resolveCatalogContextPdfData` job hydrate was skipped. Fix: `isHblDraftReportFormat1to89Code` + early true in `prefersDedicatedClientPdfOverPack` so Generate always uses client PDF (existing dedicated / measured / classic faces — **no UI redesign**). Jasper 100+ codes unchanged. Vitest prefersDedicatedClientPdfOverPack. Not `accepted`.
- **HBL Draft 19 / 20 / Jasper + Original 33 / Original Jasper 87 dynamic (2026-12-16):** Measured / pilot paths truncated parties/cargo. Fix: dedicated `generateHblDraftFormat1920JasperOriginalFamilyPdf` on `catalogDynamicFaceKit` — 19 CTBL (BOOKING + BL chips, Notify letterhead, Agent at Destination, UAE jurisdiction), 20 (RECEVEID typo preserved, Destination Agent, destination-charges note, 6-col cargo, carriage-by-sea disclaimer), Jasper draft (F/Agent, Prepared By, AS AGENT FOR THE CARRIER; early return beats Jasper pilot), Original 33 (SAID TO WEIGHT & MEASUREMENT / Seal / NET WEIGHT), FG Original 87 (CNTR NO + A/C/M/L seals). Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest generateHblDraftFormat1920JasperOriginalFamilyPdf. Not `accepted`.
- **HBL Draft Report Format 14 logo + Format 16 / 17 / 18 dynamic (2026-12-16):** Format 14 logo was drawn in the title strip (and Consignee-right was mislabeled Issuer). Fix: logo + org letterhead + `Registration No. :` in Consignee-right band per pin. Formats 16/17/18 were measured-only: dedicated `generateHblDraftFormat1618FamilyPdf` — 16 MTD (Consignee (or Order), Notify Address, Place of Acceptance, seals, Reg. No. letterhead), 17 ocean BL (RECEIVED legal, Final Destination, Delivery Agent / As Agents, TERMS reverse), 18 CTBL (BOOKING NO., Trade License chips, Agent at Destination, Excess Value, RECEIVED by CARRIER, UAE JURISDICTION, Authorise Signatory). Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest generateHblDraftFormat1618FamilyPdf (+ Format 14 logo assertions). Not `accepted`.
- **HBL Draft Report Format 13 / 14 / 15 dynamic (2026-12-16):** Measured stamp path truncated parties/cargo on three distinct MTD pins (not FG_HBL_FORMAT_14 / Jasper 14). Fix: dedicated `generateHblDraftFormat1315FamilyPdf` on `catalogDynamicFaceKit` — 13 MTD (B/L No., Date & Place of acceptance, Delivery Agent, growing 5-col cargo), 14 MTD (MTD Number / Shipment Reference, Taken-in-charge, Actual/Custom/Manifest/Line seals), 15 MTD (MTD NO., Place of Acceptance, 6-col cargo, face “By accepting…”, DEFINITIONS reverse page). Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest generateHblDraftFormat1315FamilyPdf. Not `accepted`.
- **HBL Draft Report Format 9 / 10 / 11 / 12 dynamic (2026-12-16):** Measured stamp path truncated parties/cargo on four distinct pins. Fix: dedicated `generateHblDraftFormat912FamilyPdf` on `catalogDynamicFaceKit` — 9 US combined BL (DESTINATION AGENT, LOADING FIER, FORM-OCEHBL08), 10 MULTI- MODAL MTD (Shipper/Consignor, Conatiner strip, Authorized Signatory), 11 combined MT BL (CONSIGNEE OR ORDER, APPLICATION FOR DELIVERY), 12 ocean BL (polestar legal, 4 seal lines, AS CARRIER). Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest generateHblDraftFormat912FamilyPdf. Not `accepted`.
- **HBL Draft Report Format 6 / 7 / 8 dynamic (2026-12-16):** Measured path truncated parties/cargo (Format 6 had measured chrome; 7/8 generic measured only). Fix: dedicated `generateHblDraftFormat678FamilyPdf` on `catalogDynamicFaceKit` — 6 Jasper BILL OF LADING (Shipper/Consignee/Notify Party, F/Agent, growing cargo, RECEIVED legal, AS AGENT; appends Forwarder reverse when pin available), 7 OCEAN BILL OF LADING (FOR DELIVERY PLEASE APPLY TO, Notify Address, Container Details + charges band), 8 MULTI-MODAL TRANSPORT DOCUMENT (Consignor / Consignee (or order), Taken-in-charge, Voy No., original MTD(s)). Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest generateHblDraftFormat678FamilyPdf. Not `accepted`.
- **HBL Draft Report Format 2 / 4 / 5 dynamic (2026-12-16):** Measured stamp path truncated parties/ports/cargo and mis-anchored field slots. Fix: dedicated `generateHblDraftFormat245FamilyPdf` on `catalogDynamicFaceKit` — pin MTD faces with Consignor / Consignee (or order) / Notify Address, Taken-in-charge legal, Delivery Agent, growing cargo (Format 2/4 Marks+container subtable; Format 5 Container Nos./said-to-contain), Freight & Charges / Originals / Other Particulars + Authorised Signatory. Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest generateHblDraftFormat245FamilyPdf. Not `accepted`.
- **HBL Draft Jasper 151 / 171 / 172 dynamic (2026-12-16):** Measured stamp path truncated parties/ports/cargo and overlapped pin glyphs. Fix: dedicated `generateHblDraftFormat151FamilyPdf` on `catalogDynamicFaceKit` — 151 combined-transport BL (Consignor/Shipper, Received legal, growing cargo + page-2 container annex), 171 multimodal/port-to-port (Consignor, MTD NO, Type of Move, container info strip), 172 Combined Transport BL (Shipper's Reference, For Delivery Apply to, NOTE + UAE jurisdiction, RECEIVED/WITNESS). Wired early return + `prefersDedicatedClientPdfOverPack` (skips measured stamps). Vitest generateHblDraftFormat151FamilyPdf. Not `accepted`.
- **HBL Draft Jasper 147 / 148 / 149 dynamic (2026-12-16):** Measured stamp path truncated parties/ports/cargo (`slice` + fixed Slot floors) and overlapped pin glyphs. Fix: dedicated `generateHblDraftFormat147FamilyPdf` on `catalogDynamicFaceKit` — 147 ocean BL (Shipper/Consignee/Notify + booking/BL meta, routing grid, growing 5-col cargo, SOB/freight, originals/issue), 148 combined transport BL (Received legal, Agent at Destination, vessel/ports/freight meta, growing cargo), 149 multimodal BL (Taken-in-charge legal, Place of Receipt/Delivery, growing cargo + Destination Agent). Wired early return + `prefersDedicatedClientPdfOverPack` (skips measured stamps). Vitest generateHblDraftFormat147FamilyPdf + adapted 147/148/149 generate tests. Not `accepted`.
- **Cargo Receipt Note Export CFS + Shipment P&L + Job Houses dynamic (2026-12-16):** JSON/html/legacy paths truncated parties/charges/house rows. Fix: dedicated `generateCargoReceiptNoteForExportCfsPdf` (CARGO RECEIPT NOTE band, Client|Shipper, CFS Location, growing cargo received + CFS Note), `generateShipmentProfitAndLossReportFormatPdf` (sea P&L: parties, container, growing charge/GP table + Net/Tax/Gross), rewrite `generateJobHousesRecordListPdf` onto `catalogDynamicFaceKit` (no truncate; growing house table). Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest generateCargoReceiptNotePnlJobHouses (+ Job Houses regression). Not `accepted`.
- **Surrendered Letter + TDR + Truck Cargo Pickup Request dynamic (2026-12-16):** JSON/html/measured paths shredded titles and truncated parties/commodity/terms. Fix: dedicated `generateSurrenderedLetterReportFormatPdf` (portrait SURRENDER NOTICE, To, Shipper|Consignee, meta, full Terms), `generateTerminalDepartureReportTdrPdf` (landscape Principal/TDR meta, Container Details, growing commodity table), `generateTruckCargoPickupRequestReportFormatPdf` (landscape Consignee|Origin Agent|Delivery Agent, meta, container + house tables). Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest generateSurrenderedLetterTdrTruckPickup. Not `accepted`.
- **Stuffing Report + Stuffing Report Jasper dynamic (2026-12-16):** JSON/html/measured paths shredded titles and truncated Shipper/Consignee/commodity cells. Fix: dedicated `generateStuffingReportFamilyPdf` — base portrait (`STUFFING REPORT / JOB NO`, Client|Agent, 2-col meta, 11-col growing house table + NOTE) and Jasper landscape (grey title, 3-col meta, Container/Seal strip, Shipper|Consignee|commodity growing table + Total). Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest generateStuffingReportFamilyPdf. Not `accepted`.
- **Shipment Status Confirmation + Shipping Instruction dynamic (2026-12-16):** JSON/html/measured paths shredded title bands and truncated parties/Note/container description. Fix: dedicated `generateShipmentStatusConfirmationReportFormatPdf` (pin: SHIPMENT STATUS INFORMATION band, To|Date + Shipper|Consignee, status letter, 2-col meta, Actual + Booking Container tables, closing paragraphs) and `generateShippingInstructionReportFormatPdf` (pin: SHIPPING INSTRUCTION / JOB NO band, Shipper|Consignee + Notify|Agent, 2-col meta, 10-col container + Total, full Note paragraphs). Both on `catalogDynamicFaceKit`; nothing truncates or overlaps. Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest both. Not `accepted`.
- **HBL Draft Jasper 1 / FG_HBL_FORMAT_1 dynamic (2026-12-17):** User reference `Draft 1.1.pdf` is Format-45-family ocean BL (html2canvas, collapsed agent/legal); measured pin `rpm_ref_388` is mismatched HAWB. Fix: dedicated fixed-geometry `generateFgHblFormat1Pdf` matching reference labels (Shipper/Exporter, Bill of Lading Number, DRAFT, For Delivery…, particulars, cargo cols, freight/witness/RECEIVED, AS AGENT FOR THE CARRIER with correct spacing), form section grid (no page inset frame), job/org binding into party/routing/cargo/signature slots. User ref pinned `reports/references/files/fg_hbl_format1_user_ref_draft.pdf`. Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest fgHblFormat1Generate + jobBoundBatchSeaFormats. Not `accepted`.
- **HBL Draft Jasper 14 / FG_HBL_FORMAT_14 dynamic (2026-12-16):** Measured stamp path truncated parties/ports/cargo (`slice` + single-line fit) and overlapped pin glyphs. Fix: dedicated `generateFgHblFormat14Pdf` on `catalogDynamicFaceKit` — Multimodal Transport Document with growing Consignor/Consignee/Notify, MTD Number + Shipment Reference, org chrome, Taken-in-charge legal, routing meta (Pre-Carriage/Receipt/Vessel/POL/POD/Delivery), 5-col cargo table (wraps fully), freight row + Other Particulars / Authorised Signatory, KingFisher footer. Wired early return + `prefersDedicatedClientPdfOverPack` (skips measured stamps). Vitest fgHblFormat14Generate. Not `accepted`.
- **Sailing Confirmation dynamic (2026-12-15):** JSON/html shell split the title band and truncated ports/letter. Fix: dedicated `generateSailingConfirmationReportFormatPdf` — org letterhead, blue `SAILING CONFIRMATION / BL NO - {hbl}` band (wraps intact), growing 2-col meta (MBL/HBL/ports/vessel…), Dear Sir sailing letter with full wrap, KingFisher footer. Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest generateSailingConfirmationReportFormatPdf. Not `accepted`.
- **Prealert USA Jasper + Proof Of Delivery dynamic (2026-12-15):** JSON/html shells overlapped parties and truncated commodity/description. Fix: dedicated `generatePrealertUsaJasperReportFormatPdf` (PRE ALERT title, growing TO/Broker/Shipper/Notify/Depot/Remarks + dual meta grid, TERMS, wrapping container commodity table + Total) and `generateProofOfDeliveryReportFormatPdf` (blue PROOF OF DELIVERY / HBL band, Client|Notify, Consignee|Shipper, Deliver To, meta, growing Description table, Remarks + Delivered/Received; also matches catalogue-hidden RPM 275 / RPM_SAMPLE). Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest both. Not `accepted`.
- **Letter Of Guarantee + Pickup Confirmation dynamic (2026-12-15):** JSON/html shells overlapped To/parties and truncated cargo/description. Fix: dedicated `generateLetterOfGuaranteeReportFormatPdf` (pin title LETTER OF GURANTEE, To org, wrapping indemnity paragraphs, Vessel/Shipper meta, growing HBL/Marks/Pkgs/Description/Container table, Banker's Endorsement|Consignee) and `generatePickupConfirmationReportFormatPdf` (letterhead, blue title band, growing Shipper|Consignee, shipment meta, Routing Details + Actual Container with wrapping Description). Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest both. Not `accepted`.
- **ISF Filing Document (+ Format-1) dynamic (2026-12-15):** JSON shell overlapped parties and truncated cargo. Fix: dedicated `generateIsfFilingDocumentFamilyPdf` — Importer Security Filing (10+2) Request Form with growing Manufacturer/Seller/Buyer/Ship To/Stuffing/Consolidator, BL/vessel meta, wrapping Description table, SENDER/ISF/RECEIVER sign-off. Matches `ISF_FILING_DOCUMENT_REPORT_FORMAT` and alias `ISF_FILING_DOCUMENT_REPORT_FORMAT_1` (same pin layout; Format-1 not separately registered in Fresa catalogue). Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest generateIsfFilingDocumentFamilyPdf. Not `accepted`.
- **Import Security Filling Jasper AMS + Import Tally Sheet dynamic (2026-12-15):** JSON shells overlapped parties and truncated description/remarks. Fix: dedicated `generateImportSecurityFillingJasperAmsPdf` (ISF 10+2: Manufacturer/Seller/Buyer/Ship To/Stuffing/Consolidator growing blocks, BL/vessel meta, wrapping cargo table, SENDER/ISF/RECEIVER sign-off) and `generateImportTallySheetReportFormatPdf` (letterhead, IMPORT TALLY SHEET, 3-col meta, Container|Seal, BL/Marks/Manifested/Received/Remarks table with Total). Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest both. Not `accepted`.
- **FG Notice Of Delivery dynamic (2026-12-15):** JSON letter shell overlapped parties and truncated cargo. Fix: dedicated `generateFgNoticeOfDeliveryPdf` (pin rpm_ref_905) — Shipper | Notice of Delivery + Booking/Truck Consignment, Consignee | org logo/chrome, Notify | Apply To, Place of Receipt|Delivery, growing Marks/Packages/Weight/Measurement table, DRAFT received block + shipper particulars/signatory. Also matches catalogue-hidden RPM 905. Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest generateFgNoticeOfDeliveryPdf. Not `accepted`.
- **FG Delivery Note Format-1 + Format UK dynamic (2026-12-15):** JSON shells overlapped parties and truncated Goods/cargo. Fix: dedicated `generateFgDeliveryNoteFormatFamilyPdf` — Format-1 (pin 1337: Date/Job, Delivery To|Shipper, Consignee|Notify, Delivery Advice, vessel/MBL meta, wrapping cargo table, receiver ack) and Format UK (pin 1305: Our Ref/dates/BoL grid, Collection/Delivery Note band, Collect From|Deliver To, Marks/Pkgs/Goods/Weight table, Notes, COLLECTED/DELIVERED signatures). Also match catalogue-hidden RPM 1337/1305. Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest generateFgDeliveryNoteFormatFamilyPdf. Not `accepted`.
- **FG Delivery NOC Letter + FG Delivery Note dynamic (2026-12-15):** JSON/html shells overlapped parties and truncated cargo. Fix: dedicated `generateFgDeliveryNocLetterPdf` (pin rpm_ref_1320 — confirmation band, Origin Agent|Client, Consignee|Shipper, Deliver To, growing 2-col meta, Remarks) and `generateFgDeliveryNotePdf` (pin rpm_ref_1276 — DELIVERY NOTE title, Date|Job, M/S, Driver/Vehicle/Contact, wrapping Qty/Type/Description/Weight/Remarks table, timing + acknowledgement signatures). Also match catalogue-hidden RPM 1320/1276. Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest generateFgDeliveryNocLetterPdf + generateFgDeliveryNotePdf. Not `accepted`.
- **Hide FG Arrival Information RPM 871 + FG Consignment Delivery Note dynamic (2026-12-15):** Removed catalogue listing for `FG_ARRIVAL_INFORMATION_RPM_REF_871` (duplicate of `FG_ARRIVAL_INFORMATION`) via `shouldExposeArrivalNoticeSeaMeasuredFaceInCatalogue`. FG Consignment Delivery Note + Format-1 measured/html paths overlapped shipper/consignee/cargo; fix: dedicated `generateFgConsignmentDeliveryNoteFamilyPdf` on `catalogDynamicFaceKit` — SHIPPER|title/waybill (base) or BL/Job meta (Format-1), CONSIGNEE + border-agent note, transport meta grid, growing cargo table, ADDITIONAL CLAUSES, acknowledgement (+ Format-1 signature grids), KingFisher footer; also matches hidden RPM 1379/1445. Wired early return + `prefersDedicatedClientPdfOverPack`. Vitest arrivalNoticeSeaMeasuredDuplicateCatalog + generateFgConsignmentDeliveryNoteFamilyPdf. Not `accepted`.
- **FG Arrival Information dynamic (2026-12-15):** Was stuck on the html2canvas JSON shell (`prefersArrivalHtmlShell`), which shredded the navy title and overlapped Shipper/Consignee/Notify/cargo. Fix: dedicated `generateFgArrivalInformationPdf` on `catalogDynamicFaceKit` — org letterhead, solid navy `ARRIVAL INFORMATION` band, Shipper|Consignee / Notify Party|Agent growing rows, 2-col meta (Job/Booking/HBL/MBL/ports…), 8-col cargo with wrapping Description of Goods, KingFisher footer; also matches catalogue-hidden `FG_ARRIVAL_INFORMATION_RPM_REF_871`. Html shell preference cleared for FG. Wired early return + `prefersDedicatedClientPdfOverPack`. Layout/catalogue UI unchanged. Vitest generateFgArrivalInformationPdf. Not `accepted`.
- **FCR Document Report Format dynamic (2026-12-15):** Measured/html path shredded titles and overlapped BENEFICIARY / cargo / signature slots. Fix: dedicated `generateFcrDocumentReportFormatPdf` on `catalogDynamicFaceKit` — `FORWARDERS CARGO RECEIPT(FCR)` title, FCR NO + org chrome, growing BENEFICIARY / CONSIGNED TO / NOTIFY / AGENT AT DESTINATION boxes, voyage/port meta grid, 4-col cargo table (description wraps), charges + RECEIVED legal, place/date of issue + AS AGENTS FOR THE CARRIER, KingFisher footer. Wired early return + `prefersDedicatedClientPdfOverPack`. Layout/catalogue UI unchanged. Vitest generateFcrDocumentReportFormatPdf. Not `accepted`.
- **Exchange Letter To Carrier Agent dynamic (2026-12-15):** Measured/html path shredded the title band and collapsed letter paragraphs. Fix: dedicated `generateExchangeLetterToCarrierAgentPdf` on `catalogDynamicFaceKit` — org letterhead, intact blue `EXCHANGE LETTER` band, right Date, To / Ref / Bill of Lading No (wrap), consigned + DO-request + indemnity paragraphs, Sincerely / For {org}, KingFisher footer. Long BL/consignee/company wrap; no truncate/overlap. Wired early return + `prefersDedicatedClientPdfOverPack`. Layout/catalogue UI unchanged. Vitest generateExchangeLetterToCarrierAgentPdf. Not `accepted`.
- **Delivery Confirmation Report Format dynamic (2026-12-15):** Measured/html2canvas path shredded the cyan title (`DELIVER Y CONFIRMA TION`) and overlapped Client/Notify/Consignee addresses. Fix: dedicated `generateDeliveryConfirmationReportFormatPdf` on `catalogDynamicFaceKit` — org letterhead, intact `DELIVERY CONFIRMATION / BL NO - {hbl}` band, Client|Notify, Consignee|Shipper, Deliver To, 2-col meta, wrapping Dear Sir dispatch letter, KingFisher footer; party rows grow independently. Also matches catalogue-hidden `DELIVERY_CONFIRMATION_RPM_REF_153`. Wired early return + `prefersDedicatedClientPdfOverPack`. Layout/catalogue UI unchanged. Vitest generateDeliveryConfirmationReportFormatPdf. Not `accepted`.
- **Consol IGM Filling Letter / Container Movement Facilitation Cell Note / Container VGM Form / Delivery Confirmation OSA dynamic (2026-12-15):** These four codes went through the measured pin / html2canvas path, which shreds titles (`CONT AINER`, `DELIVER Y`) and overlaps fixed slots (OSA Client address into Consignee). Fix: four dedicated pdf-lib faces on `catalogDynamicFaceKit` (`wrapLines`, `PdfFlow`, `drawTable`, `drawPartyRow`, `drawFieldGrid`, `drawTitleBand`; added kit helper `drawContinuationHeader`). (1) `generateConsolIgmFillingLetterJasperPdf` — org letterhead, centred underlined `CONSOL IGM FILLING LETTER`, Assistant Commissioner of Customs / Nhava Sheva, boxed 2-col label|value meta grid (labels bold, rows grow), Enclosed-herewith paragraph, one `CONTAINER NO & SIZE: {container}/{type}` + 6-col table (S.No. | Consignee | HBL No. | DATE | Qty | Gr. Wt. Type; Consignee = full consignee block, grows) + Sub Total per container, three legal paragraphs, Yours Faithfully / For {org}, KingFisher footer with Page N of M. (2) `generateContainerMovementFacilitationCellNotePdf` — org letterhead, blue band with the full `CONTAINER MOVEMENT FACILITATION CELL NOTE - {job}` (word-wrapped, never clipped mid-word), 9-col table with wrapping headers and rows sized by the tallest cell (multi-line consignee), colourful footer. (3) `generateContainerVgmFormPdf` — no company branding (regulatory form), boxed `INFORMATION ABOUT VERIFIED GROSS MASS OF CONTAINER`, Sr.No | Details | Particulars rows 1*–16 from the pin, VGM breakdown (`CARGO WT / CONTAINER TARE WT / VGM WEIGHT`) wraps in its cell, `*Mandatory Fields`, Signature & Seal block + AUTH. SIGNATORY + date; one form per container when the record carries several. (4) `generateDeliveryConfirmationOsaPdf` (+ catalogue-hidden `DELIVERY_CONFIRMATION_OSA_RPM_REF_733` alias) — org letterhead, blue `DELIVERY CONFIRMATION / BL NO - {hbl}` band, Origin Agent | Client, Consignee | Shipper, Deliver To (notify lines), 2-col 21-field meta grid, full-width wrapping Remarks, colourful footer; each party block is its own growing row so no address overlaps its neighbour. Wired in `generateCatalogLayoutPdf` (early returns after Carting Confirmation, before measured/html; all four added to `prefersDedicatedClientPdfOverPack`). Layouts/catalogue UI unchanged; demo (browse) fills from the JSON demo minus Fresa-identifying text, entity-bound runs leave missing fields blank. Data gaps left blank (no model field): MBL date, IMO/Item/Call-sign/CARNO, IGM date, CSC plate weight, weighbridge, tare weight, hazardous/type (VGM shows NORMAL/NO only in browse demo), ATD/ATA, Origin Agent. Not `accepted` — no pin raster diff or sign-off.
- **Arrival Confirmation trio + Cargo Manifest + Carting Confirmation dynamic (2026-12-15):** Arrival Confirmation / Information went through the html2canvas JSON shell (`prefersArrivalHtmlShell`), and `CARGO_MANIFEST_REPORT_FORMAT` + `CARTING_CONFIRMATION_REPORT_FORMAT` fell through to measured/html — none truly dynamic. Fix: dedicated pdf-lib faces on a new shared kit `catalogDynamicFaceKit` (full-wrap `wrapLines` on `/\s+/` with hard-break, `PdfFlow` page flow, `drawTable` that grows rows, moves whole rows to the next page with the header repeated and slices a row taller than a page line-by-line — never truncates). (1) `generateArrivalConfirmationFamilyPdf` — `ARRIVAL_CONFIRMATION_FORMAT_1` (+ RPM 152 alias; org header, cyan `ARRIVAL CONFIRMATION / BL NO - {hbl}` band, 2-col ink field grid, `Dear Sir` letter wrap, NO Shipper/Consignee per pin 152), `ARRIVAL_CONFIRMATION` (+ RPM 732 alias; Shipper|Consignee, band, grid, 8-col cargo with growing Description, Remarks), `ARRIVAL_INFORMATION` (+ RPM 839 alias; solid navy `ARRIVAL INFORMATION`, 2×2 Shipper|Consignee / Notify Party|Agent, grid, 8-col cargo, container note, full-width Terms + bank). (2) `generateCargoManifestReportFormatPdf` — base code only, landscape A4 842×595, org letterhead, `CARGO MANIFEST`, Delivery Agent | MBL/Vessel/ETD/ETA/Carrier/Job/PP-CC | POR/POL/POD/POF/Container/Seal meta, 11-col orange-header cargo table (title+meta repeat per page), Total row. (3) `generateCartingConfirmationReportFormatPdf` — pin structure (blue `Carting Confirmation` band, Shipper|Consignee, 2-col meta, Routing Details, Actual Container); JSON `agingSummary`/`usaNumberedFields` noise ignored. All use `resolveReportOrgChrome` + `embedOrganizationPdfLogo`, navy|orange|red footer `Printed By` / `Printed Date` / `Powered by KingFisher Wings   Page n of N`. Layouts/catalogue UI unchanged; no format hidden. Wired in `generateCatalogLayoutPdf` (early return next to Import Cargo Manifest, added to `prefersDedicatedClientPdfOverPack`, arrival codes removed from `prefersArrivalHtmlShell`; `FG_ARRIVAL_INFORMATION*` stays on the html shell). Entity-bound runs never leak layout demo text; browse runs scrub any Fresa-identifying demo lines. Vitest: 3 new face test files. Not `accepted`.
- **Hide Arrival Confirmation/Information RPM REF dupes (2026-12-15):** Removed from dashboard/catalogue: `ARRIVAL_CONFIRMATION_FORMAT1_RPM_REF_732`, `ARRIVAL_CONFIRMATION_RPM_REF_152`, `ARRIVAL_INFORMATION_RPM_REF_839` (duplicates of Arrival Confirmation Format-1 / Arrival Information). Specs stay on disk; filter via `shouldExposeArrivalNoticeSeaMeasuredFaceInCatalogue`. Canonical `ARRIVAL_CONFIRMATION`, `ARRIVAL_CONFIRMATION_FORMAT_1`, `ARRIVAL_INFORMATION` kept. Vitest arrivalNoticeSeaMeasuredDuplicateCatalog. Not `accepted`.
- **Sea Documents (Extra) DO dupes + Job Houses dynamic (2026-12-15):** Seven stray `DELIVERY_ORDER_REPORT_FORMAT_*` JSON shells (2/4/5/6/7/11/12) in `seaDocsExtraFormatUiLayouts` duplicated the Delivery Order catalogue; hidden via `shouldExposeSeaDocsExtraFaceInCatalogue` (canonical DO layouts unchanged). `JOB_HOUSES_RECORD_LIST_REPORT_FORMAT` kept and routed to dedicated `generateJobHousesRecordListPdf` — org letterhead, `JOB HOUSES / RECORD LIST / JOB NO`, field grid + 9-col house table with growing wrap, Printed By + KingFisher Wings footer; `prefersDedicatedClientPdfOverPack`. Vitest seaDocsExtraDuplicateCatalog + generateJobHousesRecordListPdf. Not `accepted`.
- **Hide repetitive SEA RPM REF measured faces (2026-12-14):** Removed from dashboard/catalogue listing: `CARGO_ARRIVAL_NOTICE_SEA_FORMAT1_RPM_REF_446`, `CARGO_ARRIVAL_NOTICE_SEA_FORMAT2_RPM_REF_592`, `CARGO_ARRIVAL_NOTICE_SEA_RPM_REF_27`, `SEA_ARRIVAL_NOTICE_FCL_VIETNAM_RPM_REF_420`, `SEA_ARRIVAL_NOTICE_LCL_VIETNAM_RPM_REF_422` (duplicates of SEA Format-1 / Format-2 / base SEA / FCL Vietnam Format-10 / LCL Vietnam). Specs stay on disk; filter via `shouldExposeArrivalNoticeSeaMeasuredFaceInCatalogue` in `listAllRegisteredFormatCatalogEntries`. Vitest arrivalNoticeSeaMeasuredDuplicateCatalog. Not `accepted`.
- **FG Delivery Order Format-16 dynamic + Air USA 1-page (2026-12-15):** Air USA reduced to single page. Format-16: dedicated `generateFgDeliveryOrderFormat16Pdf` matching rpm_ref_1306 Delivery Note grid (recipient/Date/Ref, carrier/vessel/ports, FOR DELIVERY TO, Special Instruction/Remarks, BILL TO PARTY); layout unchanged, dynamic wrap. Vitest Format-16 + Air USA. Not `accepted`.
- **FG Delivery Order Air USA / For Trucker / Format-8 dynamic (2026-12-15):** Catalogue/measured paths were not truly dynamic. Fix: dedicated `generateFgDeliveryOrderAirUsaPdf` (rpm_ref_650 — TO + Pick Up|Deliver To + 5-col cargo), `generateFgDeliveryOrderForTruckerPdf` (rpm_ref_937 — TRUCKER'S WORK ORDER), `generateFgDeliveryOrderFormat8Pdf` (rpm_ref_777 — DELIVERY ORDER / GATE PASS); org letterhead, growing wrap, Printed By footer; layouts unchanged. Vitest all three. Not `accepted`.
- **FG Delivery Order Air Format-1 / Format-2 dynamic (2026-12-15):** Catalogue/measured path was not truly dynamic. Fix: dedicated `generateFgDeliveryOrderAirFormat1Pdf` (rpm_ref_1179 — TO THE MANAGER, 3-col Marks|Description|WT/MEAS wrap) and `generateFgDeliveryOrderAirFormat2Pdf` (rpm_ref_1471 — RELEASE VALIDITY + stacked DESCRIPTION OF GOODS wrap); org letterhead, Thanking you / As Agent, Printed By footer; layouts unchanged. Vitest both. Not `accepted`.
- **FG Delivery Order Abu Dhabi dynamic (2026-12-15):** Catalogue/measured path truncated cargo and was not truly dynamic. Fix: dedicated `generateFgDeliveryOrderAbuDhabiPdf` matching rpm_ref_808 — org letterhead, `DELIVERY ORDER`, To/Consignee + D/O meta grid, 8-col cargo (Seal No) with growing wrap, Marks, Dear Sir letter, terms, authorised signatory, Printed By footer; layout unchanged. Vitest generateFgDeliveryOrderAbuDhabiPdf. Not `accepted`.
- **Delivery Order Report Format-18 dynamic (2026-12-15):** Catalogue path spilled Description into Remarks and was not truly dynamic. Fix: dedicated `generateDeliveryOrderFormat18Pdf` matching rpm_ref_1505 — org letterhead, `DELIVERY ORDER -` + cyan underline, Pickup|Deliver To, Shipper|Consignee, meta, 9-col cargo (Vol.Weight) with growing wrap, truck/receive panels, Printed By footer; layout unchanged. Vitest generateDeliveryOrderFormat18Pdf. Not `accepted`.
- **Delivery Order Report Format-17 generate/UI fix (2026-12-15):** Measured/html2canvas shredded title (`DELIVER Y ORDER`) and truncated/overlapped cells; generation unreliable. Fix: dedicated `generateDeliveryOrderFormat17Pdf` matching rpm_ref_1496 — org letterhead, cyan `DELIVERY ORDER`, Client|Deliver To, Consignee|Shipper, meta, 9-col cargo (Volume Weight) with growing wrap, truck/receive panels, navy|orange|red footer. Vitest generateDeliveryOrderFormat17Pdf. Not `accepted`.
- **Delivery Order Report Format-1 dynamic (2026-12-15):** Catalogue html2canvas shell was not truly dynamic. Fix: dedicated `generateDeliveryOrderFormat1Pdf` — org letterhead, navy `DELIVERY ORDER` band, release box, Client|Consignee|Shipper, meta grid, 8-col cargo with growing wrap cells, terms/bank, signature row, KingFisher footer; layout unchanged. Vitest generateDeliveryOrderFormat1Pdf. Not `accepted`.
- **Hide Delivery Order (48) RPM REF duplicates (2026-12-14):** Compared Fresa Delivery Order section vs catalogue; removed measured/alias twins that share the same sample PDF (SEA/Air Format RPM pins, confirmation OSA/153, Format 3/8–10/13–18, Vietnam D.O. 411/427, notes/NOC/consignment, trucker/e-DO/export/POD, plus `PROOF_OF_DELIVERY_RPM_SAMPLE`). Canonical `DELIVERY_ORDER_REPORT_FORMAT_*` / `FG_DELIVERY_*` kept. Filter: `shouldExposeDeliveryOrderMeasuredFaceInCatalogue` on measured + DO JSON shells. Vitest deliveryOrderMeasuredDuplicateCatalog. Not `accepted`.
- **Hide FG SEA Format-3 + Without Charges RPM dupes (2026-12-14):** Removed from catalogue: `FG_CARGO_ARRIVAL_NOTICE_SEA_FORMAT_3`, `FG_CARGO_ARRIVAL_NOTICE_SEA_FORMAT3_RPM_REF_1322`, `CARGO_ARRIVAL_NOTICE_AIR_WITHOUT_CHARGES_RPM_REF_363`, `CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES_RPM_REF_251`. Kept `CARGO_ARRIVAL_NOTICE_SEA_FORMAT_3`, `CARGO_ARRIVAL_NOTICE_*_WITHOUT_CHARGES`. JSON shells now also go through `shouldExposeArrivalNoticeSeaMeasuredFaceInCatalogue`. Vitest arrivalNoticeSeaMeasuredDuplicateCatalog. Not `accepted`.
- **Hide FG Arrival/Cargo RPM REF duplicates (2026-12-14):** Removed from dashboard/catalogue: `FG_ARRIVAL_NOTICE_RPM_REF_399`, `FG_ARRIVAL_NOTICE_FORMAT2_RPM_REF_593`, `FG_ARRIVAL_NOTICE_FORMAT3_RPM_REF_893`, `FG_CARGO_ARRIVAL_NOTICE_RPM_REF_233`, `FG_CARGO_ARRIVAL_NOTICE_FORMAT1_RPM_REF_553` (duplicates of FG Arrival Notice / Format-2 / Format-3 / FG Cargo / Format-1 CRO). Specs stay on disk; filter via `shouldExposeArrivalNoticeSeaMeasuredFaceInCatalogue`. Canonical `FG_ARRIVAL_NOTICE*` / `FG_CARGO_ARRIVAL_NOTICE*` kept. Vitest arrivalNoticeSeaMeasuredDuplicateCatalog. Not `accepted`.
- **FG Arrival Notice family letterhead batch (2026-12-14):** Measured/JSON paths left blank or Fresa letterhead on FG Arrival Notice / Format-2 / Format-3 / Without Charges (+ RPM 399/593/893/633). Fix: dedicated `generateFgArrivalNoticeFamilyPdf` — org logo + company header, variant titles (`ARRIVAL NOTICE / FREIGHT BILL`, `ARRIVAL NOTICE & INVOICE`, `ARRIVAL NOTICE`), growing wrap cells, KingFisher footer; Without Charges omits charge block. FG Cargo + Format-1 CRO already had letterhead. Vitest generateFgArrivalNoticeFamilyPdf. Not `accepted`.
- **Export Container Release Order Format1 rpm_ref_553 header/footer (2026-12-14):** Measured pin wiped Fresa letterhead and left blank header; footer was Fresa. Fix: dedicated `generateExportContainerReleaseOrderFormat1Pdf` — org logo + company header, EXPORT CONTAINER RELEASE ORDER body with growing wrap cells, Printed By/Date + Powered by KingFisher Wings + page count. Codes `FG_CARGO_ARRIVAL_NOTICE_FORMAT_1` + `FG_CARGO_ARRIVAL_NOTICE_FORMAT1_RPM_REF_553`. Vitest generateExportContainerReleaseOrderFormat1Pdf. Not `accepted`.
- **FG Cargo Arrival Notice rpm_ref_233 dynamic (2026-12-14):** Measured pin truncated commodity/charge cells. Fix: dedicated `generateFgCargoArrivalNoticePdf` — cyan `ARRIVAL NOTICE`, left Shipper|Consignee|Notify 1 + right meta, 8-col goods (Actual Seal / Commodity Desc) + 10-col charges, growing wrap cells; layout unchanged. Matcher includes `FG_CARGO_ARRIVAL_NOTICE` + `FG_CARGO_ARRIVAL_NOTICE_RPM_REF_233`. Vitest generateFgCargoArrivalNoticePdf. Not `accepted`.
- **FG Cargo Arrival Notice SEA Format3 rpm_ref_1322 dynamic (2026-12-14):** Measured pin was fixed-slot (not dynamic). Fix: route `FG_CARGO_ARRIVAL_NOTICE_SEA_FORMAT3_RPM_REF_1322` through Without Charges dedicated face — same navy HBL title, Client|Shipper|Consignee|Agent, 6-col goods, short terms, growing wrap cells (no layout redesign). Vitest generateCargoArrivalNoticeSeaWithoutChargesPdf. Not `accepted`.
- **FG Cargo Arrival Notice SEA rpm_ref_1172 typography/dynamic (2026-12-14):** Measured pin had regular-looking labels and clipped goods. Fix: route `FG_CARGO_ARRIVAL_NOTICE_SEA` + `FG_CARGO_ARRIVAL_NOTICE_SEA_RPM_REF_1172` through Format-3 dedicated face — plain HBL title, bold labels (Client|Shipper|Consignee|Notify1|Forwarder + meta), growing wrap cells; Format-3 layout unchanged. Vitest generateCargoArrivalNoticeSeaFormat3Pdf. Not `accepted`.
- **SEA Arrival Notice FCL Vietnam (Format-10 / rpm_ref_420) truncation fix (2026-12-14):** Measured pin clipped bilingual title (`ARRIV AL`) and DETAIL CARGO. Fix: dedicated `generateCargoArrivalNoticeSeaFormat10Pdf` aligned to rpm_ref_420 — navy white title, bold bilingual meta, mid-blue DETAIL CARGO band, CONT/SEAL…VOL…BILL'S STATUS + container details + charges banner + USD/VND charges, navy|orange|red footer, Arimo, growing wrap cells. Matcher includes `SEA_ARRIVAL_NOTICE_FCL_VIETNAM_RPM_REF_420` (hidden as catalogue duplicate of Format-10). Vitest generateCargoArrivalNoticeSeaFormat10Pdf. Not `accepted`.
- **SEA Arrival Notice LCL Vietnam truncation fix (2026-12-14):** Measured pin clipped bilingual title (`ARRIV AL`) and DETAIL CARGO headers. Fix: dedicated `generateSeaArrivalNoticeLclVietnamPdf` matching rpm_ref_422 — navy white `ARRIVAL NOTICE (THÔNG BÁO HÀNG ĐẾN)`, bold bilingual meta, mid-blue DETAIL CARGO band, LCL cargo headers (`A PART OF CONT/SEAL`…`WAREHOUSE`…`BILL'S STATUS`), USD/VND charges + TOTAL, navy|orange|red footer, Arimo, growing wrap cells. Catalogue keeps `SEA_ARRIVAL_NOTICE_LCL_VIETNAM`; hides RPM_REF_422. Vitest generateSeaArrivalNoticeLclVietnamPdf. Not `accepted`.
- **Cargo Arrival Notice Report Format-1 (FORMAT-1 JASPER) dynamic face (2026-12-14):** Catalogue auto-open used html2canvas JSON shell — header/footer clipped and cells not truly dynamic. Fix: dedicated `generateCargoArrivalNoticeReportFormat1Pdf` — org letterhead + FORMAT-1 JASPER badge + navy `ARRIVAL NOTICE` band, letter To/Dear/Attention, 3-col Shipper|Consignee|Notify1, growing meta/cargo/charges, terms, Yours faithfully + navy|orange|red footer (no Fresa). Pack/measured skipped. Vitest generateCargoArrivalNoticeReportFormat1Pdf. Leaves `ARRIVAL_NOTICE_REPORT_FORMAT_1_CARGO_ARRIVAL_NOTICE_JASPER` on referenceAccurate. Not `accepted`.
- **Cargo Arrival Notice SEA Without Charges Generate-panel pack bypass (2026-12-14):** PdfReadyModal still showed truncated `CARGO ARRIV` / spaced Terms because pack-ready Generate took shared `sea.arrival_notice` Puppeteer pack instead of the dedicated client face. Fix: `prefersDedicatedClientPdfOverPack` + `allowClientLayoutGenerate({ dedicatedClientFace })`; ReportGeneratePanel skips `runLiveGenerate` for dedicated dynamic faces (same class as measured-native Format-11). Hardened 2026-12-14: Generate short-circuits to `runClientSamplePdf` before pack bind; `useCatalogFormatLayoutPdf` prefers dedicated/`hasCatalogLayoutPdf` over JSON pin shells; matcher includes `…_RPM_REF_251`; DEV `tryMeasuredSpecPdf` skipped for dedicated faces. Vitest clientLayoutFallback + prefersDedicatedClientPdfOverPack + catalog integration. Not `accepted`.
- **Cargo Arrival Notice SEA Without Charges (rpm_ref_251) truncation fix (2026-12-14):** Measured pin clipped HBL title/Client parties. Fix: dedicated `generateCargoArrivalNoticeSeaWithoutChargesPdf` matching rpm_ref_251 — navy white title `CARGO ARRIVAL NOTICE / HBL No. - …`, bold Client|Shipper + Consignee|Notify1 + meta (Shipment/CFS/Freight/Line), 8-col goods only, Terms & Conditions, plain footer, growing wrap cells. Measured drawer excluded. Vitest generateCargoArrivalNoticeSeaWithoutChargesPdf. Not `accepted`.
- **Cargo Arrival Notice SEA Without Charges Format-1 truncation fix (2026-12-14):** Measured pin clipped title/parties. Fix: dedicated `generateCargoArrivalNoticeSeaWithoutChargesFormat1Pdf` matching rpm_ref_447 — navy white title `CARGO ARRIVAL NOTICE`, bold Shipper|Consignee + Notify1 + meta (PP/CC), 8-col goods only (no charges), clearance note + 6 terms, plain footer, growing wrap cells. Measured drawer excluded. Vitest generateCargoArrivalNoticeSeaWithoutChargesFormat1Pdf. Not `accepted`.
- **Cargo Arrival Notice SEA Format-2 truncation fix (2026-12-14):** Measured pin clipped Consignee/Shipper and goods/terms. Fix: dedicated `generateCargoArrivalNoticeSeaFormat2Pdf` matching rpm_ref_592 — navy white title `CARGO ARRIVAL NOTICE`, bold Consignee|Shipper + meta (IGM|Line/Subline), 8-col goods + 11-col charges, multi-page terms (no Fresa/Polestar identity), growing wrap cells. Measured drawer excluded. Vitest generateCargoArrivalNoticeSeaFormat2Pdf. Not `accepted`.
- **Cargo Arrival Notice SEA Format-1 truncation fix (2026-12-14):** Measured pin clipped title/parties/terms. Fix: dedicated `generateCargoArrivalNoticeSeaFormat1Pdf` matching rpm_ref_446 — navy white title `CARGO ARRIVAL NOTICE`, bold Shipper|Consignee + Notify1 + meta, 8-col goods + 11-col charges, clearance note + 6 terms, plain footer, growing wrap cells. Measured drawer excluded. Vitest generateCargoArrivalNoticeSeaFormat1Pdf. Not `accepted`.
- **Cargo Arrival Notice SEA Format-3 truncation fix (2026-12-14):** Measured pin truncated title to `CARGO`, clipped goods/terms with letter-spacing artifacts. Fix: dedicated `generateCargoArrivalNoticeSeaFormat3Pdf` matching rpm_ref_1376 — navy white title `CARGO ARRIVAL NOTICE`, bold Client|Consignee + Notify1|Forwarder + meta, 8-col goods + container summary + 11-col charges, multi-page terms (no Fresa/Polestar identity), growing wrap cells. Measured drawer excluded. Vitest generateCargoArrivalNoticeSeaFormat3Pdf. Not `accepted`.
- **Arrival Notice Format-10 SEA FCL Vietnam truncation fix (2026-12-14):** Measured pin clipped bilingual labels / MBL-HBL / parties. Fix: dedicated `generateCargoArrivalNoticeSeaFormat10Pdf` matching Fresa format-10 — cyan `ARRIVAL NOTICE (THÔNG BÁO HÀNG ĐẾN)`, bold bilingual meta (Messrs/Attn/Shipper + POL|Vessel + POD|ETA + JOB|MBL/HBL), DETAIL CARGO + container details + USD/VND charges, Arimo for Vietnamese, growing wrap cells, plain footer. Measured drawer excluded. Vitest generateCargoArrivalNoticeSeaFormat10Pdf. Not `accepted`.
- **Arrival Notice Format-9 SEA Without Charges truncation fix (2026-12-14):** Measured pin clipped Client/Consignee/Shipper and title. Fix: dedicated `generateCargoArrivalNoticeSeaFormat9Pdf` matching Fresa format-9 — cyan title `CARGO ARRIVAL NOTICE / HBL No. - …`, bold Client|Shipper + Consignee|Notify1 + meta (Freight + Line/Subline), 8-col goods only (no charges), remarks, Terms & Conditions, navy|orange|red footer. Measured drawer excluded. Vitest generateCargoArrivalNoticeSeaFormat9Pdf. Not `accepted`.
- **Arrival Notice Format-8 SEA Without Charges truncation fix (2026-12-14):** Measured pin clipped Shipper/Consignee/Notify1. Fix: dedicated `generateCargoArrivalNoticeSeaFormat8Pdf` matching Fresa format-8 — cyan title, bold Shipper|Consignee + Notify1 + meta (PP/CC), 8-col goods only (no charges), remarks, clearance note + terms, navy|orange|red footer. Measured drawer excluded. Vitest generateCargoArrivalNoticeSeaFormat8Pdf. Not `accepted`.
- **Arrival Notice Format-7 SEA truncation fix (2026-12-14):** Measured pin clipped Shipper/Consignee/Notify1 and table headers. Fix: dedicated `generateCargoArrivalNoticeSeaFormat7Pdf` matching Fresa format-7 — cyan title, bold Shipper|Consignee + Notify1 + meta (growing cells), 8-col container + 11-col charges, amount in words, clearance note + terms, navy|orange|red footer. Measured drawer excluded. Vitest generateCargoArrivalNoticeSeaFormat7Pdf. Not `accepted`.
- **Arrival Notice Format-6 SEA truncation fix (2026-12-14):** Measured pin clipped Consignee/Shipper addresses and table headers. Fix: dedicated `generateCargoArrivalNoticeSeaFormat6Pdf` matching Fresa format-6 sample — cyan `CARGO ARRIVAL NOTICE` title, bold Consignee|Shipper + meta labels with growing cells, 8-col container + 11-col charges tables (cyan headers), amount in words, terms, navy|orange|red footer. Measured drawer excluded. Vitest generateCargoArrivalNoticeSeaFormat6Pdf. Not `accepted`.
- **Delivery Order Format-15 truncation fix (2026-12-11):** Measured pin had only hbl/consignee slots and clipped marks/cargo. Fix: dedicated `generateDeliveryOrderFormat15Pdf` matching Fresa fg_delivery_order_format15 sample UI/colors — letterhead, DELIVERY ORDER title, Date/No, TO + authorize line, vessel meta, Marks|Packages|Cargo Description table with growing cells, NOTE, RELEASED TO / authorised signatory, print footer. Measured drawer excluded. Vitest generateDeliveryOrderFormat15Pdf. Not `accepted`.
- **Delivery Order Air Jasper truncation fix (2026-12-11):** Measured pin had almost empty slots and clipped Deliver To / goods. Fix: dedicated `generateDeliveryOrderAirJasperPdf` matching Fresa sample UI/colors — black-line portrait face, DELIVERY ORDER title box, ATTENTION/DO/DATE, flight table, HAWB|MAWB|PCS block, growing DESCRIPTION/REMARKS rows, ORIGINAL+DUPLICATE pages with vertical watermark, signature + print footer. Measured drawer excluded. Vitest generateDeliveryOrderAirJasperPdf. Not `accepted`.
- **Cargo Arrival Notice Air Without Charges truncation fix (2026-12-11):** Measured pin truncated title/parties and goods headers. Fix: dedicated `generateCargoArrivalNoticeAirWithoutChargesPdf` matching Fresa sample UI/colors — cyan title + cyan 6-col goods headers (Description/Pkgs/Volume/Net/Gross/Volume Weight), paired meta growing cells, no charges table, terms, navy|orange|red footer. Measured drawer excluded. Vitest generateCargoArrivalNoticeAirWithoutChargesPdf. Not `accepted`.
- **Cargo Arrival Notice Air truncation fix (2026-12-11):** Measured pin truncated title/parties and collapsed goods/charges cells. Fix: dedicated `generateCargoArrivalNoticeAirPdf` matching Fresa sample UI/colors — cyan title `CARGO ARRIVAL NOTICE / HAWB`, paired Client|Shipper / Consignee|Notify1 / Job|MAWB meta with growing cells, goods + 11-col charges tables, terms, navy|orange|red footer. Table headers use the same cyan as the title tab; meta + table detail rows get a light panel fill. Measured drawer excluded. Vitest generateCargoArrivalNoticeAirPdf. Not `accepted`.
- **Air Shipment Profit & Loss dynamic face (2026-12-11):** Measured pin truncated Client/Shipper emails and collapsed P&L columns. Fix: dedicated `generateAirShipmentProfitAndLossPdf` matching Fresa reference — cyan title `SHIPMENT PROFIT AND LOSS / SHIPMENT NO`, paired meta rows with growing cells, cargo table, 7-col P&L charges + Net/Tax/Gross, Sale/Cost org, navy|orange|red footer. Measured drawer excluded. Vitest generateAirShipmentProfitAndLossPdf. Not `accepted`.
- **Barcode AWB dynamic face (2026-12-11):** Measured face was branding-only (empty body) on landscape 1012×400. Fix: dedicated `generateBarcodeAwbPdf` matching Fresa sticker — letterhead, carrier name, dual Code128 + human-readable MAWB, bordered grid (AIRWAY BILL NO / DESTINATION / PIECES / WEIGHT / HAWB / ORIGIN + PRODUCT CODE), print footer. Measured drawer excluded. Vitest generateBarcodeAwbPdf. Not `accepted`.
- **Booking Confirmation Air truncation fix (2026-12-11):** Measured pin clipped blue title to `BOOKING CONFIRMA` and sliced Actual Consignment cell values. Fix: dedicated `generateBookingConfirmationAirPdf` matched to Fresa reference — cyan title `BOOKING CONFIRMATION - Shipment No - …`, paired left|right meta rows on light panel with vertical divider + right-aligned labels, cyan table headers (black text), underlined section/terms titles, two-line terms body, navy|orange|red footer, growing cells. Measured drawer excluded. Vitest generateBookingConfirmationAirPdf. Not `accepted`.
- **Cargo Manifest Air LC Jasper truncation fix (2026-12-11):** Measured pin clipped consolidator/shipper/notify into fixed cells. Fix: dedicated `generateCargoManifestAirLcJasperPdf` keeps sample UI (underlined title, DE-CONSOLIDATOR, MAWB|JOB row, NOTIFY PARTY / WT IN KGS columns) with growing meta/table cells + padding so text is not truncated. Page outer border + header letterhead/title box; MAWB|JOB as two cells so the vertical divider paints. Measured drawer excluded. Vitest generateCargoManifestAirLcJasperPdf. Not `accepted`.
- **Cargo Manifest Air Jasper dynamic face (2026-12-11):** Measured pin used a tiny logo (~54×40) and clipped shipper/consignee/goods in fixed slots. Fix: dedicated `generateCargoManifestAirJasperPdf` (portrait A4, larger logo ≤140×62, `AIR CARGO MANIFEST` title, Owner/POL/Consolidator/MAWB | Flight/POU/Delivery/Job meta grids, 7-col cargo table with dynamic row heights + totals, simple footer). Measured drawer excluded. Vitest generateCargoManifestAirJasperPdf. Not `accepted`.
- **Cargo Manifest Air House dynamic face (2026-12-11):** Measured pin truncated parties/meta and fixed goods cells. Fix: dedicated `generateCargoManifestAirHousePdf` (portrait A4, blue `AIR CARGO MANIFEST / HAWB NO` title, Shipper/Consignee | Delivery Agent/Notify, booking/routing meta grids with growing cells, goods table Pkgs/G.Weight/V.Weight, remarks/terms, navy|orange|red footer). Measured drawer excluded. Vitest generateCargoManifestAirHousePdf. Not `accepted`.
- **Cargo Manifest Format-2…21 removed from catalogue (2026-12-11):** Hide `CARGO_MANIFEST_REPORT_FORMAT_2`…`_21` via `shouldExposeCargoManifestReportFormatInCatalogue` (seaDocsExtra, otherReports, dashboard registry). Base `CARGO_MANIFEST_REPORT_FORMAT` and Import Cargo Manifest remain. Vitest cargoManifestReportFormatCatalog.
- **Rider Sheet Export Manifest dynamic face (2026-12-11):** Measured pin clipped company address and fixed container cells. Fix: dedicated `generateRiderSheetExportManifestPdf` (portrait A4, blue title with job no, meta fields, container table with dynamic row heights, page border, navy|orange|red footer). Measured drawer excluded. Vitest generateRiderSheetExportManifestPdf. Not `accepted`.
- **Import Cargo Manifest dynamic face (2026-12-11):** Measured pin sliced cargo rows across pages, clipped Shipper/Consignee/commodity, and left broken table borders. Fix: dedicated `generateImportCargoManifestPdf` (landscape, cyan title, meta grid, routing + container tables, cargo table with whole-row page breaks + dynamic heights, navy|orange|red footer). Measured drawer excluded. Vitest generateImportCargoManifestPdf. Not `accepted`.
- **Groupage Imports pin bypass harden (2026-12-11):** Measured pin still clipped parties/charges when aliases (`…_REPORT_20FORMAT`) or measured fall-through applied. Fix: alias match in `isFreightManifestGroupageImportsCode`, exclude dedicated freight faces from measured drawer, widen Parties/Charges columns, letterhead no logo/contact collide, container header+value strip with intact borders, larger cell padding/line-height. Not `accepted`.
- **Air Freight ATD Confirmation dynamic face (2026-12-11):** Measured pin wiped the cyan title (white branding rect) and clipped Client/Consignee/POD in fixed slots. Fix: dedicated `generateAirFreightAtdConfirmationPdf` (portrait A4, page border, full cyan title with shipment no, 2-col bordered grid with dynamic row heights, navy|orange|red footer). Vitest generateAirFreightAtdConfirmationPdf. Not `accepted`.
- **Shipment Freight Manifest dynamic face (2026-12-11):** Measured pin clipped Shipper/Consignee/Notify and collapsed marks/goods. Fix: dedicated `generateShipmentFreightManifestPdf` (landscape, page border, blue `FREIGHT MANIFEST / BL No` title, meta grid, 8-col cargo table with dynamic row heights, charges table Charge/Currency/FCY Amount, navy|orange|red footer). Vitest generateShipmentFreightManifestPdf. Not `accepted`.
- **Freight Manifest Groupage Imports LCL chrome (2026-12-11):** Page border box (navy), cyan|navy|orange|red header accent strip, orange-bordered title/table headers with cyan/red side caps, accent-bordered container strip, navy|orange|red colorful footer bar. Not `accepted`.
- **Freight Manifest Groupage Imports LCL dynamic face (2026-12-11):** Measured/pin redraw overlapped Shipper/Consignee and Charges cells with broken vertical borders. Fix: dedicated `generateFreightManifestGroupageImportsPdf` (landscape, blue title `FREIGHT MANIFEST / MBL No`, meta grid, container strip, 9-col table with dynamic row heights + Charges, continuation pages). Consolidation masters reuse house-job tableRows hydrate. Vitest generateFreightManifestGroupageImportsPdf. Not `accepted`.
- **Freight Manifest LCL Exports vs Fresa sample (2026-12-11):** Dynamic face aligned to pin: page outer border; letterhead logo + full company info (name/address/phone/email); grey FREIGHT MANIFEST title + grey table header fills; Delivery Agent | voyage meta | POR/POL/POD/POF with boxed Container No./Seal No.; table BL No.…Remarks; freight in Commodity; totals; Printed By/Date (Powered By KingFisher). Vitest generateFreightManifestLclExportsPdf. Not `accepted`.
- **Format-7 Simple Invoice Bill To empty + charge wipe eating totals (2026-12-10):** Live Format-7 from job/invoice: Bill To blank (pin splits `Bill T`+`o` so `Bill\s*To` never matched; demo dropped with no restamp); charge footer missed glyph-split `erms`/`Sub T`/`Dirham…` and fell back to `headerY-220`, wiping amount-in-words + subtotal; Qty matched Unit column so description ran into Currency. Fix: `stampInvoiceFormat7PartyBlock`; charge footer includes Dirham/Sub T/erms + last pin charge Y; Unit≠Qty; `descRightEdge` at Unit; Format-7 totals restamp; Bill T sample wipe. Vitest Format-7 + Format-3/9. Not `accepted`.
- **Invoice charges compact + cargo columns + value clip (2026-12-10):** Summary Invoice (Format-3) and peers: empty pin charge rows stayed after wipe because grid was restroked full-height; container Pcs/Weight landed wrong when Weight/Volume headers were glyph-split; cargo wipe `band.bottom-28` ate Remarks; meta values could mid-word clip via `drawSafeText` boxWidth after wrap. Fix: restroke charge grid only for used live rows; cargo columns from pin values + split W/V headers; multi-container tight leading with Remarks restamp; min wipeW 72 + no post-wrap boxWidth slice; Vessel/Flight split-label match. Vitest Format-3 compact + Format-3/9. Not `accepted`.
- **Format-9 USA missing meta / truncated PARTICULARS / title box / Consignee (2026-12-09):** Standard Invoice USA (and peers with numbered labels) left Booking/BL/HBL/Carrier/Vessel/ETD/ports empty because `stampInvoiceLabeledValue` required `^Place of Receipt` and missed `11.Place of Receipt`; charge wipe stopped above Total so pin `756.16` survived under live Ocean Freight; title wipe nicked the INVOICE hairline box; Consignee wrapped into Terms of Freight. Fix: optional `\d+.` label match for all invoice stamps; Booking/BL/HBL/File/Carrier/Origin Vessel/Final Dest/Voyage/ETD/ETA/Terms stamps + `bookingNo`/`voyageNo` from job; wipe through Total + restamp live total + restroke charge grid; title wipe inside hairlines + restroke; Consignee floor pad + more wrap rows. Vitest Format-9 job-bound + Format-3 + jobFields. Not `accepted`.
- **Job → Reports /dashboard live formats + Edit values (2026-12-09):** Job Reports dashboard dropped `families` on format open/Back (unfiltered list); quotation family omitted; AN/DO/HAWB/HBL had hydrate but no Edit values. Fix: `catalogFamiliesForJobType` includes quotation; default job families when bare `job_id`; `reportContextQuery` keeps families/context/layouts/return_to; format Back restores filter; AN/DO/HAWB use `useCatalogFormatLayoutPdf` + Edit values; HBL Edit values + regenerate. Vitest dashboard href + families. Not `accepted`.
- **Invoice Formats from job/invoice — typography/tables/Edit values (2026-12-09):** All measured invoice formats: left-column wipe soft-cap truncated values; charge headers missed Description of Charges / bilingual Charge Description / Unit Price / Rate Per Unit; cargo missed Container Number / Gross Weight; Currency stamp hit charge header; Edit values ignored Amount when Rate set, sent POL name as port_code, could not remove lines, under-documented backend gaps. Fix: page-rest wipeW; broader charge/cargo header+column matchers; topmost label pick; POL/POD/Vendor/Purchase Invoice No stamps; cargo wipe when empty; Amount→unit_price when rate unchanged; removeLine; port names only; panel backend gap copy. Vitest Format-3/9 + saveFormatEditValues (8). Not `accepted`.
- **Invoice Format-9 USA header/charges/Consignee + cross-format (2026-12-09):** PdfReadyModal Standard Invoice USA: logo wipe nicked header top rule; Consignee/Notify spilled into Tracking (nextLabelX missed Tracking; wipeW 260); PARTICULARS table never restamped (`Charges` header only) so pin DELIVERY ORDER/THC stayed and job charges never painted; description-only invoice stubs blocked `listJobCharges`. Fix: fit-only header top hairline (Formats 4/8/9/10/12/13); nextLabelX/floor include Tracking/PARTICULARS/Description; Format-9 left party cap @301; PARTICULARS + QUANTITY + AMOUNT IN USD charge band; `hasPricedLines` for job charge hydrate; Shipper/Bill To + packages stamp; expand demo leftover skip (TEMU/NORTHERN/…). Vitest Format-9 job-bound. Not `accepted`.
- **Invoice Formats Shipper/BOE/charges/multi-container (2026-12-09):** PdfReadyModal Format-3 from invoice: Shipper soft-capped on right column, pin BOE `...` left, charges jammed under header, multi containers on one line, thin job GET left ports blank. Fix: right-column wipe always uses page rest (ignore same-row chip clip); skip/clear BOE/IGM ellipsis stubs (`clearWhenEmpty` wipe); charge `firstRowY` capped under header band; cargo stacks one container/line with tight leading + limited band expand; customs_refs enrich accepts boe_no/entry_number/igm variants. Vitest Format-3 job-bound values (pass). Not `accepted`.
- **Invoice→Formats typography / tables / Edit values (2026-12-09):** From-invoice Formats wiped through Charges/Container headers (value wipeFloor dipped below next-row labels) and uncapped wipeW erased right-hand columns — broken typography, truncated labels, empty-looking tables. Fix: never wipe below next label/Charges/Container; soft-cap wipeW; charge/cargo band top inset under headers; Edit values creates invoice lines via `addLine`, derives unit_price from Amount, surfaces **backend gaps** (Invoice No, Job No, Notify display name, job-less shipping fields, new job charges without charge_code_id). Not `accepted`.
- **Format value truncation + Edit values save-back (2026-12-09):** Job/invoice format PDFs still mid-word clipped long Shipper/Consignee when wipe width was hard-capped; header Date slots needed live `invoiceDate`; missing fields had no in-viewer path to correct the open record. Fix: `stampInvoiceLabeledValue` wipeW = next same-row label or page edge + wrap/shrink to ~5.5pt; stamp Invoice Date / Date / Due Date from live data; **Edit values** on `CatalogFormatPdfViewerShell` (when `job_id`/`invoice_id`) → `saveFormatEditValues` PATCHes invoice (`invoiceService.update` + lines) and/or job (`patchShowAll` + sea FCL/LCL place/vessel + charge update) then regenerates. Invoice/job numbers and Notify names are display-only where the API has no field. Vitest Format-3 long-party/date/charges + `saveFormatEditValues.test.ts`. Not `accepted`.
- **Invoice charges/container tables + colon values (2026-12-09):** Job→invoice Formats (esp. Format-3) showed broken charge/container typography (rate+amount double-stamped on one Amount col; cargo used hardcoded X) and Shipper/Consignee/meta not next to embedded `Label :` colons / truncated. Fix: rate only when Rate or Amount/Qty exists; amount right-aligned to pin edge; cargo columns from headers; value origin after embedded `:` / pin sample; wider column wipe. Vitest Format-3 tables+colon (5). Not `accepted`.
- **Invoice title white patch + currency-as-number (2026-12-09):** Job→Formats (Format-3 and peers) showed a white/grey box on the blue TAX INVOICE bar (`paintTitleBands` grey fill + white `wipeBox` restamp) and sometimes stamped `AED`/`USD` as the document number. Fix: skip grey title-band paint when a blue pin bar exists; restamp title on blue fill with white ink; reject 3-letter currency codes as invoice no. (fall back to job no.). Vitest Format-3 job-title (4). Not `accepted`.
- **Job → invoice formats layout (no truncate/overlap) (2026-12-09):** Selecting any invoice format from a job jammed `POL → POD · commodity` into Bill To/Shipper and hard-capped Consignee/meta wrap so values clipped or collided with the next row. Fix: job hydrate leaves Bill To name-only; invoice face build drops route-like addresses and does not copy Bill To into Shipper; `stampInvoiceLabeledValue` sizes wrap from column floor + slight shrink on single-row meta; Format-5 Shipper/Consignee stay one line. Vitest Format-5 job-bound + wrap + jobFields (8). Not `accepted`.
- **Job → Reports formats hydrate live job data (2026-12-09):** From Job → Reports, formats opened with `job_id` but under-mapped nested ports/parties/sea places, marks, freight/incoterms, flight, MBL/container, and did not force `entityBound` on HBL/HAWB/Arrival/DO AutoPdfs. Fix: expand `jobRecordToFormatPdfData` + cargo/display-name enrich in `enrichPdfDataFromJobId`; force `entityBound` in family AutoPdfs; `wrapTextToWidth` / HBL party stamp fit column width (no hard-cut spill). Vitest jobFields + invoiceMerge + entityBound + Format-29 job fields (8). Not `accepted`.
- **Invoice Formats responsive stamp (no truncate/overlap) (2026-12-08):** From invoice/job Formats, meta values hard-cut at 55 chars and could spill; job deep-links did not force `entityBound`. Fix: `stampInvoiceLabeledValue` wraps meta (2–3 lines) to column `wipeW` with floor above next label/footer; force `entityBound` for `job_id` as well as `invoice_id`; clamp wipes out of letterhead/footer. Scope: Invoice Formats 1–21 + FG/proforma/purchase. Vitest Format-5 long meta + entityBound helper. Not `accepted`.
- **Finance → invoice → all formats: live data only, no pin dummy (2026-12-07):** From-invoice Formats still left pin meta (NHAVA SHEVA / NORTHERN GENERAL / INV1800564 title / TEMU cargo / THC charges) on measured faces when live fields were empty or not in the sample-skip set. Fix: expand `collectInvoiceSampleValueRuns` to full meta grid; charge wipe+restamp for all `INVOICE_/PURCHASE_/PROFORMA_/FG_INVOICE_` codes; skip+restamp bound title; wipe cargo demo band; force `entityBound` in `useCatalogFormatLayoutPdf` when `invoice_id` present. Vitest Format-3. Not `accepted`.
- **Invoice Formats-from-invoice prefer measured chrome over invoice-v2 (2026-12-07):** Selecting Format-3 (and other measured invoice codes) from an open invoice opened approximate pdfmake `InvoiceV2Preview` (no logo, stripped rules, empty AED charge rows) instead of the pin-styled measured face. Fix: skip `InvoiceV2Preview` when `measuredNative` / `referenceAccurate`; keep `CatalogFormatAutoOpen` / `InvoiceFormatAutoPdf` measured path; extend charge restamp to Format-3/21. Vitest Format-3 logo+charges. Not `accepted`.
- **Invoice formats live data + charges + responsive stamp (2026-12-07):** From-invoice Generate left meta (Due/Shipment/POR/POD/Vessel/ETD/ETA/Currency/…) blank on measured faces and never restamped Charges — pin FREIGHT/TERMINAL leftovers stayed; resolve under-filled vessel/ports from job display names. Fix: enrich `jobRecordToFormatPdfData` (vessel/voyage/port names); protect invoice lines/currency in merge + format-payload; map invoice meta/`lines` into measured `faceData`; expand `stampInvoiceLabeledValue` meta set; shared `stampInvoiceMeasuredCharges` (skip pin charge band when entityBound + wipe + wrapped desc). Format-1 stays `referenceAccurate`. Vitest resolve merge + Format-5 charges. Not `accepted`.
- **Tax Invoice Format-1 letterhead / charges / bank Address (2026-12-07):** From-invoice Generate (`referenceAccurate`) overlapped company + full address on one band, spilled long charge descriptions into SAC/Qty, and left Bank Details → Address blank. Fix: `invoiceIndiaLetterhead` pin stack @811.7/800.4→782.3 (hub/phone/email); `wrapStackLines` charge desc inside Charges col; Ex.Rate/FCY cols; `bankAddress` from org hub when bank present. Vitest referenceAccurate. Not `accepted`.
- **Arrival Notice Format-5 Sea vs Fresa pin (2026-12-07):** Generate used generic measured overlay (demo parties/charges, glyph-split title, missing cheque term, Fresa footer). Fix: `arrivalNoticeFormat5SeaReference` + `referenceAccurate` route; bold labels; wrap Client/Shipper/Consignee/Notify/Forwarder; meta/cargo/charges restamp; full 6 terms (org cheque); white User/date/Powered by KingFisher Wings on colorful footer. Vitest referenceAccurate. Not `accepted`.
- **Arrival Notice Format-4 USA vs Fresa pin (2026-12-07):** Same class as Format-3 — dense USA grid with broken measured overlays. Fix: `arrivalNoticeFormat4UsaReference` + `referenceAccurate` route for `ARRIVAL_NOTICE_REPORT_FORMAT_4_ARRIVAL_NOTICE_USA`; bold pin labels; goods/packages + Particulars/Charges; full terms + Printed Date / Powered By. Vitest referenceAccurate. Not `accepted`.
- **Arrival Notice Format-3 USA vs Fresa pin (2026-12-07):** Measured face existed but Generate used the generic measured drawer, which broke dense inner boxes and misplaced field overlays. Fix: route `ARRIVAL_NOTICE_REPORT_FORMAT_3_ARRIVAL_NOTICE_USA` through `generateReferenceAccuratePdf`; preserve pin geometry; add USA field mapper for TO/BROKER/right-side meta, cargo totals, amount-only charges, and terms; bold labels from pin. Vitest `referenceAccurate.test.ts`. Not `accepted`.
- **Arrival Notice Format-2 Jasper vs Fresa pin (2026-12-07):** Was template-v2 / DEV invoice-v2 (no measured face). Fix: promote Format-2 pin into `measuredFaces`; `arrivalNoticeFormat2JasperReference` + `referenceAccurate` route; bold labels; wrap parties; ETD/ETA split; Service Type / Item / CFS; Seal cargo cols; 7 charge cols; barcode @354×167. Vitest referenceAccurate. Not `accepted`.
- **Arrival Notice Format-1 Jasper vs Fresa pin (2026-12-07):** Generate uses `generateReferenceAccuratePdf` (not JSON shell). Gaps vs pin: labels Helvetica regular (face bold=0), party/charge truncation, logo box 552×77, incomplete charge columns, black barcode hole. Fix: `arrivalHeadingBold`; `wrapStackLines` parties/ports; 7 charge cols; pin logo 78×40 + right letterhead; barcode white wipe; fields for destination/freight/marks/cargo totals/signature. Vitest layout + referenceAccurate. Not `accepted`.
- **Arrival Information PDF ready modal white bg (2026-12-07):** PdfReadyModal content showed blue-grey wash (soft cyan title + `#EBF0F4` panel). Fix: Modal/PdfViewerModal `bg-white`; Arrival Information themes `panel`/`fill` white; solid navy title + primary table header; renderer force white fills for arrival shells. Not `accepted`.
- **FG ARRIVAL INFORMATION RPM REF 871 truncation (2026-12-07):** Measured/HTML face clipped description row, Gross Weight `18000 K`, cramped labels. Fix: HTML shell for `FG_ARRIVAL_INFORMATION` + `…_RPM_REF_871`; pin-871 field/table demo; ink meta; cargo table fixed cols + wrap/`overflow:visible`; full `18000 KGS`. Not `accepted`.
- **ARRIVAL_INFORMATION / RPM REF 839 + CONFIRMATION RPM REF 152 (2026-12-07):** Measured faces shredded titles. Fix: HTML shells for 152/839; 2×2 parties; ink meta; skip measured; KF navy. Not `accepted`.
- **ARRIVAL_CONFIRMATION → pin format1_rpm_ref_732 (2026-12-07):** Catalogue "Arrival Confirmation Report Format" matched to `arrival_confirmation_format1_rpm_ref_732.pdf`. Fix: HTML shell; 732 blocks/demo; ink meta table; page border. Format-1 / RPM 152 on pin 152 letter shell. Not `accepted`.
- **ARRIVAL_CONFIRMATION_FORMAT_1 / RPM REF 732 → pin 152 (2026-12-07):** User compared generated Format1 RPM REF 732 (shredded measured face) to `arrival_confirmation_rpm_ref_152.pdf` (no Shipper/Consignee). Fix: skip measured; HTML shell matching 152; alias RPM REF → Format-1; logo data-URL; page border + inner pad in preview PDF. Not `accepted`.
- **FCL_QUOTATION_REPORT_FORMAT header/footer/title (2026-12-05):** Catalogue `OtherReportsFormatAutoPdf` was hitting `generateOfficialMeasuredPdf` because FCL sits in `measuredFaces`, so pin `<h3>FCL QUOTATION</h3>` leaked as a duplicate title, logo sat wrong, and the colorful footer User/date/Powered slots stayed empty/Fresa. Fix: route `isReferenceAccuratePdfCode` **before** the measured drawer in `generateCatalogLayoutPdf`; FCL letterhead uses pin top-right company (ignore mis-captured title in `addressLines`); skip raw HTML face texts; stamp footer User/printed/Powered by KingFisher Wings; UI JSON/factory → cyan soft `docTitle` + `colorfulFooter` bar + Thanks/Sales signatures. Vitest `referenceAccurate.test.ts` (catalogue FCL route). Not `accepted`.
- **FCL Quotation Generate truncation (2026-12-05):** PdfReadyModal showed clipped org letterhead, incomplete intro/`FCL QUOTATION` context, and unreadable footer. Cause: left-aligned address past page edge; LABELS Set missed full thanking/terms pin lines; footer chrome drawn black on navy/orange/red. Fix: right-align + shrink letterhead (`align:'right'` in `drawPlaced`); prefix-match long labels + complete intro; white footer `User :` / date / Powered by. Vitest long-org letterhead case. Not `accepted`.
- **AIR_QUOTATION_REPORT_FORMAT header/footer (2026-12-05):** Generate panel truncated org letterhead (broken brandingSlots width 52.7 + glyph crumbs) and footer looked broken — pin title/footer fills are split cyan/color strips with **black middles skipped** by `drawReferenceForm`. Fix: reference-accurate Air Quotation path (route before measured); solid `chromeRects` for title band + navy|orange|red footer; restamp centered `AIR QUOTATION - {no}` + white footer; right-aligned letterhead. UI JSON soft title + footer bar. Vitest catalogue Air case. Not `accepted`.
- **Air Quotation padding / logo / dynamic charges (2026-12-05):** Catalogue modal content sat flush to the outer rule, logo often missing, charges grid fixed to pin rows. Fix: ~22pt inner pad; logo box top-left + `resolveCommercialPdfLogoUrl` fallback on reference-accurate generate; charges table chrome/rows sized from `data.lines` (row height shrinks as count grows); terms/thanks flow below. Vitest multi-line Air charges. Not `accepted`.
- **Air Quotation catalogue browse polish (2026-12-07):** Unbound Other Reports open showed empty charges + weak inset. Fix: PAD 28 inside outer frame; left logo @28×784.7; catalogue demo charge rows when `!entityBound && !lines`; `AIR_QUOTATION_WITH_AIRLINE` on same reference-accurate chrome. Vitest browse seed case. Not `accepted`.
- **Air Quotation outer border + dynamic logo (2026-12-05):** Generate PDF frame looked broken — pin outer Vs are gapped mid-page and skip logic dropped fragments. Fix: stroke a full outer box (13.1×49.2→572.9×829.1); skip pin edge fragments; logo loader absolutizes URLs, sniffs PNG/JPEG magic, tries org then commercial fallback, centers in header box. Vitest embeds `/Subtype /Image`. Not `accepted`.
- **AR_JOB_NOT_INVOICE_REPORT_FORMAT header/footer (2026-12-04):** PdfViewerModal showed tiny Phone/Email strip, empty blue `summaryHero` left panel, duplicate title, and disclaimer separated from the colorful footer by a large white spacer. Fix: drop `summaryHero`/`agingSummary`; letterhead `companyHeader` + `docTitle` + `fieldGrid` + letter/table/signatures; `colorfulFooter` variant `bar`; move disclaimer into the footer stack (above User/Date/Powered bar); harden `companyHeader`/`summaryHero` html2canvas-safe layout. JSON + generated synced. Not `accepted`.
- **AR Job Not Invoice footer text garbled (2026-12-04):** Colorful bar showed colon-shredded glyphs (`K:n:F:e:r`, `03:D:c:2:2:6…`) — html2canvas 1.x + flex/ellipsis + 8pt white-on-orange/red. Fix: `InvoiceUserFooter` bar → 3-cell table, Arial 9pt, `letterSpacing:0`, no overflow ellipsis; preview PDF `onclone` forces Arial/zero tracking; footer capture height padded. Not `accepted`.
- **Debit Note Report Format-1…10 catalogue face (2026-12-04):** Dashboard items had no Fresa pin (`codes-without-reference`); JSON shells used quotation-style blocks + empty `summaryHero` / collapsed letterhead. Fix: `generateDebitNoteReportFormatPdf` routes formats through classic `generateInvoicePdf` commercial-note face (DEBIT NOTE / STATEMENT OF CHARGES) with live org logo + company header/footer; Format-2+ badge `FORMAT-N`; JSON fallback drops summaryHero, DN- demo numbers, footer `bar`. Vitest `generateDebitNoteReportFormatPdf.test.ts`. Not `accepted` (no Fresa pin to six-layer).
- **Debit Note Formats 2–10 hidden (2026-12-04):** All ten shared one classic face. Catalogue/dashboard now list only `DEBIT_NOTE_REPORT_FORMAT_1` via `shouldExposeDebitNoteReportFormatInCatalogue` (commercial-extra catalog + `listAllRegisteredFormatCatalogEntries`). Codes 2–10 still generate if deep-linked. Not `accepted`.
- **FG Invoice Formats 2–8 (dashboard 31–39) pin letterhead/footer (2026-12-04):** `FG_INVOICE_FORMAT2/3/4/5/7/8` shared Format-14 image letterhead but had empty `addressLines`, wrong party-cell `companyWipes`, and were excluded from `isInvoiceFace` — so org logo/company/address did not stamp and Fresa leftovers stayed. Fix: extend `normalizeInvoiceFormat14BrandingSlots` for FG 2/3/4/5/7/8 (right letterhead + For-sig or Format-7 name-only); `normalizeFgInvoiceFormat6BrandingSlots` for Format-6 (Format-1 stack + FOR @383.3,131.7); route `FG_INVOICE_*` through invoice-face leftover/party/footer paths. Vitest `fgInvoiceFormatsGenerate.test.ts` (7). Not `accepted`.
- **FG Invoice Formats 1 + 9 (dashboard 30 + 40) (2026-12-05):** Completes Accounts Invoice S.No 30–40. Format1 = Format-14 letterhead + `For {org}` @429.6,46.4; Format9 = letterhead-only (no For chip). Same invoice-face leftover/party/footer routing. Vitest `fgInvoiceFormatsGenerate.test.ts` covers 1–9. Not `accepted`.
- **MAWB Draft Report Format-2…16 hidden (2026-12-05):** Other Reports S.No ~95–109 were duplicate MAWB draft faces. Catalogue/dashboard now list only `MAWB_DRAFT_REPORT_FORMAT` via `shouldExposeMawbDraftReportFormatInCatalogue` (sea-docs-extra + other-reports + `listAllRegisteredFormatCatalogEntries`). Codes 2–16 still generate if deep-linked. Vitest `mawbDraftReportFormatCatalog.test.ts`. Not `accepted`.
- **Proforma Invoice Report Format-2…17 hidden (2026-12-05):** Accounts Invoice S.No ~95–110 were duplicate proforma faces. Catalogue/dashboard now list only `PROFORMA_INVOICE_REPORT_FORMAT_1_…` via `shouldExposeProformaInvoiceReportFormatInCatalogue` (commercial-extra catalog + `listAllRegisteredFormatCatalogEntries`). Codes 2–17 still generate if deep-linked. Vitest `proformaInvoiceReportFormatCatalog.test.ts`. Not `accepted`.
- **Invoice Formats S.No 30–94 catch-all letterhead (2026-12-05):** ~51 FG RPM portraits shared Format-14 image letterhead with empty `addressLines`; Land Freight / Outstanding / Proforma RPM had clipped company width (~54). Fix: `isFgRpmMeasuredInvoiceCode` + `normalizeFgRpmInvoiceEmptyLetterheadSlots` (rebuild crumbs + letterhead-only wipes), `normalizeFgRpmInvoiceFormat1StackSlots`, `normalizeFgTaxInvoiceIndiaFormat5BrandingSlots`, Format-2 normalizer for rotate-90 India tax FG twins; invoice-face / Fmt14 line routing for FG_STANDARD/SIMPLE/TAX/KSA/OVERSEAS + land-freight. Vitest `fgRpmInvoice30to94Generate.test.ts` + prior FG 1–9 suite (12). Not `accepted`.
- **Report Dashboard Invoice Formats 28+ vs Fresa leftover sequence (2026-12-04):** Invoice Formats band on `/reports/dashboard` listed `INVOICE_REPORT_FORMAT_22+` (Singapore / Land Freight / Arabic / … — renumbered Fresa Jasper leftovers) plus `LEFTOVER_INVOICE_*` (name matched `/INVOICE/`) in the same band, so S.No from ~28 onward tracked https://fresatechnologies.com/sample-report-formats/ leftover invoice list. Fix: `fresaCatalogBandForTemplate` routes `LEFTOVER_*` → Additional Formats; only official Format-1…21 stay in Invoice Formats; `INVOICE_REPORT_FORMAT_22+` park in leftover. `InvoiceFormatBrowseStrip` filters `<=21`. Helpers `OFFICIAL_INVOICE_FORMAT_MAX` / `isOfficialInvoiceReportFormat*`. Vitest `fresaCatalogBand.test.ts`. Codes kept registered (not deleted). Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_128 pin fidelity (2026-12-02):** Pin `fg_hbl_format128_rpm_ref_1257.pdf` (BILL OF LADING FOR OCEAN TRANSPORT OR MULTIMODAL TRANSPORT, **595×842×1**, small logo IMG @22×793 58×28, black 0.5pt rules, no outer page Vs). Vector measured face — **no PNG underlay**. Defects vs measured slots: company @353,812 + addressLines on B/L No. / Booking No. chips; invented Printed By; pin "FRESA DEMO INDIA PVT LTD AS AGENT FOR THE CARRIER" @305,29.8; parties/routing/cargo/container-row/MOVE TYPE/freight payable/originals/date/container count are demo. Fix: new `hblDraftFormat128/` module (types, `strokeHblDraftFormat128SectionGrid` from pin line list, bound chrome + `stampHblDraftFormat128BlValue`), `normalizeHblDraftFormat128BrandingSlots` (logo @22×793 58×28, org company @302,722 + hub/TEL/EMAIL @712/702/692/682 under empty Delivery Agent label, x≥301, y≥650, signatureBy null, issuer null, empty footer), generateOfficialMeasuredPdf hooks mirrored from Formats 66/120/127 (title glyph keep y≥780, ocean-blanket exclusion, agent wipe floor 650, pin demo glyph skip when bound, parties via bound chrome, logo clear, late grid + BL/Booking restamp, "Collect" header kept), bound chrome stamps `{org} AS AGENT FOR THE CARRIER` (no For/By, no Fresa). Blank when bound and no data: CREATED, originals, date of issue, container count (derived from live container no. only). Vitest `hblDraftFormat128Generate.test.ts` → `reports/qa/fresa-multi-format/hbl-format128-1257/GENERATED.pdf`. **Not `accepted`** (no six-layer harness run, no sign-off).
- **HBL_DRAFT_REPORT_FORMAT_127 IFE For + Delivery Agent margin (2026-12-02):** FOR wipe @y90 missed pin IFE line ~y127–136; Delivery Agent restamp @x32 sat outside green box. Fix: FOR wipe @298×124 248×16; signatureBy @310,130 company-name only; stop Delivery Agent restamp (underlay label inside cell). Vitest Format-127. Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_127 double left + open MTD chips (2026-12-02):** Full outer restroke @20.5 invented a second left border (pin grid starts ~46); letterhead/BL/logo wipes erased MTD/Ref H 722.5–768 + right V. Fix: no left invent; tighten wipes under H 722.5 / left of V 536; restore chip band + right outer only. Vitest Format-127. Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_127 signature = company name only (2026-12-02):** Right of Delivery Agent stamped `For ${company}` in black; product wants org name only in green. Fix: Format-127 name-only signatureBy + `#029141` ink; keep Authorised Signatory on underlay. Vitest Format-127. Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_127 right green collapsed (2026-12-02):** Letterhead/BL/For wipes (width to ~571) erased pin green outer V ~547.8; routing baselines sat on cell floors → truncated look. Fix: clamp wipes/slots to ≤546; late `strokeHblDraftFormat127SectionGrid` restores green outer only; raise routing baselines. Vitest Format-127. Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_127 black page box + cut green (2026-12-02):** `strokeOuterFrame` drew black page box (pin has none); full-page PNG squeezed into inset FORM_BG cut green rules. Fix: skip outer-frame stroke for 127; paint underlay full-bleed 595×842. Vitest Format-127. Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_127 black grid removed (2026-12-02):** Late `strokeHblDraftFormat127SectionGrid` invented black H/V over pin green underlay. Made no-op — green borders stay underlay-only. Vitest Format-127. Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_127 pin fidelity (2026-12-02):** Pin `fg_hbl_format127_rpm_ref_1251.pdf` (MULTI-MODAL / Jasper 127, **595×842×2**, full-page form_background @20×20 554×802 — labels/borders/OHCL+IFE baked in raster; extractable texts are demo values only). Defects: floating demo text without underlay; measured company on CREATED/MTD; invented Printed By. Fix: Format-118-class PNG underlay + letterhead/For wipe; `normalizeHblDraftFormat127BrandingSlots` (logo @355×680, company @310,665 green, contact ≥600/<655 x≥301, signatureBy For @310,112, empty footer); skip pin glyphs; bound chrome parties/routing/cargo/MTD/Ref; late BlValue (no black grid restroke). Vitest `hblDraftFormat127Generate.test.ts`. Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_122 routing labels + page-2 annexure (2026-12-02):** User: Vessel/Voyage/POL/… field text truncated; page-2 table empty. Cause: routing value wipes overlapped label baselines @548/520; Format-122 skips all pin glyphs and pageIndex>0 early-return left ANNEXURE unstamped. Fix: raise labels to 552/525, putRouting wipe under labelCeiling, column-fit maxW + minSize 4; `stampHblDraftFormat122Annexure` on page index 1 (title/headers/live row). Vitest Format-122. Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_122 AGENT DETAILS + BL left border (2026-12-02):** User PdfReadyModal: AGENT DETAILS collapsed + Bill/Lading Number left border missing. Cause: vector rebuild drew AGENT label as blue-on-white (no chip fill); `BL_WIPE` @x=300 erased party|agent V 300 after late nick-restore. Fix: `FORMAT_122_AGENT_DETAILS_BAR` fill + white label; late `paintHblDraftFormat122AgentDetailsBar`; contact hub/TEL/EMAIL @672/660/648 below bar; `BL_WIPE` inset to x=301 + restroke V 300 through chip band after BlValue. Vitest Format-122. Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_122 catalog empty fix (2026-12-02):** Vector rebuild left unbound catalog preview empty (`entityBound` early-return). Stamp pin rpm_ref_1221 sample (parties/routing/cargo/BL/Originals) when `!entityBound`; live record when bound. Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_122 vector page-1 rebuild (2026-12-02):** Demo form_background PNG caused persistent Generate-panel overlap despite band wipes. Abandoned page-1 PNG; rebuild as vector blue grid + `stampHblDraftFormat122StaticLabels` then live stamps only (Format 120 pattern). Late nick-restore uses `{ fills: false }` so blue bars do not cover title labels. Pages 2–3 unchanged. Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_122 underlay overlap (2026-12-02 follow-up 2):** Still overlapped after band wipes — pin cargo underlay itself is messy + label restamps stacked on raster. Fix: full `CARGO_BODY_WIPE` (333→491) + `DESC_GOODS_WIPE` + `BL_CHIP_BAND`; legal band wipe without Place-and-date restamp; AGENT/Authorised wipe-then-stamp-once; kind column no longer duplicates container (marks owns container/seal). Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_122 underlay overlap (2026-12-02 follow-up):** User PdfReadyModal showed live stamps overlapping baked form_background demo (same class as Format 118). Root cause: underlay PNG still had pin DEMO-SHIPPER / DEMO STEEL / CAP SAN JUAN / NSAJED / Promise logo; BoundChrome slot wipes were too small; company double-stamped @320,710 (applyBranding + post-logo restamp); full section restroke doubled blue lines. Fix: large value-cell band wipes in `stampHblDraftFormat122BoundChrome` (Shipper 790→720 / Consignee 720→645 / Notify 645→560 / routing+port rows / cargo+marks+DESC / freight) before restamp; BL/Originals wipe-only in BoundChrome + single late BlValue; expand `FORMAT_122_LETTERHEAD_WIPE` (698×70) to clear Promise mark; skip FORMAT_122 post-logo company restamp; legal clip wipe already in LegalClause; section grid → light nick-restore only (th 0.3, no full outer frame pile-on). Vitest: single Zayan @320,710; no DEMO-SHIPPER/NSAJED/CAP SAN JUAN/NHAVA/JEDDAH extractable; parties/routing/cargo present (3 passed + brandingChrome FORMAT_122). brandingSlots paren depth 0. Not `accepted`. Remaining: Arial vs Arimo; page-2/3 unbound; no pixel harness; nick-restore vs full pin constructPath. Formats 120–70 intact.
- **HBL_DRAFT_REPORT_FORMAT_122 pin fidelity (2026-12-02):** Pin `fg_hbl_format122_rpm_ref_1221.pdf` (BILL OF LADING / Jasper 122, **595×842×3** page-1+3 **full-page form_background** @20×41.92 554×780.08 — labels/borders baked in raster; extractable texts are demo values only; page-2 annexure table vector; page-3 terms form_background). Pin chrome: Promise Shipping logo+company mid-right below BL/Originals chips / above AGENT DETAILS bar (~380×725), BL @302,766.4 / Originals @475.8,766.4, AGENT DETAILS **empty on pin**, Received legal mid-right **blue** @~255→135, Signed as Agents / Authorised Signatory — **no For/By org**, **no Printed By**, **pin HAS outer V 20/575** (form edge), cargo header top H ~505, section ink **pin blue RGB(2,110,175)** + DESCRIPTION sub-grid black constructPath H 332/317/300.5/280. Defects vs measured slots: invented Printed By risk; parties still pin demo (DEMO-SHIPPER / DEMO STEEL); Notify blank without y0 guard; routing/cargo pin leftovers (CAP SAN JUAN / NHAVA / JEDDAH / GENERAL CARGO); Promise letterhead baked in underlay. Fix: paint form underlay then wipe Promise letterhead + AGENT DETAILS before branding; `normalizeHblDraftFormat122BrandingSlots` (pin logo @380×725 130×48, company under logo @320,710 blue `#026EAF`, AGENT DETAILS hub/TEL/EMAIL @310,680 contact ≥560/<688 x≥301 — issuer null, signatureBy null, empty footer); **exclude FORMAT_122 from ensureReportBrandingChrome empty-footer invent**; exclude ocean blanket; skip all pin face glyphs (underlay owns labels); hub+TEL/EMAIL separate baselines + baseline-gap; parties + routing + cargo restamp in `stampHblDraftFormat122BoundChrome` (incl. pol/pod/vesselFlight/commodity/measurement/incoterm/containerNo/sealNo/marks + notify y0 guard + numberOfBls Originals — Mode≠PREPAID, Place of Delivery maxW, GW 3 decimals); `stampHblDraftFormat122LegalClause` Received wrap in pin blue (above Signed/Authorised — do not white-wipe Place/Signed/Authorised); BL/Originals restamp after section restroke (page-loop `data` only); pin-faithful section-grid restroke **including** outer V 20/575 + cargo H 505 + blue section ink + black DESCRIPTION grid. Vitest `hblDraftFormat122Generate.test.ts` + brandingChrome FORMAT_122 (65 passed with suite). brandingSlots paren depth 0. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; form underlay still ships Promise-free raster labels (not a vector redraw); page-2 annexure / page-3 terms unmodified (no live binding); Co.Reg under logo wiped without live reg restamp; pin letterhead was centered (we left-align live org); freight Prepaid/Collect micro-geometry; section-grid H/V are PNG-estimated not constructPath (except DESCRIPTION); no pixel raster harness. Formats 120/118/117/116/114/109/107/102/101/100/99/97/96/95/92/90/89/88/87/86/85/84/83/77/75/72/70 left intact.
- **HBL_DRAFT_REPORT_FORMAT_120 pin fidelity (2026-12-02):** Pin `fg_hbl_format120_rpm_ref_1211.pdf` (BILL OF LADING / Jasper 120, **595×934×1**, logo @20×854 124.29×60 top-left above EXPORTER/SHIPPER, Booking/BL chips @303/442×830.5 + bottom B/L NO @472,34.7, DESTINATION AGENT / EXPORT INSTRCTION @301,706.5 **empty on pin**, accepting legal RIGHT @306,227.5→171.2 + export-admin band @274→243, By @306,107.8 + Caribbean Cargo @305.8,92.5 — **no Printed By**, **pin has NO full outer Vs** (short band Vs only), cargo header top H 548.5). Defects vs measured slots: branding sat on BILL OF LADING title @408.5,859.1; invented Printed By risk; parties still pin demo (DEMO-SHIPPER / DEMO STEEL); Notify blank without y0 guard; routing/cargo pin leftovers (CAP SAN JUAN / NHAVA / JEDDAH / TTNU / GENERAL CARGO / Caribbean); section borders nicked by wipes. Fix: `normalizeHblDraftFormat120BrandingSlots` (pin logo, DESTINATION AGENT @303,694 contact ≥620/<702 x≥301 — issuer null so org is NOT restamped under logo/title, signatureBy name-only @306,92.5, empty footer); **exclude FORMAT_120 from ensureReportBrandingChrome empty-footer invent**; exclude ocean blanket; agent wipe clamp x≥301 floor ≥620; hub+TEL/EMAIL separate baselines + baseline-gap (hub @683 vs company @694); EXPORTER/CONSIGNED TO/NOTIFY floors 788/718/650 + empty-Notify sample guard (ignore routing under H 646.5); `stampHblDraftFormat120BoundChrome` DESTINATION AGENT + Booking + routing + cargo (Mode≠PREPAID, Place of Delivery maxW, GW 3 decimals, container/seal) — BoundChrome wipes BL only; `stampHblDraftFormat120LegalClause` export-admin + accepting wrap (above DATED AT — do not white-wipe By/DATED AT/B/L NO/freight); BL top+bottom restamp after section restroke (page-loop `data` only); pin-faithful section-grid restroke **without** inventing full outer V 20/575. Vitest `hblDraftFormat120Generate.test.ts` + brandingChrome FORMAT_120. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; freight PREPAID/COLLECT amounts empty unless mapped; FORWARDING AGENT / POINT OF ORIGIN / LOADING PIER empty on pin (stay empty); Containerized Yes/No checkboxes stay pin static; no pixel raster harness. Formats 118/117/116/114/109/107/102/101/100/99/97/96/95/92/90/89/88/87/86/85/84/83/77/75/72/70 left intact.
- **HBL_DRAFT_REPORT_FORMAT_118 generate cells (2026-12-02 follow-up 2):** PdfReadyModal still had Place of Delivery truncated (`UNITED ARAB EMIRA` — maxW 100 + slice 28), GW `18,000 KGS` (not pin `18,000.000 KGS`), Originals blank (LIVE lacked `numberOfBls`), and extractable MTD/Ref double-stamped (BoundChrome + late BlValue). Fix: PLACE_DELIVERY maxW→140 / longer slice; `formatKg` always 3 fraction digits; LIVE `numberOfBls:'3'`; BoundChrome wipes MTD/Ref only (late BlValue stamps once); wipe pin routing/cargo/freight demo when bound then restamp; Delivery Agent values only if `deliveryAgent*` live fields exist. Vitest asserts full Place of Delivery, `18,000.000 KGS`, `3 (THREE)`, single MTD/Ref. brandingSlots paren depth 0. Not `accepted`. Formats 117–70 intact.
- **HBL_DRAFT_REPORT_FORMAT_118 pin fidelity (2026-12-02 follow-up):** LIVE dump showed Mode=`PREPAID` (incoterm leak), Marks=`NIL MARKS` (container skipped), Originals=`125` (pieces wrongly mapped). Fix in `stampHblDraftFormat118BoundChrome`: Mode from containerType/movement/mode or infer FCL from container size — wipe pin FCL, never prepaidMark; Marks prefer `containerNo (+ size)` + `SEAL:` next line + NIL marks separate (floors Consignor≥714 / Consignee≥628 / Notify≥590 / marks≥380); Measurement bare pin-style number (keep CBM if live has it); Originals only `numberOfBls`/`noOfOriginals`/`blOriginals`/`originals` as `N (WORD)` — wipe pin `3 (THREE)`, never pieces; freightPayableAt from mapped/POD city; place/date of issue only when executedAt/On mapped. `generateOfficialMeasuredPdf` values aliases (pol/pod/vesselFlight/commodity/measurement/incoterm/sealNo/mode); `generateCatalogLayoutPdf` maps placeOfReceipt/POL/POD/Delivery + numberOfBls. Vitest asserts all stamped LIVE fields + no PREPAID/125/THREE. Not `accepted`. Remaining: Arial vs Arimo; Originals empty until record has numberOfBls; no invented MTO; no pixel harness. Formats 117–70 intact.
- **HBL_DRAFT_REPORT_FORMAT_118 pin fidelity (2026-12-02):** Pin `fg_hbl_format118_rpm_ref_1203.pdf` (MULTIMODAL TRANSPORT DOCUMENT / Jasper 118, 595×842×1 **full-page form_background** — no constructPath H/V, labels/borders/Magnitude logo+letterhead baked in raster @20×28.52 554×793.48; extractable texts are demo values only). Pin chrome: logo+Magnitude letterhead mid-right above Taken-in-charge (~304×655 / brand ink 586→720), MTD @391,743.4 / Shipment Ref @391,718.4, REG MTO/DGS @391,590.5 (strip), Delivery Agent bottom-left **empty**, For Magnitude @~340,118 + Authorised @~420,55 — **no Printed By**, pin HAS outer V 20/574 (form edge), cargo header top H 494.6. Defects vs measured slots: company @353,812 + addressLines on MTD chip; invented Printed By; parties still pin demo. Fix: paint form underlay then wipe Magnitude letterhead+For before branding; `normalizeHblDraftFormat118BrandingSlots` (pin logo @340×655 180×52, org chrome ONLY under-logo @310,640 contact ≥592/<648 x≥301 — NOT Delivery Agent, signatureBy For @340,118, issuer null, empty footer); **exclude FORMAT_118 from ensureReportBrandingChrome empty-footer invent**; exclude ocean blanket; skip all pin face glyphs (underlay owns labels); hub+TEL/EMAIL separate baselines + baseline-gap; parties + routing + cargo restamp in `stampHblDraftFormat118BoundChrome` (incl. pol/pod/vesselFlight/commodity/measurement/incoterm/containerNo/marks + notify y0 guard); `stampHblDraftFormat118LegalClause` Taken wrap (above H 520.1 — do not white-wipe Delivery Agent/Freight/Authorised/For); MTD/Ref restamp after section restroke (page-loop `data` only); pin-faithful section-grid restroke from PNG line clusters **including** outer V 20/574 + cargo H 494.6. Vitest `hblDraftFormat118Generate.test.ts` + brandingChrome FORMAT_118 (3 passed). Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; form underlay still ships Magnitude-free raster labels (not a vector redraw); freight Originals/Place-of-issue micro-geometry; pin letterhead was centered (we left-align live org); no pixel raster harness; section-grid H/V are PNG-estimated not constructPath. Formats 117/116/114/109/107/102/101/100/99/97/96/95/92/90/89/88/87/86/85/84/83/77/75/72/70 left intact.
- **HBL_DRAFT_REPORT_FORMAT_117 pin fidelity (2026-12-02):** Pin `fg_hbl_format117_rpm_ref_1202.pdf` (HOUSE BILL OF LADING / Jasper 117, 595×842×2 page-2 Standard Conditions form_background, logo @313×665 248.57×120 mid-right above Received legal, House Bill value @474.3,796.8 + CREATED @304,794.4, left Delivery Agent label @61.5,186.4 **empty on pin**, Received legal mid-right @304,647.6→574.4 + In Witness bottom-left @22,114.5→105.1, AS CARRIER @63.1,88.5 — **no For/By org**, **pin HAS outer V 20/575**, cargo header top H 492.5). Defects vs measured slots: invented Printed By risk; parties still pin demo (DEMO-SHIPPER / DEMO STEEL); Notify blank without y0 guard; routing/cargo pin leftovers (CAP SAN JUAN / NHAVA / JEDDAH / TTNU / GENERAL CARGO); section borders nicked by wipes. Fix: `normalizeHblDraftFormat117BrandingSlots` (pin logo, left Delivery Agent @32,175 contact ≥125/<184 x&lt;100 — issuer null so org is NOT restamped under logo, signatureBy null, empty footer); **exclude FORMAT_117 from ensureReportBrandingChrome empty-footer invent**; exclude ocean blanket; keep title/CREATED/chips y≥790; left wipe floor ≥125; hub+TEL/EMAIL separate baselines + baseline-gap (hub @164.2 vs company @175); Exporter party stamp + floors 755/682/605 + empty-Notify sample guard (ignore Ocean Vessel under H 599.5); `stampHblDraftFormat117BoundChrome` Delivery Agent + House Bill + routing + cargo (incl. marks/container/seal/packages/commodity/measurement/incoterm/consol ref); `stampHblDraftFormat117LegalClause` Received wrap (above H 571.5) + In Witness wrap (above AS CARRIER — do not white-wipe Place/AS CARRIER); BL restamp after section restroke (page-loop `data` only); pin-faithful section-grid restroke **including** outer V 20/575 + cargo header H 492.5. Vitest `hblDraftFormat117Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; page-2 Standard Conditions unmodified (no live binding); freight footer Print Date / No.of Original B/L / Place of Issue micro-geometry wiped by hblDemoLeftover without live restamp; Place of Acceptance/Delivery empty unless mapped; no pixel raster harness. Formats 116/114/109/107/102/101/100/99/97/96/95/92/90/89/88/87/86/85/84/83/77/75/72/70 left intact.
- **HBL_DRAFT_REPORT_FORMAT_116 pin fidelity (2026-12-02):** Pin `fg_hbl_format116_rpm_ref_1198.pdf` (MULTIMODAL TRANSPORT DOCUMENT / Jasper 116, 595×842×2 page-2 Standard Conditions form_background, **no logo on page 1**, MTD @457.3,791.5 / Shipment Ref @454.4,776.5, mid-right Registration No. MTO/DGS (strip) + Taken-in-charge legal @304,638.6→580.5, Delivery Agent label @304,567.2 **empty on pin**, For FRESA @444.4,91.5 + Authorised @466.4,23.4, **pin HAS outer V 20/575**, cargo header top H 492.5). Defects vs measured slots: invented Printed By risk; parties still pin demo (DEMO-SHIPPER / DEMO STEEL); Notify blank without y0 guard; routing/cargo pin leftovers (INMAA / CAP SAN JUAN / TTNU / GENERAL CARGO); section borders nicked by wipes. Fix: `normalizeHblDraftFormat116BrandingSlots` (**logo null**, Delivery Agent @304,555.5 contact ≥521/<565 x≥301 + letterheadWipe for Registration only — issuer null so org is NOT restamped mid-right, signatureBy For @444.4,91.5, empty footer); **exclude FORMAT_116 from ensureReportBrandingChrome empty-footer invent**; exclude ocean blanket; keep title/CREATED/chips y≥760; agent wipe clamp x≥301 floor ≥521; hub+TEL/EMAIL separate baselines + baseline-gap (hub @544.7 vs company @555.5); Consignor party stamp + floors 734/656/580 + empty-Notify sample guard (ignore routing under H 576.5); `stampHblDraftFormat116BoundChrome` Delivery Agent + Authorised + MTD/Ref + routing + cargo (incl. marks/container/seal/packages/commodity/measurement); `stampHblDraftFormat116LegalClause` Taken/MTD-surrender pin line breaks (above H 576.5 — do not white-wipe Delivery Agent/Authorised/For); MTD/Ref restamp after section restroke (page-loop `data` only); pin-faithful section-grid restroke **including** outer V 20/575 + cargo header H 492.5. Vitest `hblDraftFormat116Generate.test.ts` + brandingChrome (61 passed). Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; page-2 Standard Conditions unmodified (no live binding); freight footer FREIGHT COLLECT/JEDDAH/3(THREE) micro-geometry wiped by hblDemoLeftover without live restamp; Pre-Carriage / Route / Mode empty unless mapped; Place and Date empty unless mapped; no pixel raster harness. Formats 114/109/107/102/101/100/99/97/96/95/92/90/89/88/87/86/85/84/83/77/75/72/70 left intact.
- **HBL_DRAFT_REPORT_FORMAT_114 pin fidelity (2026-12-02):** Pin `fg_hbl_format114_rpm_ref_1181.pdf` (HBL Draft Jasper 114, 595×842×1, logo @302×665 265.14×128 mid-right, B/L No @358,804.3, mid-right Fresa Mumbai/Phone/Email under logo (strip), Delivery Agent label @32,235.4 **empty on pin**, parties Shipper/Consignee/Notify (Notify empty), cargo particulars + container breakdown, "For and behalf of the carrier" @304,76.5 — **no For/By org**, CREATED @380,25.5, **pin HAS outer V 20/580**, no long Received/CGTP legal). Defects vs measured slots: company sat on support@ email @364.8,610.1 (Mumbai letterhead); invented Printed By risk; parties still pin demo (DEMO-SHIPPER / DEMO STEEL); routing/cargo pin leftovers (CAP SAN JUAN / NHAVA / JEDDAH / TTNU / GENERAL CARGO); section borders nicked by wipes. Fix: `normalizeHblDraftFormat114BrandingSlots` (pin logo, left Delivery Agent @32,222 contact ≥185/<233 x&lt;100 + letterheadWipe for Mumbai/Phone/Email only — issuer null so org is NOT restamped mid-right, signatureBy null, empty footer); **exclude FORMAT_114 from ensureReportBrandingChrome empty-footer invent**; exclude ocean blanket; keep B/L/CREATED y≥790; left wipe floor ≥180 (not x≥301); hub+TEL/EMAIL separate baselines + baseline-gap (hub @211.2 vs company @222); Shipper/Consignee/Notify floors 751/678/601 + empty-Notify sample guard (ignore routing under H 597.5); `stampHblDraftFormat114BoundChrome` Delivery Agent + BL + routing + cargo (incl. marks/container/seal/packages/commodity/measurement/incoterm); legal no-op (pin has no long wrap band); BL restamp after section restroke (page-loop `data` only); pin-faithful section-grid restroke **including** outer V 20/580. Vitest `hblDraftFormat114Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; freight footer Date/Vessel/Shipped from / No of Originals micro-geometry wiped by hblDemoLeftover without live restamp; Movement mirrors Place of Delivery when unbound mapping missing; no pixel raster harness. Formats 109/107/102/101/100/99/97/96/95/92/90/89/88/87/86/85/84/83/77/75/72/70 left intact.
- **HBL_DRAFT_REPORT_FORMAT_109 pin fidelity (2026-12-02):** Pin `fg_hbl_format109_rpm_ref_1156.pdf` (BILL OF LADING / Jasper 109, 595×832×1, logo @21×771 82.86×40 top-left above Exporter, FORWARDING AGENT @302,684.5 under label @694.7 with pin FRESA DEMO DUBAI / TEL, BL @438,745.2, CGTP legal @20,248.7→211 + Received/WITNESS @302,200.6→136.3, BY @299,101.5 + AGENT FOR THE CARRIER @390.9,87.5 — **no For/By org**, **pin has NO outer Vs**). Defects vs user PdfReadyModal: measured logo null; addressLines wrongly included POINT OF ORIGIN @648.5 / CHENNAI @635.5 / DOMESTIC ROUTING @621.2; invented Printed By @ y≈22; parties still pin demo (4G / AL NASER); cargo/routing pin leftovers; section borders nicked by wipes; Consignee stamp missed numbered `3. CONSIGNED TO`. Fix: `normalizeHblDraftFormat109BrandingSlots` (pin logo, FORWARDING AGENT @302,684.5 contact ≥657/<692 x≥301, signatureBy null, issuer null, empty footer); **exclude FORMAT_109 from ensureReportBrandingChrome empty-footer invent**; exclude ocean blanket; keep title/chips y≥760; agent wipe clamp x≥301 floor ≥657; hub+TEL/EMAIL separate baselines + baseline-gap (hub @675.1 vs company @684.5); Exporter/CONSIGNED TO/NOTIFY floors 707/633/576 + numbered CONSIGNED TO label match + Notify sample guard (ignore routing under H 572.5); `stampHblDraftFormat109BoundChrome` FORWARDING AGENT + BL/Export Ref + routing + cargo (incl. marks/container/seal/packages/STC/freight notes via prepaidMark); `stampHblDraftFormat109LegalClause` CGTP wrap (above H 208) + Received wrap (above DATED AT — do not white-wipe BY / AGENT FOR THE CARRIER); BL restamp after section restroke (page-loop `data` only); pin-faithful section-grid restroke **without** inventing outer V 20/575. Vitest `hblDraftFormat109Generate.test.ts` + brandingChrome (59 passed). Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; PRE-CARRIAGE / LOADING PIER / TYPE OF MOVE ZERO / Containerized checkboxes stay pin static unless mapped; Export Reference empty unless referenceNo/jobNumber mapped; freight SUBJECT TO CORRECTION PREPAID/COLLECT micro-geometry; MO/DAY/YEAR / B/L No. bottom empty unless mapped; no pixel raster harness. Formats 107/102/101/100/99/97/96/95/92/90/89/88/87/86/85/84/83/77/75/72/70 left intact.
- **HBL_DRAFT_REPORT_FORMAT_107 pin fidelity (2026-12-02):** Pin `fg_hbl_format107_rpm_ref_1137.pdf` (BILL OF LADING / Jasper 107, 595×842×1, logo @363×702 149.14×72 mid-right above Received legal, Bill/Lading Number @454,801.5 + CREATED @302,784.3 / CREATED BILL OF LADING @464.8,786.5, **no Delivery/Destination Agent** and **no under-logo company on pin**, Received legal @303,674.5→580.7, AS CARRIER label only @24,93.5 — **no For/By org**, LAW + Note footers, **pin has NO outer Vs**). Defects vs user PdfReadyModal: measured company @363,691 under logo (Zoyan under King Fisher — wrong slot); invented Printed By; parties still pin demo (DEMO-SHIPPER / DEMO STEEL); Notify blank without y0 guard; routing/cargo pin leftovers (CAP SAN JUAN / NHAVA / JEDDAH / TTNU / GENERAL CARGO); section borders nicked by wipes. Fix: `normalizeHblDraftFormat107BrandingSlots` (**pin logo**, **company null / addressLines []** — org chrome ONLY logo, signatureBy null, issuer null, empty footer); **exclude FORMAT_107 from ensureReportBrandingChrome empty-footer invent**; exclude ocean blanket; keep title/CREATED/chips y≥780; Shipper party stamp + floors 740/656/575 + empty-Notify sample guard (ignore Vessel under H 569.5); `stampHblDraftFormat107BoundChrome` BL + routing + cargo (incl. packages/commodity/container/incoterm); `stampHblDraftFormat107LegalClause` Received wrap (above H 569.5) + LAW + Note (do not white-wipe AS CARRIER / Place / LAW title); BL restamp after section restroke (page-loop `data` only); pin-faithful section-grid restroke **without** inventing outer V 20/575. Vitest `hblDraftFormat107Generate.test.ts` + brandingChrome (58 passed). Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; freight footer FREIGHT COLLECT / Place Issue MUMBAI/17-MAY-23 / No. of Originals micro-geometry wiped by hblDemoLeftover without live restamp; Mode FCL / Seals / Measurement empty unless mapped; Excess Value empty on pin (stay empty); no pixel raster harness. Formats 102/101/100/99/97/96/95/92/90/89/88/87/86/85/84/83/77/75/72/70 left intact.
- **HBL_DRAFT_REPORT_FORMAT_102 pin fidelity (2026-12-02):** Pin `fg_hbl_format102_rpm_ref_1092.pdf` (MULTIMODAL TRANSPORT DOCUMENT / Jasper 102, 595×842×2 page-2 Standard Conditions, **no logo**, MTD @457.3,794.5 / Shipment Ref @454.4,779.5 + CREATED @465.2,809.1, mid-right Fresa Mumbai/Phone/Registration (strip) + Taken-in-charge legal @304,636.6→579.5, Delivery Agent label @304,566.5 **empty on pin**, FOR FRESA @439.5,97.5 + Authorised @466.4,22.4, **pin has NO outer Vs**). Defects vs user PdfReadyModal: measured branding put org Zoyan+QuickParcel/phone overlapping mid-right under Shipment Reference / Delivery Agent (wrong slot — title/MTD chips + Mumbai letterhead); invented Printed By; parties still pin demo (DEMO-SHIPPER / DEMO STEEL); Notify blank without y0 guard; routing/cargo pin leftovers (INMAA / CAP SAN JUAN / TTNU / GENERAL CARGO); section borders nicked by wipes. Fix: `normalizeHblDraftFormat102BrandingSlots` (**logo null**, Delivery Agent @304,555.5 contact ≥521/<565 x≥301 + letterheadWipe for Mumbai/Phone/Registration only — issuer null so org is NOT restamped mid-right letterhead, signatureBy FOR @439.5,97.5, empty footer); **exclude FORMAT_102 from ensureReportBrandingChrome empty-footer invent**; exclude ocean blanket; keep title/CREATED/chips y≥760; agent wipe clamp x≥301 floor ≥521; hub+TEL/EMAIL separate baselines + baseline-gap (hub @544.7 vs company @555.5); Consignor party stamp + floors 734/656/580 + empty-Notify sample guard (ignore routing under H 576.5); `stampHblDraftFormat102BoundChrome` Delivery Agent + Authorised + MTD/Ref + routing + cargo; `stampHblDraftFormat102LegalClause` Taken/MTD-surrender wrap (above H 576.5 — do not white-wipe Delivery Agent/Authorised); MTD/Ref restamp after section restroke (page-loop `data` only); pin-faithful section-grid restroke **without** inventing outer V 20/575. Vitest `hblDraftFormat102Generate.test.ts` + brandingChrome (57 passed). Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; page-2 Standard Conditions unmodified (no live binding); freight footer FREIGHT COLLECT/JEDDAH/3(THREE) micro-geometry wiped by hblDemoLeftover without live restamp; Pre-Carriage / Route empty unless mapped; Place and Date empty unless mapped; no pixel raster harness. Formats 101/100/99/97/96/95/92/90/89/88/87/86/85/84/83/77/75/72/70 left intact.
- **HBL_DRAFT_REPORT_FORMAT_101 pin fidelity (2026-12-02):** Pin `fg_hbl_format101_rpm_ref_1086.pdf` (MULTIMODAL TRANSPORT DOCUMENT / Jasper 101, 595×842×2 page-2 empty, logo @303×638.14 269×129.86 mid-right above Taken-in-charge, MTD @457.3,808.5 / Shipment Ref @454.4,793.5, **no Delivery/Destination Agent contact slot**, legal mid-right @304,611.6→553.5, FOR FRESA @303,97.5 + Authorised @466.4,22.4, **pin HAS outer V 20/575**). Defects vs user PdfReadyModal: measured logo null; company @353,812 + addressLines on MTD/Shipment Ref chips (Zoyan+QuickParcel/phone overlapping MULTIMODAL title); invented Printed By; parties still pin demo (DEMO-SHIPPER / DEMO STEEL); cargo SAID TO CONTAIN leftovers; section borders nicked by wipes. Fix: `normalizeHblDraftFormat101BrandingSlots` (pin logo, **company null / addressLines []** — org chrome ONLY logo + FOR signature @303,97.5, issuer null, empty footer); **exclude FORMAT_101 from ensureReportBrandingChrome empty-footer invent**; exclude ocean blanket; keep title/chips y≥780; Consignor party stamp + floors 734/656/580 + empty-Notify sample guard (ignore routing under H 576.5); `stampHblDraftFormat101BoundChrome` Authorised + MTD/Ref + routing + cargo; `stampHblDraftFormat101LegalClause` Taken/MTD-surrender wrap (above H 548.5 — do not white-wipe Modes/Route/Authorised); MTD/Ref restamp after logo (page-loop `data` only); pin-faithful section-grid restroke **including** outer V 20/575. Vitest `hblDraftFormat101Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; page-2 blank reverse unused; freight footer FREIGHT COLLECT/JEDDAH/3(THREE) micro-geometry wiped by hblDemoLeftover without live restamp; Modes FCL demo wipe without live field; Place and Date empty unless mapped; no pixel raster harness. Formats 100/99/97/96/95/92/90/89/88/87/86/85/84/83/77/75/72/70 left intact.
- **HBL_DRAFT_REPORT_FORMAT_100 pin fidelity (2026-12-02):** Pin `fg_hbl_format100_rpm_ref_1085.pdf` (BILL OF LADING / Jasper 100, 595×842×2 page-2 empty, logo @38×776 93.21×45 top-left above EXPORTER, title FRESA DEMO INDIA @270.4,778.3 + FOR PORT-TO-PORT @764.9, DESTINATION AGENT label @312.9,590.5 empty on pin, BL @449,738.7 / Booking @311,738.7, accepting legal left @38,167.6→87.2 left of V 237.5, BY: @38,71.7 + As Carrier @139.9,72.7 + org @38,55.6, **pin has NO outer Vs**). Defects vs user PdfReadyModal: measured branding put org on title letterhead + addressLines in booking/reference chips (QuickParcel/phone/email wrong slot); invented Printed By risk; parties still pin demo (DEMO-SHIPPER / DEMO STEEL); DESTINATION AGENT empty; routing/cargo pin leftovers (INMAA / CAP SAN JUAN / TTNU / GENERAL CARGO); section borders nicked by wipes. Fix: `normalizeHblDraftFormat100BrandingSlots` (pin logo, DESTINATION AGENT @311,578.5 contact ≥500/<588 x≥309, title letterheadWipe only — issuer null so org is NOT restamped in title, signatureBy name-only @38,55.6, empty footer); **exclude FORMAT_100 from ensureReportBrandingChrome empty-footer invent**; exclude ocean blanket; keep title/FOR PORT-TO-PORT y≥760 (strip FRESA); agent wipe clamp x≥309 floor ≥500 (title wipe y≥760 unclamped); hub+TEL/EMAIL separate baselines + baseline-gap (hub @567.7 vs company @578.5); EXPORTER/CONSIGNED TO/NOTIFY floors 681/603/527 + CONSIGNED TO label match + notify sample guard (ignore routing under H 523.5); `stampHblDraftFormat100BoundChrome` DESTINATION AGENT + BL/Booking + routing + cargo; `stampHblDraftFormat100LegalClause` accepting/witness wrap (left of V 237.5 — do not white-wipe BY:/As Carrier/DATE:); BL restamp after logo (page-loop `data` only); pin-faithful section-grid restroke **without** inventing outer V 35/575. Vitest `hblDraftFormat100Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; page-2 blank reverse unused; pin legal word-split orphans (`the`/`all`/`or`) may still peek if not fully skipped; freight TOTAL PREPAID/COLLECT empty unless mapped; Seal/Weight/Tare/Mode/Forwarding Agent empty on pin (stay empty when unbound); no pixel raster harness. Formats 99/97/96/95/92/90/89/88/87/86/85/84/83/77/75/72/70 left intact.
- **HBL_DRAFT_REPORT_FORMAT_99 pin fidelity (2026-12-02):** Pin `fg_hbl_format99_rpm_ref_1081.pdf` (BILL OF LADING / Jasper 99, 595×842×2 page-2 empty, logo @303×585.14 269×129.86 mid-right above Delivery Agent, BL No. @443,761.5, Delivery Agent @304,543.5 / values @532.5/521.7/511, Jurisdiction and Law Clause left @24,85.5→66.8, For NAUKA @312,97.5 + Authorised @466.4,22.4, pin HAS outer V 20/575). Defects vs user PdfReadyModal: measured logo null; addressLines wrongly included Mode/Means @480.5; invented Printed By risk; parties still pin demo (4G / AL NASER); empty top-right chip (missing logo/BL restamp); cargo wiped without restamp when bound; section borders nicked by wipes. Fix: `normalizeHblDraftFormat99BrandingSlots` (pin logo, Delivery Agent @304,532.5 contact ≥489/<542 x≥301, signatureBy For @312,97.5, issuer null, empty footer); **exclude FORMAT_99 from ensureReportBrandingChrome empty-footer invent**; exclude ocean blanket; keep title/BL chip y≥750; agent wipe clamp x≥301 floor ≥489; hub+TEL/EMAIL separate baselines + baseline-gap (hub @521.7 vs company @532.5); Shipper/Consignee/Notify floors 704/628/556; `stampHblDraftFormat99BoundChrome` Delivery Agent + Authorised + BL + routing + cargo (incl. breakdown); `stampHblDraftFormat99LegalClause` Jurisdiction wrap (left of V 298.5 — do not white-wipe For/Authorised); BL restamp after logo (page-loop `data` only); pin-faithful section-grid restroke **including** outer V 20/575. Vitest `hblDraftFormat99Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; page-2 blank reverse unused; freight footer CHENNAI/3(THREE)/28-JAN-19 / SHIPPED ON BOARD micro-geometry wiped by hblDemoLeftover without live restamp; Net Weight / Mode / FCL have no live field (stay empty when bound); Pre-Carriage empty unless mapped; no pixel raster harness. Formats 97/96/95/92/90/89/88/87/86/85/84/83/77/75/72/70 left intact.
- **HBL_DRAFT_REPORT_FORMAT_97 pin fidelity (2026-12-02):** Pin `fg_hbl_format97_rpm_ref_1079.pdf` (BILL OF LADING / Jasper 97, 595×842×1, logo @323×632 227.86×110 mid-right above AGENTS AT PORT OF DISCHARGE, BL @453,780.5 / Ref @453,750.5, Agents @304,619.5 / values @608.5/597.7/587, RECEIVED legal right @308,178.5→69.5, Excess Value @308,194.6, LAW AND JURISDICTION left @24,69.6→29.4, By: @308,25.4 label only — **no org**, pin HAS outer V 20/575). Defects vs user PdfReadyModal: measured branding put org mid-right in/near logo cell (Zoyan under Consignee/Notify) instead of Agents only; invented Printed By; parties still pin demo (4G / AL NASER); Excess Value / RECEIVED cramped past right border; cargo wiped without restamp when bound; section borders nicked by wipes. Fix: `normalizeHblDraftFormat97BrandingSlots` (pin logo, Agents @304,608.5 contact ≥549/<618 x≥301, signatureBy null, issuer null, empty footer); exclude FORMAT_97 from ocean blanket + Printed By invent; keep title/chips y≥740; agent wipe clamp x≥301 floor ≥549; hub+TEL/EMAIL + baseline-gap (hub @597.7 vs company @608.5); Shipper/Consignee/Notify floors 734/656/552; `stampHblDraftFormat97BoundChrome` Agents + By: + Excess Value fit + BL/Ref + routing + cargo; `stampHblDraftFormat97LegalClause` RECEIVED wrap (right) + LAW wrap (left, wipe spill past V 299.5); BL/Ref restamp after logo (page-loop `data` only); pin-faithful section-grid restroke **including** outer V 20/575 (pin has them — unlike Format-96). Vitest `hblDraftFormat97Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; freight footer CHENNAI/3(THREE)/28-JAN-19 micro-geometry wiped by hblDemoLeftover without live restamp; Net Weight has no live field (stays empty when bound); No of Original Bills demo wipe without live restamp; no pixel raster harness. Formats 96/95/92/90/89/88/87/86/85/84/83/77/75/72/70 left intact.
- **HBL_DRAFT_REPORT_FORMAT_96 pin fidelity (2026-12-02):** Pin `fg_hbl_format96_rpm_ref_1077.pdf` (COMBINED TRANSPORT PORT TO PORT / Jasper 96, 595×842×1, logo @301×614.21 273×131.79 mid-right above For delivery please contact, B/L Number value @364,791.5, For delivery @304,566.5 / values @555.5/544.7/534, Dispute Resolution left @23,169.6→121.3, By: @376,81.5 + org @378,70.5, DRAFT @88,32.2). Defects vs user PdfReadyModal: measured branding put org text mid-right in the logo cell (Zoyan under Consignee/Notify) instead of For delivery only; invented Printed By; parties still pin demo (4G / AL NASER); signature risked hardcoded x=313 / `By {org}` glue; cargo wiped without restamp when bound; section borders nicked by wipes. Fix: `normalizeHblDraftFormat96BrandingSlots` (pin logo, For delivery @304,555.5 contact ≥520/<565 x≥301, signatureBy name-only @378,70.5, issuer null, empty footer); exclude FORMAT_96 from ocean blanket + Printed By invent; keep title/B/L chips y≥760; agent wipe clamp x≥301 floor ≥521; hub+TEL/EMAIL + baseline-gap (hub @544.7 vs company @555.5); Shipper/Consignee/Notify floors 734/656/580; `stampHblDraftFormat96BoundChrome` For delivery + By: + DRAFT + BL + routing + cargo; `stampHblDraftFormat96LegalClause` Dispute wrap (size 5.25 / leading 7.2); BL restamp after logo (page-loop `data` only); pin-only section-grid restroke. Vitest `hblDraftFormat96Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; freight footer CHENNAI/3(THREE)/28-JAN-19 micro-geometry wiped by hblDemoLeftover without live restamp; Net Weight has no live field (stays empty when bound); Pre-Carriage empty unless mapped; no pixel raster harness. Formats 95/92/90/89/88/87/86/85/84/83/77/75/72/70 left intact.
- **HBL_DRAFT_REPORT_FORMAT_95 pin fidelity (2026-12-02):** Pin `fg_hbl_format95_rpm_ref_1076.pdf` (MULTIMODAL TRANSPORT DOCUMENT / Jasper 95, 595×842×2, logo @371×705 132.57×64 mid-right above Taken-in-charge, BL @465.5,791.5 / Ref @470.2,776.5, Delivery Agent @304,566.5 / values @555.5/544.7/534, DRAFT @473.2,809.1, FOR @439.5,111.5). Defects vs user PdfReadyModal: measured branding put org under logo (pin FRESA DEMO INDIA @697.5) AND in Delivery Agent (double chrome); invented Printed By; parties still pin demo (4G / AL NASER); cargo wiped without restamp when bound; section borders nicked by wipes. Fix: `normalizeHblDraftFormat95BrandingSlots` (pin logo, Delivery Agent @304,555.5 contact ≥520/<565 x≥301, under-logo letterheadWipe only — issuer null so org is NOT restamped under logo, signatureBy FOR @439.5,111.5, empty footer); exclude FORMAT_95 from ocean blanket + Printed By invent; keep chips y≥760; agent wipe clamp x≥301 floor ≥521; hub+TEL/EMAIL + baseline-gap (hub @544.7 vs company @555.5); Consignor party stamp + floors 734/656/580; `stampHblDraftFormat95BoundChrome` DRAFT + Delivery Agent + Authorised + BL/Ref + routing + cargo; `stampHblDraftFormat95LegalClause` wrap (size 5.25 / leading 7.2); BL/Ref restamp after logo (page-loop `data` only); pin-only section-grid restroke. Vitest `hblDraftFormat95Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; page-2 back terms; freight footer CHENNAI/3(THREE)/28-JAN-19 micro-geometry wiped by hblDemoLeftover without live restamp; Net Weight has no live field (stays empty when bound); Pre-Carriage empty unless mapped; no pixel raster harness. Formats 92/90/89/88/87/86/85/84/83/77/75/72/70 left intact.
- **HBL_DRAFT_REPORT_FORMAT_92 pin fidelity (2026-12-01):** Pin `fg_hbl_format92_rpm_ref_1039.pdf` (BILL OF LADING / Jasper 92, 595×842×1, logo @332×632 215.43×104 mid-right above FOR DELIVERY PLEASE CONTACT, Booking @313,746.7 / BL @452,746.7, FOR DELIVERY @311,618.5 / values @605.5/596.1/586.8, DRAFT @277,242.4, RECEIVED legal @278,184.5→90.7, org name @293,71.3 above BY @299.7). Defects vs user PdfReadyModal: measured branding risked title/Booking chips; invented Printed By; parties still pin demo (4G / AL NASER); org wrongly under logo instead of FOR DELIVERY; signature glued as `By {org}` instead of pin name-above-BY; cargo wiped without restamp when bound; section borders nicked by wipes. Fix: `normalizeHblDraftFormat92BrandingSlots` (pin logo, FOR DELIVERY @311,605.5 contact ≥555/<616 x≥301, signatureBy name-only @293,71.3, issuer null, empty footer); exclude FORMAT_92 from ocean blanket + Printed By invent; keep chips y≥760; agent wipe clamp x≥301 floor ≥555; hub+TEL/EMAIL + baseline-gap (hub @596.1 vs company @605.5); Shipper/Consignee/Notify floors 702/630/557; `stampHblDraftFormat92BoundChrome` FOR DELIVERY + BY + DRAFT + Booking/BL + routing + cargo; `stampHblDraftFormat92LegalClause` wrap (size 5.25 / leading 7.2); Booking/BL restamp after logo (page-loop `data` only); pin-only section-grid restroke. Vitest `hblDraftFormat92Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; Place of Receipt empty unless POL mapped; freight footer CHENNAI/ZERO/28-JAN-19 micro-geometry wiped by hblDemoLeftover without live restamp; Net Weight has no live field (stays empty when bound); no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_90 pin fidelity (2026-12-01):** Pin `fg_hbl_format90_rpm_ref_1035.pdf` (BILL OF LADING / Jasper 90, 595×842×1, logo @310×648 252.71×122 mid-right above Taken-in-charge, MTD @465.5,791.5 / Shipment Ref @470.2,776.5, left Delivery Agent @24,98.5 / values @83.5/72.7/62, For @312,97.5). Defects vs user PdfReadyModal: measured logo null; company @353,812 + addressLines on BILL OF LADING / MTD / Shipment Ref chips (org wrongly top-right → Zoyan+phone+email+QuickParcel clutter); invented Printed By; parties still pin demo (4G / AL NASER); Delivery Agent blank; signature risked `By` instead of pin `For`; Arimo Taken/MTD-surrender overflow across H 576.5; cargo wiped without restamp when bound; section borders nicked by wipes. Fix: `normalizeHblDraftFormat90BrandingSlots` (pin logo, left Delivery Agent @24,83.5 contact ≥50/<95 x&lt;100, signatureBy For @312,97.5, issuer null, empty footer); exclude FORMAT_90 from ocean blanket + Printed By invent; keep chips y≥760; left wipe floor ≥22; hub+TEL/EMAIL + baseline-gap (hub @72.7 vs company @83.5); Consignor party stamp + floors 734/657/580; `stampHblDraftFormat90BoundChrome` Delivery Agent + Authorised + MTD/Ref + routing + cargo; `stampHblDraftFormat90LegalClause` two-cell wrap (Taken above H 576.5 / surrender below); MTD/Ref restamp after logo (page-loop `data` only); pin-only section-grid restroke. Vitest `hblDraftFormat90Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; pin Custom/Manifest/Line seal demo rows without live restamp; freight footer CHENNAI/ZERO/28-JAN-19 micro-geometry wiped by hblDemoLeftover without live restamp; Pre-Carriage empty unless mapped; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_89 pin fidelity (2026-12-01):** Pin `fg_hbl_format89_rpm_ref_1027.pdf` (MULTI-MODAL TRANSPORT DOCUMENT / Jasper 89, 595×842×2, logo @369×702 134.64×65 mid-right above Taken-in-charge, Reg/MTD/FMC chips, To Obtain Delivery Contact @301,567.5 / values @556.5/545.7/535, DRAFT @477,169.2, For @368,113.5). Defects vs user PdfReadyModal: measured branding on title; invented Printed By; parties still pin demo (4G / AL NASER); org wrongly under logo instead of To Obtain Delivery; signature used `By` instead of pin `For`; Arimo Taken-in-charge overflow risk; cargo wiped without restamp when bound; section borders nicked by wipes. Fix: `normalizeHblDraftFormat89BrandingSlots` (pin logo, To Obtain Delivery @301,556.5 contact ≥520/<560 x≥301, signatureBy For @368,113.5, issuer null, empty footer); exclude FORMAT_89 from ocean blanket; keep chips y≥760 + DRAFT; agent wipe clamp x≥301 floor ≥521; hub+TEL/EMAIL + baseline-gap (hub @545.7 vs company @556.5); Consignor party stamp + floors 734/657/580; `stampHblDraftFormat89BoundChrome` DRAFT + To Obtain Delivery + Authorised + MTD/FMC wipe + routing + cargo; `stampHblDraftFormat89LegalClause` wrap (size 5.25 / leading 7.2); MTD restamp after logo (page-loop `data` only); pin-only section-grid restroke. Vitest `hblDraftFormat89Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; page-2 back terms; Place of Acceptance empty unless POL mapped; Custom/Manifest/Line seal demo rows without live restamp; freight footer CHENNAI/ZERO/28-JAN-19 micro-geometry wiped by hblDemoLeftover without live restamp; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_88 pin fidelity (2026-12-01):** Pin `fg_hbl_format88_rpm_ref_1026.pdf` (HBL Draft Jasper 88, 595×842×1, logo @376×752 145×70 mid-right above Party to contact, Booking @324,729.5 / BL @459,729.5, PARTY TO CONTACT @325,713.5 / values @702.5 / TEL @693.1, bottom-left legal @62,161.5→95.9 left of Number of original, Stamp and Signature label only — **no For/By org**). Defects vs user PdfReadyModal: measured company @376,741 + addressLines on BILL OF LADING chip (org wrongly under logo); invented Printed By; parties still pin demo (DBS CENTRE / AL MAKTHOOM); Party-to-contact / org / phone colliding mid-right; Arimo legal overflow risk past V 444.5; cargo wiped without restamp when bound; section borders nicked by wipes. Fix: `normalizeHblDraftFormat88BrandingSlots` (pin logo, Party-to-contact @325,702.5 contact ≥680/<710 x≥321, signatureBy null, issuer null, empty footer); exclude FORMAT_88 from ocean blanket; keep shipper/chips y≥800; agent wipe clamp x≥321 floor ≥680; hub+TEL/EMAIL + baseline-gap (hub @693.1 vs company @702.5); Shipper/Consignee/Notify floors 752/678/605; `stampHblDraftFormat88BoundChrome` Party to contact + Booking/BL + routing + cargo; `stampHblDraftFormat88LegalClause` wrap (size 5.25 / leading 7.2); Booking/BL restamp after logo (page-loop `data` only); pin-only section-grid restroke. Vitest `hblDraftFormat88Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; Place of Receipt empty unless mapped; PREPAID AT / PAYABLE AT / Number of original / Place and date demo wipe without live restamp; TOTAL PACKAGES ONLY / freight charges micro-geometry; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_87 pin fidelity (2026-12-01):** Pin `fg_hbl_format87_rpm_ref_1025.pdf` (BILL OF LADING / Jasper 87, 595×842×1, logo @362×702 149.14×72 mid-right above Delivery Agent, Doc @302,780.2 / BL @438,780.2, Delivery Agent @302,531.5 / hub @522.1 / TEL @512.8, In-witness legal @303,136.5→108.4, By: label only @74.5 — **no For/By org**). Defects vs user PdfReadyModal: measured letterhead/addressLines risk crowding Doc/BL chips; invented Printed By; parties still pin demo (4G / AL NASER); Delivery Agent / org / phone colliding mid-right; Arimo In-witness overflow risk; cargo wiped without restamp when bound; section borders nicked by wipes. Fix: `normalizeHblDraftFormat87BrandingSlots` (pin logo, Delivery Agent @302,531.5 contact ≥505/<540 x≥301, signatureBy null, issuer null, empty footer); exclude FORMAT_87 from ocean blanket; keep title/Doc-BL y≥790; agent wipe clamp x≥301 floor ≥505; hub+TEL/EMAIL + baseline-gap (hub @522.1 vs company @531.5); Shipper/Consignee/Notify floors 735/642/555; `stampHblDraftFormat87BoundChrome` Delivery Agent + Doc/BL + routing + cargo; `stampHblDraftFormat87LegalClause` wrap (size 5.25 / leading 7.2); pin-only section-grid restroke. Vitest `hblDraftFormat87Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; ALSO NOTIFY right demo wipe without live restamp; Place of Receipt empty unless mapped; Place and Date / No. of Original demo wipe without live restamp; freight CHARGES/PREPAID/COLLECT micro-geometry; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_86 pin fidelity (2026-12-01):** Pin `fg_hbl_format86_rpm_ref_1022.pdf` (DRAFT HBL / Jasper 86, 595×842×1, logo @324×686 248.57×120 mid-right above Received legal, BL PLMAAJEA @464,777.5 inside logo cell, Party to contact for cargo release @325,586.5 / values @575.5, Received legal @331,671.7→598 above H 594.5, For @399,51.5). Defects vs user PdfReadyModal: measured company @353,812 + addressLines on BL chip (wrong top-right letterhead); invented Printed By; parties still pin address fragments (DBS CENTRE / AL MAKTHOOM) without live company names; cargo wiped without restamp when bound; Arimo Received overflow risk; section borders nicked by wipes. Fix: `normalizeHblDraftFormat86BrandingSlots` (pin logo, Party-to-contact @325,575.5 contact ≥550/<584 x≥321, signatureBy For @399,51.5, issuer null, empty footer); exclude FORMAT_86 from ocean blanket; keep DRAFT y≥790 x&lt;320; agent wipe clamp x≥321 floor ≥523; hub+TEL/EMAIL + baseline-gap (hub @566.1 vs company @575.5); Shipper/Consignee/Notify Address floors 735/662/588; `stampHblDraftFormat86BoundChrome` Party to contact + Authorised + BL + routing + cargo; `stampHblDraftFormat86LegalClause` wrap (size 4.75 / leading 6.5); BL restamp after logo (pin BL inside logo cm); pin-only section-grid restroke. Vitest `hblDraftFormat86Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; Place of Receipt empty unless mapped; freight footer PREPAID/CHENNAI/ZERO/SHIPPED ON BOARD micro-geometry wiped by hblDemoLeftover without live restamp; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_85 pin fidelity (2026-12-01):** Pin `fg_hbl_format85_rpm_ref_1020.pdf` (DRAFT for Ocean or Combined Transport / Jasper 85, 595×842×1, logo @408×760 124.29×60, Doc/B/L values ABOVE labels @739.5, FOR DELIVERY APPLY TO @310,585.5, RECEIVED legal @326,203.7→156.8, as-agent crumb @442.4,42.7 — **no For/By org line**). Defects vs user PdfReadyModal: measured company @408,749 + addressLines on B/L chip PLMAAJEA @739.5 / "(5) B/L NUMBER" @722.5 (org under logo); invented Printed By; parties still pin demo (AL NASER) / Consignee stamp missed because `^Consignee` matched cargo `CONSIGNEE'S ACCOUNT`; pin routing demo scrambled (EVERGREEN in notify band @546.5, POL under vessel label); left 4G letterhead Fresa demo; Arimo RECEIVED overflow risk; cargo wiped without restamp when bound. Fix: `normalizeHblDraftFormat85BrandingSlots` (pin logo, FOR DELIVERY @311,570.5 contact ≥542/<580 x≥301, signatureBy null, issuer null, empty footer); exclude FORMAT_85 from ocean blanket; keep title/chips y≥730; agent wipe clamp x≥301 floor ≥542; hub+TEL/EMAIL + baseline-gap; numbered `(1)/(2)/(3)` party labels + Consignee section-label guard; floors 661/586/543; `stampHblDraftFormat85BoundChrome` FOR DELIVERY + as-agent + Doc/BL/Ref + **correct** routing clamps + cargo; `stampHblDraftFormat85LegalClause` wrap (size 4.75 / leading 6.7); pin-only section-grid restroke. Vitest `hblDraftFormat85Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; Place of Receipt empty unless mapped; pin Custom/Manifest/Line seal demo rows without live restamp; freight footer / SHIPPED ON BOARD micro-geometry; dual company paint under FOR DELIVERY; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_84 pin fidelity (2026-12-01):** Pin `fg_hbl_format84_rpm_ref_1019.pdf` (DRAFT HBL / Jasper 84, 595×842×1, logo @343×662 184.36×89 filling CARRIER cell, SHIPPPER'S REFERENCE / B/L -NO chips, DESTINATION AGENT - @302,646.5 / values @311,634.5, fine-print legal @140.5→87.7 above H 85.5, "(as agents on behalf of carrier)" @254,26.5 — **no For/By org line**). Defects vs user PdfReadyModal: measured addressLines included PLACE OF RECEIPT @568.5; issuerCompany duplicated Destination Agent; invented Printed By; parties still pin demo (4G / AL NASER); Destination Agent / org / phone colliding mid-right; Arimo fine-print overflow; cargo wiped without restamp when bound; section borders nicked by wipes. Fix: `normalizeHblDraftFormat84BrandingSlots` (pin logo, Destination Agent @311,634.5 contact ≥610/<643 x≥301, signatureBy null, issuer null, empty footer); exclude FORMAT_84 from ocean blanket; keep chips y≥750; agent wipe clamp x≥301 floor ≥578; hub+TEL/EMAIL + baseline-gap (hub @625.1 vs company @634.5); SHIPPER/CONSIGNEE OR ORDER/NOTIFY ADDRESS & PARTY floors 734/657/580; `stampHblDraftFormat84BoundChrome` DESTINATION AGENT + as-agents + BL/Ref + routing + cargo clamps; `stampHblDraftFormat84LegalClause` wrap (size 3.1 / leading 4.3); pin-only section-grid restroke. Vitest `hblDraftFormat84Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; pin Custom/Manifest/Line seal demo rows without live restamp; Place of Receipt empty on pin (no live restamp unless mapped); freight footer CHENNAI / ZERO / ship-on-board demo micro-geometry; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_83 pin fidelity (2026-12-01):** Pin `fg_hbl_format83_rpm_ref_1001.pdf` (MULTI-MODAL TRANSPORT DOCUMENT / Jasper 83, 595×842×1, **no logo**, MTD @465.5,791.5, Shipment Reference label @333.5,780.5, mid-right Taken-in-charge split by H 603.5, Delivery Agent @304,566.5 / values @555.5, DRAFT @534.4,156.1, For @444.4,109.5). Defects vs user PdfReadyModal: addressLines included Route / Place of Transshipment @445,494.5; parties still pin demo (4G / AL NASER); Delivery Agent / org / phone colliding mid-right; signature used `By` instead of pin `For`; Arimo Taken-in-charge overflow; cargo wiped without restamp. Fix: `normalizeHblDraftFormat83BrandingSlots` (logo null, Delivery Agent @304,555.5 contact ≥520/<560 x≥301, signatureBy For @444.4,109.5, issuer null, empty footer); exclude FORMAT_83 from ocean blanket; keep chips y≥760 + DRAFT; agent wipe clamp x≥301 floor ≥521; hub+TEL/EMAIL + baseline-gap (hub @544.7 vs company @555.5); Consignor party stamp + floors 734/657/580; `stampHblDraftFormat83BoundChrome` DRAFT + Delivery Agent + Authorised + MTD/Ref + routing + cargo clamps; `stampHblDraftFormat83LegalClause` two-cell wrap (Taken above H 603.5 / surrender below); pin-only section-grid restroke. Vitest `hblDraftFormat83Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; bottom “In accepting this Bill of Lading…” micro-wrap; Place of Receipt empty on pin (no live restamp unless mapped); Pre-Carriage empty; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_77 cargo restamp (2026-12-01 follow-up):** Bound generate wiped pin cargo (hblDemoLeftover) without restamp. Fix: `stampHblDraftFormat77BoundChrome` restamps container/seal/marks/STC/packages/weight/CBM/freight terms into pin cells; Vitest asserts cargo band. Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_77 pin fidelity (2026-12-01):** Pin `fg_hbl_format77_rpm_ref_1225.pdf` (MULTIMODAL TRANSPORT DOCUMENT / Jasper 77, 595×842×1, logo @331×656 236.14×114 mid-right above Taken-in-charge, MTD No. / BOOKING chips, left Delivery Agent Details @27,90.5 / values @30,76.5, FOR @457.8,90.5, legal @331,643.5→540.4). Defects vs user PdfReadyModal: measured logo null; company @353,812 + addressLines on title/MTD/BOOKING (letterhead collision with org logo/contact); invented Printed By; parties still pin demo (4G / AL NASER); signature used `By` instead of pin `FOR`; Arimo Taken-in-charge overflow. Fix: `normalizeHblDraftFormat77BrandingSlots` (pin logo, left Delivery Agent @30,76.5 contact ≥45/<88 x&lt;100, signatureBy FOR @457.8,90.5, issuer null, empty footer); exclude FORMAT_77 from ocean blanket; keep chips y≥760; left wipe floor ≥22; hub+TEL/EMAIL + baseline-gap (hub @65.7 vs company @76.5); Consignor party stamp + floors 734/656/580; `stampHblDraftFormat77BoundChrome` Delivery Agent Details + Authorised + MTD/BOOKING + routing clamps; `stampHblDraftFormat77LegalClause` wrap (size 5.25 / leading 7.5); pin-only section-grid restroke (no cargo body Vs). Vitest `hblDraftFormat77Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; cargo micro-geometry / pin seal demo wipe without live restamp; MTO/DGS license glyph kept as form chrome; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_75 pin fidelity (2026-12-01 follow-up):** PdfReadyModal / bound generate left cargo blank (hblDemoLeftover wiped NIL MARKS/125 PACKAGES/… without restamp) and Destination Agent hub@613.7 was dropped by boxesOverlap pad=4 vs company@624.5 so only one contact line parked @603. Fix: FORMAT_75 addressSlots baseline-gap (like Format-1); `stampHblDraftFormat75BoundChrome` cargo/freight-terms/CBM/container/seal + FREIGHT PREPAID column; skip pin As Agency / DESTINATION AGENT labels before restamp. Vitest asserts hub+TEL stack + cargo band. Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_75 pin fidelity (2026-12-01):** Pin `fg_hbl_format75_rpm_ref_962.pdf` (Bill of lading multimodal / Jasper 75, 595×842×2, logo @388×714 111.9×54, SHIPPERS REFERENCE @302 / B/L-NO @440, DESTINATION AGENT @302,624.5, RECEIVED legal full-width @23,149.6→109.4, For…(as carrier) @303,33.6). Defects vs user PdfReadyModal: issuerCompany duplicated Destination Agent; invented Printed By; empty Ref/crowded B/L; Arimo RECEIVED cramped; pin duplicate logo @388×659 ignored. Fix: `normalizeHblDraftFormat75BrandingSlots` (pin logo, Destination Agent @302,624.5 contact ≥595/<633 x≥301, signatureBy @303,33.6, issuer null, empty footer); exclude FORMAT_75 from ocean blanket; keep chips y≥760; agent wipe clamp x≥301 floor ≥576; SHIPPER/CONSIGNEE OR ORDER/NOTIFY ADDRESS/PARTY floors 729/648/577; `stampHblDraftFormat75BoundChrome` Destination Agent + As Agency + BL/Ref + routing; `stampHblDraftFormat75LegalClause` wrap (5.25/7.5); pin-only section-grid restroke; For {org} (as carrier). Vitest `hblDraftFormat75Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; page-2; pin dual-logo paint; freight footer micro-geometry; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_72 pin fidelity (2026-12-01):** Pin `fg_hbl_format72_rpm_ref_943.pdf` (BILL OF LADING / Jasper 72, 595×842×2, logo @21×793 58×28, BOOKING @303,768.5, BL @445,768.5, FOR DELIVERY @303,632.5 / values @620.5, RECEIVED legal @305,152.1→73.7, BY/AS CARRIER, barcode @25×20 cleared). Defects vs user PdfReadyModal: addressLines included DOMESTIC ROUTING @554.5; empty BOOKING/BL when bound; Arimo RECEIVED cramped; footer DATE sample kept; Fresa barcode. Fix: `normalizeHblDraftFormat72BrandingSlots` (pin logo, FOR DELIVERY @303,620.5 contact ≥575/<630 x≥301, signatureBy null, barcode null, empty footer); exclude FORMAT_72 from ocean blanket; keep chips y≥760; agent wipe clamp x≥301 floor ≥566; hub+TEL/EMAIL; SHIPPER/EXPORTER party label + floors 719/645/567; `stampHblDraftFormat72BoundChrome` FOR DELIVERY + BY/AS CARRIER + BOOKING/BL + routing clamps; `stampHblDraftFormat72LegalClause` wrap (size 5.5 / leading 8); pin-only section-grid restroke. Vitest `hblDraftFormat72Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; page-2; liability micro-wrap; freight PREPAID demo wipe without live restamp; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_70 pin fidelity (2026-12-01):** Pin `fg_hbl_format70_rpm_ref_933.pdf` (MULTIMODAL TRANSPORT DOCUMENT / Jasper 70, 595×842×2, **no logo**, BL/MTD @465.5,791.5, Shipping Ref @473.3,776.5, mid-right Taken-in-charge @303,585.6→529.3, BL Status DRAFT @300,151.6, left Delivery Agent @24,97.5, For @460.1,97.5). Defects vs user PdfReadyModal: measured company @353,812 + addressLines on BL chips crowded title; invented Printed By; Arimo legal cramped; invented cargo Vs (pin has none); BL Status DRAFT floating without restamp; Delivery Agent blank. Fix: `normalizeHblDraftFormat70BrandingSlots` (logo null, left Delivery Agent @24,82.5 contact ≥55/<95, signatureBy For @460.1,97.5, empty footer); exclude FORMAT_70 from ocean blanket; keep chips y≥760; left wipe floor ≥35; hub+TEL/EMAIL; skip legal + BL/Ref demo glyphs; Shipper party floors 733/661/580; `stampHblDraftFormat70BoundChrome` BL Status DRAFT + Delivery Agent + Authorised + BL/Ref + routing clamps; `stampHblDraftFormat70LegalClause` wrap (size 5.25 / leading 7.5); pin-only section-grid restroke (no cargo Vs). Vitest `hblDraftFormat70Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; page-2 continuation; cargo header micro-geometry; pin seal/cargo demo wipe without live restamp; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_69 pin fidelity (2026-12-01):** Pin `fg_hbl_format69_rpm_ref_931.pdf` (MULTIMODAL TRANSPORT DOCUMENT OR PORT TO PORT / Jasper 69, 595×842×2, logo @300×612.95 271×128.05, DRAFT @521.4,801.9, NOT NEGOTIABLE @23,792.6, left Delivery Agent @23,180.4, BL @303,538.4, For : @441.1,72.5). Defects vs user PdfReadyModal: measured logo null; company @353,812 + addressLines on title/DRAFT; invented Printed By; empty/misplaced BL when bound (hblNo on label; shipper slot on cargo @370.4); ocean blanket risked title/DRAFT/logo; Delivery Agent is bottom LEFT (not mid-right); signature used `By` instead of pin `For :`; party floors / V 298.5 nicked by wipes. Fix: `normalizeHblDraftFormat69BrandingSlots` (pin logo, left Delivery Agent @23,166.4 contact ≥120/<178 x&lt;100, signatureBy For : @441.1,72.5, empty footer); exclude FORMAT_69 from ocean blanket; keep title/DRAFT/NOT NEGOTIABLE y≥780; left wipe floor ≥115 (not x≥301); hub+TEL/EMAIL; Consignor party stamp + floors (719/643/565); `stampHblDraftFormat69BoundChrome` DRAFT + NOT NEGOTIABLE + Delivery Agent + BL + routing clamps; section-grid restroke (pin Hs/Vs). Vitest `hblDraftFormat69Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; page-2 back terms; cargo/CONTAINER INFO micro-geometry; Notify2 demo wipe without live field; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_67 pin fidelity (2026-12-01):** Pin `fg_hbl_format67_rpm_ref_915.pdf` (MULTIMODAL TRANSPORT DOCUMENT / Jasper 67, 595×842×1, logo @318×656 236×114, DRAFT @473.2,809.1, Delivery Agent @304,566.5, MTD @465.5,791.5, Ref @470.2,776.5, FOR @440.5,97.5). Defects vs user PdfReadyModal: measured logo null; invented Printed By; empty/misplaced MTD/Ref when bound (referenceNo on label; no hblNo slot; shipper slot on Particulars); ocean blanket risked title/chips/legal/Delivery Agent; Arimo Taken-in-charge overflow; signature used `By` instead of pin `FOR`; long POD clipped past V 160.5. Fix: `normalizeHblDraftFormat67BrandingSlots` (pin logo, Delivery Agent @304,555.5 contact ≥520/<565 x≥301, signatureBy FOR @440.5,97.5, empty footer); exclude FORMAT_67 from ocean blanket; keep chips y≥760; agent wipe clamp x≥301 floor ≥521; hub+TEL/EMAIL; skip MTD/Ref demo + legal glyphs; Consignor party stamp + floors; `stampHblDraftFormat67BoundChrome` DRAFT + Delivery Agent + MTD/Ref + routing values clamped to cell maxW; `stampHblDraftFormat67LegalClause` wrap (size 4.75 / leading 6.7); section-grid restroke. Vitest `hblDraftFormat67Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; cargo micro-geometry; pin SHIPPED ON BOARD demo date wipe without live field; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_66 layout / Notify–grid (2026-12-01 follow-up 2):** PdfReadyModal still showed Notify address struck by a rule, Delivery Agent name/office sparse in cell, mid-grid Vs staggered, cargo columns weak. Pin dump: **H 635.5 is 297→575 only** (our restroke drew full-width and sliced Notify); pin has **no routing V 160.5 / V 348** (we invented them → stagger vs cargo V 142.5/231.5); Delivery Agent chrome had only 2 addressLines so hub parked near cell floor. Fix: pin-faithful `strokeHblDraftFormat66SectionGrid` (right-only H 635.5, cargo Vs 142.5/231.5/444.5/514.5, drop invented routing Vs); party stamp floors Notify≥608 / Consignee≥672 / Exporter≥738 + routing sample exclude; Delivery Agent **3 pin rows** 707.1/697.8/688.4 with separate TEL/EMAIL. Vitest: no Notify on H 635.5, agent stack inside cell, mid-grid coords, legal gaps still ≥ fontSize. Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_66 bottom collapse (2026-12-01 follow-up):** PdfReadyModal still showed FREIGHT/legal/signature band squashed. Dump pin vs gen (595×862 unchanged): pin legal baselines 232.6→168.3 gap≈8 @6pt; root causes (1) mis-extracted `shipper` fieldSlot @369,192.4 (word “shipper” inside Received clause) stretched `collectHblPartyBands` through freight → skipped FREIGHT RATES/PREPAID/COLLECT/Carrier policy; (2) legal restamp used `drawText` `maxWidth` after wrap → pdf-lib re-wrap at lineHeight≈fontSize could stack; (3) pin AS AGENT double-drawn with unbound restamp; (4) ocean `^By$` skip erased signature BY @131.5; (5) `hblDemoLeftover` `^COLLECT$` ate freight column header. Fix: ignore party fieldSlots with `y < heightPt*0.35`; band-skip legal glyphs + wipe right cell only; Arimo **size 5.25 / leading 8** (no maxWidth on draw); skip pin AS AGENT; keep FORMAT_66 BY; keep FORMAT_66 COLLECT header. Vitest asserts FREIGHT/BY/COLLECT + consecutive right-band baseline gap ≥ fontSize + single AS AGENT. Not `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_66 pin fidelity (2026-12-01):** Pin `fg_hbl_format66_rpm_ref_916.pdf` (DRAFT BILL OF LADING, 595×862×1, logo @21×802 78.7×38, DRAFT @312,806.7, Delivery Agent @299,726.7, B/L @438,777.2, Export Ref MBLCOPY @299,748.5, AS AGENT @299,116.5). Defects vs user PdfReadyModal: measured logo null; addressLines included POINT STATE OF ORIGIN; invented Printed By; empty B/L / Export Ref when bound (hblNo on title; referenceNo on label); ocean blanket risked chips/Delivery Agent; Arimo Received legal overflow; numbered Exporter/CONSIGNEE/NOTIFY labels missed by party stamp. Fix: `normalizeHblDraftFormat66BrandingSlots` (pin logo, Delivery Agent @299,716.5 contact ≥680/<725 x≥297, signatureBy null, empty footer); exclude FORMAT_66 from ocean blanket; keep chips y≥740; agent wipe clamp x≥301 floor ≥665; hub+TEL/EMAIL; Exporter party label support; `stampHblDraftFormat66BoundChrome` DRAFT + BILL OF LADING + Delivery Agent + AS AGENT + BL/Ref; `stampHblDraftFormat66LegalClause` wrap; section-grid restroke. Vitest `hblDraftFormat66Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; cargo/routing micro-geometry; POINT STATE OF ORIGIN demo wipe without live origin field; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_65 pin fidelity (2026-12-01):** Pin `fg_hbl_format65_rpm_ref_913.pdf` (MULTI-MODAL TRANSPORT DOCUMENT / Jasper 65, 595×842×1, logo @350×660 182.3×88, DRAFT @474,132.7, Delivery Agent @306,590.5, HBL chip @499,753.8, For @343,85.5). Defects vs user PdfReadyModal: addressLines included Mode/Route @520.5; issuerCompany duplicated Delivery Agent; invented Printed By; empty/misplaced HBL when bound (fieldSlot past chip; shipper slot on Particulars); ocean blanket risked title/chips/legal/Delivery Agent; Arimo Taken-in-charge overflow; Fresa MTO/DGS crumbs. Fix: `normalizeHblDraftFormat65BrandingSlots` (pin logo, Delivery Agent @306,577.5 contact ≥520/<590 x≥301, signatureBy For @343,85.5, empty footer); exclude FORMAT_65 from ocean blanket; keep title/chips y≥740; agent wipe clamp x≥301 floor ≥521; hub+TEL/EMAIL; skip MTO/HBL demo + legal glyphs; Consignor party stamp; `stampHblDraftFormat65BoundChrome` DRAFT + Delivery Agent + HBL; `stampHblDraftFormat65LegalClause` Taken + MTD surrender wrap; section-grid restroke. Vitest `hblDraftFormat65Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; cargo micro-geometry; SHIPPED ON BOARD demo wipe without live date field; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_64 pin fidelity (2026-12-01):** Pin `fg_hbl_format64_rpm_ref_909.pdf` (Bill of Lading / Jasper 64, 595×842×2, logo @384×741 107.7×52, DRAFT @275,808.4, Delivery Agent @303,650.7, B/L value @489.5,549.5, signature by @324,33.3). Same family as Format-41 with lower freight/signature band (H 161 / 84.5). Defects vs user PdfReadyModal: addressLines included Place of issue @570.7; invented Printed By; empty B/L when bound (hblNo fieldSlot on title @376,696.6); ocean blanket risked title/ICC/Delivery Agent; Arimo Received legal overflow; Fresa MTO/DGS + FMC crumbs under logo. Fix: `normalizeHblDraftFormat64BrandingSlots` (pin logo, Delivery Agent @302,638.5 contact ≥615/<650 x≥301, signatureBy by @324,33.3, empty footer); exclude FORMAT_64 from ocean blanket; agent wipe clamp x≥301 floor ≥616; hub+TEL/EMAIL; skip MTO/FMC + legal glyphs; `stampHblDraftFormat64BoundChrome` DRAFT + Delivery Agent + BL; `stampHblDraftFormat64LegalClause` wrapped; section-grid restroke. Vitest `hblDraftFormat64Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; page-2 back terms; cargo micro-geometry; pin decorative Fresa footer mark @376,41 not painted by measured face; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_63 pin fidelity (2026-12-01):** Pin `fg_hbl_format63_rpm_ref_895.pdf` (Bill of Lading OR COMBINED TRANSPORT, 595×842×2, logo @322×632.8 251×121.2, DRAFT @214,175.4, NON-NEGOTIABLE @426,168). Defects vs user PdfReadyModal: measured logo null; Delivery apply-to FRESA DEMO; invented Printed By; hblNo fieldSlot on title (pin value PLMAAJEA @424,782.7); Arimo NAFL legal overflow; pin has As Agents + CMA CGM (no For/By org); **title collision** — pin `Bill of Lading` @165,799.3 size 18 beside `FOR COMBINED…` @272,800.8 size 8, Arimo 18pt ends ~279 overlapping FOR. Fix: `normalizeHblDraftFormat63BrandingSlots` (pin logo, apply-to org @323,594.5 contact ≥555/<600 x≥321, signatureBy null, empty footer); exclude FORMAT_63 from ocean blanket; keep title/BL y≥770; agent wipe clamp x≥321 floor ≥556; skip pin title glyphs + `stampHblDraftFormat63BoundChrome` fitted Bill (maxRight 269) + FOR restamp + DRAFT + NON-NEGOTIABLE + Delivery label + As Agents + BL; `stampHblDraftFormat63LegalClause` NAFL wrap; section-grid restroke. Vitest `hblDraftFormat63Generate.test.ts` + brandingChrome (title non-overlap assert). Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo (Bill slightly smaller than pin 18); page-2 back terms; cargo micro-geometry; CMA CGM carrier sample under As Agents; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_61 pin fidelity (2026-12-01):** Pin `fg_hbl_format61_rpm_ref_887.pdf` (BILL OF LADING / FOR COMBINED TRANSPORT, 595×842×1, logo @303×618 265.1×128 above Delivery Agent, DRAFT @459.7,775.6). Defects vs user PdfReadyModal: measured logo null; empty BL No when bound (value shares label row @500,760.5); addressLines included Mode/Means @544.5 + Number of Original; invented Printed By; ocean blanket risked title/DRAFT/BL/Delivery Agent; Arimo LAW overflow past V 298.5; pin has no signature (do not invent By/For). Fix: `normalizeHblDraftFormat61BrandingSlots` (pin logo, Delivery Agent @303,597.5 contact ≥555/<605 x≥301, signatureBy null, empty footer); exclude FORMAT_61 from ocean blanket; keep chips/title y≥745; agent wipe clamp x≥301 floor ≥556; hub+TEL/EMAIL; `stampHblDraftFormat61BoundChrome` DRAFT + Delivery Agent + BL/Ref; `stampHblDraftFormat61LegalClause` LAW wrap; Consignor party stamp; section-grid restroke. Vitest `hblDraftFormat61Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; cargo micro-geometry; Shipment Reference chip label geometry; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_60 pin fidelity (2026-12-01):** Pin `fg_hbl_format60_rpm_ref_881.pdf` (COMBINED TRANSPORT DOCUMENT BILL OF LADING, 595×842×1, logo @341×675 192.6×93, DRAFT @483.2,799.2 — same Combined Transport grid as Format-46). Defects vs user PdfReadyModal: empty Reference # / Bill of Lading No when bound (hblNo fieldSlot on title @172,798.1; referenceNo on label); measured issuerCompany duplicated Delivery Agent; invented Printed By; signature used `By` instead of pin `For` @333,93.5; ocean blanket risked BL/Reference/Delivery Agent; Arimo RECEIVED overflow risk. Fix: `normalizeHblDraftFormat60BrandingSlots` (pin logo, Delivery Agent @317,580.5 contact ≥550/<590 x≥314, signatureBy For @333,93.5, empty footer, no issuer); exclude FORMAT_60 from ocean blanket; keep chips y≥760; agent wipe clamp x≥314 floor ≥516; hub+TEL/EMAIL; `stampHblDraftFormat60BoundChrome` DRAFT + Delivery Agent + BL @444 + Reference @316; `stampHblDraftFormat60LegalClause` wrapped; section-grid restroke. Vitest `hblDraftFormat60Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; cargo micro-geometry; FILE # stays blank (no live file field); no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_59 pin fidelity (2026-12-01):** Pin `fg_hbl_format59_rpm_ref_872.pdf` (MULTIMODAL TRANSPORT DOCUMENT / Jasper 59, 595×842×2, logo @386×705 101.5×49, DRAFT @473.2,792.1). Defects vs user PdfReadyModal: empty Shipment Reference / MTD chips when bound (referenceNo fieldSlot on label; no hblNo slot); measured company/addressLines on MUMBAI/INDIA under logo (Delivery Agent is bottom LEFT combined run @22,84.5); invented Printed By; signature used `By` instead of pin `FOR` @439.5,97.5; ocean blanket risked DRAFT/MTD chips/Taken-in-charge; Arimo Taken-in-charge overflow past V 575; Fresa MTO/DGS + Mumbai phone crumbs; logo/agent/signature wipes nick section borders; bound generate stamped Consignee/Notify but not shipper because pin label is **Consignor** (same class as Format-26/53). Fix: `normalizeHblDraftFormat59BrandingSlots` (logo pin box, issuer @386,694 + Tel/Email above legal, left Delivery Agent @22,73.7 contact ≥50/<80, signatureBy FOR @439.5,97.5, empty footer); exclude FORMAT_59 from ocean blanket; keep chips y≥750; left wipe floor ≥33; hub+TEL/EMAIL; skip pin Delivery Agent/MTO/Mumbai/BL demo glyphs; `stampHblDraftFormat59BoundChrome` DRAFT + Delivery Agent + Authorised + BL/Ref; `stampHblDraftFormat59LegalClause` wrapped; party stamp via `stampHblPartyBlock(..., 'Consignor', …)` + Notify Address regex; section-grid restroke. Vitest `hblDraftFormat59Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; page-2 back terms; cargo micro-geometry; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_56 pin fidelity (2026-12-01):** Pin `fg_hbl_format56_rpm_ref_838.pdf` (BILL OF LADING NOT NEGOTIABLE, 595×842×1, logo @321×631 232.8×110 mid-right above H 624 — pin 7th Sea mark, no issuer under logo; DRAFT @414.7,554). Defects vs user PdfReadyModal: measured logo null → default fallback + org logo layered over 7th Sea; company @353,812 + addressLines on BL chips; Delivery Agent blank; invented Printed By; ocean blanket risked BL chips/RECEIVED/DRAFT; Arimo RECEIVED/Singapore/WITNESS overflow risk; hblNo fieldSlot on legal. Fix: `normalizeHblDraftFormat56BrandingSlots` (pin logo box, left Delivery Agent @23,82.5 contact ≥55/<90, signatureBy By @301,34.7, empty footer, no issuer); exclude FORMAT_56 from ocean blanket; keep chips y≥740; left wipe floor ≥22; hub+TEL/EMAIL; full logo-cell clear before org paint; `stampHblDraftFormat56BoundChrome` DRAFT + Delivery Agent + BL/Ref; `stampHblDraftFormat56LegalClause` RECEIVED + Singapore law + WITNESS wrapped; Consignor party stamp; section-grid restroke. Vitest `hblDraftFormat56Generate.test.ts` + brandingChrome (28/28 with suite). Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; cargo micro-geometry; bound cargo demo wipe without live restamp; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_55 pin fidelity (2026-12-01):** Pin `fg_hbl_format55_rpm_ref_824.pdf` (MULTIMODAL TRANSPORT DOCUMENT / BILL OF LADING, 595×842×1, logo @332×547.2 242×116.8 mid-right, no issuer under logo). Defects vs user PdfReadyModal: measured logo null + company @353,812 + addressLines on title/MTD/Ref (layered/distorted letterhead); left For Delivery Apply to blank/weak; signature used `By` instead of pin `For` @460.1,85.5; invented Printed By; ocean blanket risked title/chips/logo; hblNo/referenceNo fieldSlots mis-anchored. Date of Period of Delivery showing JEBEL ALI is **pin sample** (same text as Place of Delivery @505.5,207) — not a live date field; when entityBound demo is wiped and cell stays empty (do not restamp POD). Triple FREIGHT PREPAID is on the pin; bound generate wipes those demo runs. Fix: `normalizeHblDraftFormat55BrandingSlots` (pin logo box, left For Delivery @84,123.5 contact ≥95/<130, signatureBy For @460.1,85.5, empty footer, no issuer); exclude FORMAT_55 from ocean blanket; keep chips y≥750; left wipe floor ≥52; hub+TEL/EMAIL; `stampHblDraftFormat55BoundChrome` For Delivery + Authorised + BL/Ref @461; Consignor party stamp; section-grid restroke (pin charge rows 269.5→144.5). Vitest `hblDraftFormat55Generate.test.ts` + brandingChrome (27/27 with suite). Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; cargo/charges micro-geometry; no `periodOfDelivery` live field; bound cargo demo wipe without live restamp; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_54 pin fidelity (2026-12-01):** Pin `fg_hbl_format54_rpm_ref_821.pdf` (BILL OF LADING FOR MULTIMODAL TRANSPORT OR PORT TO PORT SHIPMENT, 595×842×1, logo @362×647 150.3×71 mid-right above H 646.5, no issuer under logo). Defects vs user PdfReadyModal: measured company @362,636 crowded under logo into For Delivery; addressLines empty + wipe @303,611.3; invented Printed By @ y≈22; signatureBy @44.5 (pin For @56.5); blank B/L No when bound (hblNo fieldSlot on title @92,797.2; pin value @430,769.3); ocean blanket risked Country/BL/F-Agent chips + For Delivery; Arimo Jurisdiction @6pt overflow risk; section borders nicked by wipes. Fix: `normalizeHblDraftFormat54BrandingSlots` (pin logo box, For Delivery org @303,623.4 contact ≥575/<635 x≥301, signatureBy For @302,56.5, empty footer, no issuer); exclude FORMAT_54 from ocean blanket; keep chips y≥740; agent wipe clamp x≥301 floor ≥538; hub+TEL/EMAIL; `stampHblDraftFormat54BoundChrome` For Delivery + wipe Origin/BL demo + live BL/Ref; `stampHblDraftFormat54LegalClause` wrapped; section-grid restroke. Vitest `hblDraftFormat54Generate.test.ts` + brandingChrome (26/26 with suite). Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; cargo/charges micro-geometry; Country of Origin stays blank (no live origin field); no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_53 pin fidelity (2026-12-01):** Pin `fg_hbl_format53_rpm_ref_819.pdf` (MULTIMODAL TRANSPORT DOCUMENT / BILL OF LADING, 595×842×1, logo @332×547.2 242×116.8 mid-right, no issuer under logo). Defects vs user PdfReadyModal: measured logo null + company/addressLines on title/MTD/Shipment Ref (crowded letterhead); For Delivery Apply to LEFT blank; ocean blanket risked title/chips/logo; invented Printed By; party "Consignor / Shipper"; hblNo on title. Fix: `normalizeHblDraftFormat53BrandingSlots` (pin logo box, left For Delivery @84,112.4 contact ≥80/<120, signatureBy For @444.4,73.5, empty footer, no issuer); exclude FORMAT_53 from ocean blanket; keep title/chips y≥750; left wipe floor ≥52 (not x≥301); hub+TEL/EMAIL; `stampHblDraftFormat53BoundChrome` For Delivery + Authorised + BL/Ref; section-grid restroke; Consignor party stamp. Vitest `hblDraftFormat53Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; cargo/charges micro-geometry; large logo cell fit for tall org marks; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_52 pin fidelity (2026-12-01):** Pin `fg_hbl_format52_rpm_ref_804.pdf` (BILL OF LADING / MULTI-MODAL TRANSPORT DOCUMENT, 595×842×2, logo @395×695 84.9×41, DRAFT @545.9,797.7). Defects vs user PdfReadyModal: Destination Agent blank (measured company sat on issuer; FMC/addressLines wrong); ocean blanket risked DRAFT/MTD chips/Destination Agent; invented Printed By @ y≈22; pin Destination Agent @613.7 clips under H 622.5 with Arimo; Taken-in-charge legal @6pt overflow risk; hblNo fieldSlot on title. Fix: `normalizeHblDraftFormat52BrandingSlots` (logo, issuer @380.1,685.7 + Tel/Email, Destination Agent @303,600 contact ≥575/<607 x≥301, signatureBy For @460,82.7, empty footer); exclude FORMAT_52 from ocean blanket; skip pin Destination Agent glyph + opaque wipe + restamp @610 after section restroke; `stampHblDraftFormat52BoundChrome` DRAFT + BL/Ref + crumb wipe; `stampHblDraftFormat52LegalClause` wrapped; party label regex for Consignee ( or order) / Notify Address. Vitest `hblDraftFormat52Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; page-2 back terms; cargo micro-geometry; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_51 Delivery Agent clip (2026-12-01):** PdfReadyModal still showed clipped "Delivery Agent" under H 576.5 — pin glyph @567.5 kept painting (weak wipe) and 564.5 restamp still tight for Arimo. Fix: skip `isFormat51DeliveryAgentLabelGlyph`; opaque pin wipe `FORMAT_51_DELIVERY_AGENT_PIN_WIPE` @301,558 140×17.5 (top ≤575.5); restamp label @**561**; nudge org stack to 552/543/534; restamp again after section-grid restroke. Vitest asserts no baseline ≥566 + headroom ≥ size+1. Not accepted.
- **HBL_DRAFT_REPORT_FORMAT_51 pin fidelity (2026-12-01):** Pin `fg_hbl_format51_rpm_ref_790.pdf` (MULTIMODAL TRANSPORT DOCUMENT / Jasper 51, 595×842×1, logo @352×660 167.8×81, DRAFT @433.4,750.5). Defects vs user PdfReadyModal: ocean blanket risked MTD/Ref chips + Received legal + Delivery Agent; measured addressLines wrongly included Mode/Means @511.5 / Route / FCL @498.5; invented Printed By @ y≈22 nicks AS AGENTS; signature used `By` instead of pin `FOR` @455.8,98.5; party label "Shipper / Consignor" needed section recognition; mis-anchored hblNo fieldSlot on legal; Arimo Received @4pt overflow risk past V 575 into agent; pin Delivery Agent @567.5 only ~9pt under H 576.5 so Arimo + wipe pad nicked the cell top. Fix: `normalizeHblDraftFormat51BrandingSlots` (logo pin box, Delivery Agent org contact x≥301, signatureBy FOR @455.8,98.5, empty footer, no issuer); exclude FORMAT_51 from ocean blanket; keep MTD chips y≥770; agent wipe clamp x≥301; hub+TEL/EMAIL; bound chrome + legal wrap + section-grid restroke; party label regex. Vitest `hblDraftFormat51Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; cargo micro-geometry; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_50 pin fidelity (2026-12-01):** Pin `fg_hbl_format50_rpm_ref_789.pdf` (DRAFT HBL, 595×842×1, logo @301×698.7 69×33.3). Defects vs user PdfReadyModal: measured issuerCompany sat on Destination Agent; invented Printed By @ y≈22 nicks "(as agents on behalf of carrier)"; ocean blanket risked DRAFT HBL / CARRIER / Destination Agent; Arimo 3.3pt fine-print overflow risk; party labels "CONSIGNEE OR ORDER" / "NOTIFY ADDRESS & PARTY" needed section recognition. Fix: `normalizeHblDraftFormat50BrandingSlots` (logo, carrier issuer @372,732.4 + Tel/Email, Destination Agent @311,634.5 contact ≥610/<643 x≥301, signatureBy For @256,44.5, empty footer); exclude FORMAT_50 from ocean blanket; agent wipe clamp x≥301; `stampHblDraftFormat50BoundChrome` Destination Agent + as-agents + BL; `stampHblDraftFormat50LegalClause` wrapped ~3.1pt above H 70.5; section-grid restroke; party label regex. Vitest `hblDraftFormat50Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; cargo micro-geometry; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_49 pin fidelity (2026-12-01):** Pin `fg_hbl_format49_rpm_ref_787.pdf` (HOUSE BILL OF LADING, 595×842×1, logo @361×631 151.2×73). Defects vs user PdfReadyModal: Arimo disclaimer truncated mid-sentence ("…fully endorsed i"); invented `By {org}` instead of name under "For and on behalf of"; ocean blanket risked BL/Customs chips + HOUSE BILL; Delivery Agent is bottom-left For Delivery apply-to; invented Printed By nicks As Agent; Fresa Mumbai phone under logo. Fix: `normalizeHblDraftFormat49BrandingSlots` (logo, issuer under logo + Tel/Email, left For Delivery agent ≥50/<90, signatureBy name-only @403,99.5, empty footer); exclude FORMAT_49 from ocean blanket + left-company nullify; `stampHblDraftFormat49BoundChrome` For Delivery / For and on behalf of / As Agent / BL; `stampHblDraftFormat49LegalClause` wrapped @7pt above H 171.5 ending "exchagne for the goods"; section-grid restroke. Vitest `hblDraftFormat49Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; cargo micro-geometry; no pixel raster harness.
- **HBL_DRAFT_REPORT_FORMAT_48 pin fidelity (2026-12-01):** Pin `fg_hbl_format48_rpm_ref_786.pdf` (Combined Transport BILL OF LADING, 595×842×1, logo @302×661.8 265×125.2, DRAFT @537.7,810). Defects vs pin: measured logo null + company/addressLines on title/Booking/BL chips; ocean blanket risked DRAFT/chips/RECEIVED; Delivery Agent is bottom LEFT @23,169.4 (not mid-right); invented Printed By @ y≈22 nicks bottom carriage-by-sea + sales@fresa.io; Arimo RECEIVED/tariff/bottom legal overflow risk; signature pin is `For,` @312.8,107.5. Fix: `normalizeHblDraftFormat48BrandingSlots` (logo pin box, left agent contact ≥140 / <180 x&lt;100, signatureBy For, empty footer); exclude FORMAT_48 from ocean blanket; keep chips y≥790; hub+TEL/EMAIL; left wipe floor ≥103 (not x≥301); `stampHblDraftFormat48BoundChrome` DRAFT + Delivery Agent + BL/Booking; three legal clips (RECEIVED / tariff / bottom); full logo-cell clear; `strokeHblDraftFormat48SectionGrid`. Vitest `hblDraftFormat48Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; cargo micro-geometry; true pixel raster harness not run.
- **HBL_DRAFT_REPORT_FORMAT_47 MTD-surrender next box (2026-12-01):** Pin mid-right is two cells split by H 602.5 — Taken-in-charge (645.5→602.5, baselines 638.6→606.4) then "One of the MTD… void" (602.5→576.5, baselines 595.6→579.5). Combined wrap put surrender into the upper cell. Fix: `FORMAT_47_TAKEN_CLIP` + `FORMAT_47_MTD_SURRENDER_CLIP` restamp separately; Vitest asserts surrender y&lt;602.5 and y&gt;576.5 with no "must be surrendered" above the divider. Not accepted.
- **HBL_DRAFT_REPORT_FORMAT_47 pin fidelity (2026-12-01):** Pin `fg_hbl_format47_rpm_ref_785.pdf` (MULTI-MODAL TRANSPORT DOCUMENT, 595×842×1, logo @385×721 101.5×49). Defects vs pin / user PdfReadyModal: ocean-HBL blanket risked MTD chips + mid-right Taken-in-charge legal + Delivery Agent; measured addressLines wrongly included Place of Delivery / Modes @510.5 / FCL @497.5; invented Printed By @ y≈22 nicked Authorised Signatory; signature used `By` instead of pin `For` @312,97.5; Fresa Registration No / Mumbai phone crumbs under logo; Arimo legal @6pt overflow risk past V 575 into agent; logo/agent/signature wipes nick section borders. Fix: `normalizeHblDraftFormat47BrandingSlots` (logo pin box, Delivery Agent @304,555.5 contact ≥520 / <560 x≥301, signatureBy For @312,97.5, empty footer, no issuer); exclude FORMAT_47 from ocean blanket; keep MTD chips y≥770; agent wipe clamp x≥301; hub+TEL/EMAIL; skip MTO/Registration + letterhead crumbs; `stampHblDraftFormat47BoundChrome` Delivery Agent + MTD/Ref; `stampHblDraftFormat47LegalClause` wrapped @5.5pt above agent; full logo-cell clear; `strokeHblDraftFormat47SectionGrid` post-branding. Vitest `hblDraftFormat47Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; cargo micro-geometry; true pixel raster harness not run; no DRAFT on pin.
- **HBL_DRAFT_REPORT_FORMAT_46 pin fidelity (2026-12-01):** Pin `fg_hbl_format46_rpm_ref_781.pdf` (Combined Transport BILL OF LADING, 595×842×1, logo @341×675 192.6×93, DRAFT @483.2,799.2). Defects vs pin / user PdfReadyModal: Arimo RECEIVED runs @6pt overflowed past content right (~565) into empty right band; ocean blanket risked Delivery Agent / Place of Delivery; measured issuerCompany duplicated agent; invented Printed By @ y≈22 nicked CARRIER'S RECEIPT / For line; hblNo fieldSlot on title @172,798.1. Fix: `normalizeHblDraftFormat46BrandingSlots` (logo pin box, Delivery Agent @317,580.5 contact ≥550 / <590 x≥314, signatureBy For @333,93.5, empty footer, no issuer); exclude FORMAT_46 from ocean blanket; agent wipe clamp x≥314; hub+TEL/EMAIL; `stampHblDraftFormat46BoundChrome` DRAFT + Delivery Agent + BL @444,773.7; `stampHblDraftFormat46LegalClause` wrapped @5.5pt ≤563; full logo-cell clear before paint; `strokeHblDraftFormat46SectionGrid` post-branding. Vitest `hblDraftFormat46Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`. Remaining gaps: Arial vs Arimo; cargo micro-geometry; title clamp if long org names; true pixel raster harness not run.
- **HBL_DRAFT_REPORT_FORMAT_45 pin fidelity (2026-12-01):** Pin `fg_hbl_format45_rpm_ref_776.pdf` (Jasper 45 / NON NEGOTIABLE, 595×838×1, logo @300×661.24 275×132.76). Defects vs pin / user PdfReadyModal: measured `logo` null (pin has large FRESA DEMO mark in right letterhead cell); ocean-HBL glyph skip erased `For Delivery of Goods, please apply to:`; invented Printed By @ y≈22 nicked RECEIVED legal / AS CARRIER; combined pin `B/L No. PLMAAJEA…` fieldSlot mid-glyph; bottom `CMA CGM` carrier wiped as sample with no restamp; logo/agent wipes nick section borders. Fix: `normalizeHblDraftFormat45BrandingSlots` (logo pin box, Delivery Agent @303,632.5 contact ≥600 / <643 x≥301, no issuer under logo, empty footer, signatureBy null); exclude FORMAT_45 from ocean blanket; agent wipe clamp x≥301; Format-42-style Agent hub+TEL/EMAIL lines; `stampHblDraftFormat45BoundChrome` For Delivery + NON NEGOTIABLE + BL @402,802.9 + carrier @379,36.5; `strokeHblDraftFormat45SectionGrid` post-branding. Vitest `hblDraftFormat45Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_45 RECEIVED overflow + logo (2026-12-01):** User PdfReadyModal: Arimo RECEIVED clause @7pt bled past V 230.5 into middle signature columns; local logo sometimes empty in the large letterhead cell. Root: measured long runs drawn at pin size without wrap; logo slot was correct but paint needed a full-cell wipe before embed. Fix: skip `isFormat45LegalGlyph` (x<228, y 20–90); `stampHblDraftFormat45LegalClause` wrapped @6.2pt (fallback 5.5) clip x=21 maxW=206 topY=83.5 bottomY=22; wipe full logo box before `drawOrgLogoInSlot`. Vitest asserts legal ends ≤229 + paintImageXObject when logoUrl data-URL. Not accepted. Remaining gaps: Arial vs Arimo; empty logo when no logoUrl and commercial fetch fails; page height 838; no DRAFT on pin; cargo/freight micro-geometry; no raster harness.
- **HBL_DRAFT_REPORT_FORMAT_44 pin fidelity (2026-12-01):** Pin `fg_hbl_format44_rpm_ref_771.pdf` (Combined Transport / BILL OF LADING, 595×842×1, logo @375×732 124.3×60). Defects vs pin / user PdfReadyModal: ocean-HBL glyph skip erased Bill of Lading No. / Agent at Destination; measured addressLines included Vessel / Voyage No. @567.5 (wipes erased routing labels); phone wipe @315.5×680.6 width 242 nicked V 299.5; invented Printed By @ y≈22 nicked Place and Date / DRAFT; hblNo fieldSlot near title @333,812.8; logo/issuer/agent/signature wipes nick section borders. Fix: `normalizeHblDraftFormat44BrandingSlots` (logo pin box, issuer under logo @380.8,723.5 + Tel/Email, Agent @303,628.5 contact ≥580 / <638 x≥301, signatureBy @330,66.5, empty footer); exclude FORMAT_44 from ocean blanket; agent wipe clamp x≥301; Format-42-style Agent hub+TEL/EMAIL lines; protect `Agent at Destination`; `stampHblDraftFormat44BoundChrome` DRAFT + Agent label + BL @385,798.3; `strokeHblDraftFormat44SectionGrid` post-branding (pin stroked Hs/Vs only — cargo body uses filled cell rects). Vitest `hblDraftFormat44Generate.test.ts` + brandingChrome (16/16 with suite). Not MASTER_PROMPT `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_43 pin fidelity (2026-12-01):** Pin `fg_hbl_format43_rpm_ref_754.pdf` (Jasper 43 SGSIN / BILL OF LADING, 595×842×1, logo @363×702 149.1×72). Defects vs pin: ocean-HBL glyph skip erased mid-right Received-by-the-Carrier legal; measured `company` under logo @363,691 invented chrome into the legal gap (pin Delivery Agent is BOTTOM LEFT @23,156.1); invented Printed By @ y≈22 nicked Singapore LAW / Note; hblNo fieldSlot on legal text @373,646.4; Arimo legal @7pt / law @5pt overflow risk past V 575 / V 383.5; logo/agent wipes nick section borders. Fix: `normalizeHblDraftFormat43BrandingSlots` (logo pin box, left Delivery Agent ≥131 / <162, empty footer, no under-logo company); exclude FORMAT_43 from ocean blanket; address wipe floor ≥131 (not x≥301 — agent is left of V 383.5); `stampHblDraftFormat43BoundChrome` DRAFT + DRAFT BILL OF LADING + Delivery Agent + BL @454,801.5; `stampHblDraftFormat43LegalClause` wrapped legal + Singapore law + Note; `strokeHblDraftFormat43SectionGrid` post-branding. Vitest `hblDraftFormat43Generate.test.ts` + brandingChrome (15/15 with suite). Not MASTER_PROMPT `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_42 letterhead + BL chip (2026-11-30):** User PdfReadyModal: long `Email:` under left issuer ran into logo @121; title/BL chip crowded (Arimo MULTIMODAL past V 435.5 + pin sequence `1` under value). Root: issuer Tel/Email fallback when `issuerAddressLines=[]` used maxWidth 220; title drawn at pin size without clamp. Fix: FORMAT_42 name-only issuer (no Tel/Email; width ≤ logo.x−4); restamp title @x=303 with `TITLE_RIGHT=431` + fit budget maxW−3 (pdfjs ~2–3pt wider than pdf-lib); wipe BL chip + skip pin `1` when bound; exclude FORMAT_42 from generic blAnchor. Vitest 14/14: title ends ≤434, live BL ≥435, no left Tel/Email into logo. Not accepted.
- **HBL_DRAFT_REPORT_FORMAT_42 pin fidelity (2026-11-30):** Pin `fg_hbl_format42_rpm_ref_745.pdf` (Jasper 42 / BILL OF LADING FOR, 595×842×1, logo @121×771 72.5×35). Defects vs user preview: companyInTopRight skip erased OCEAN/MULTIMODAL title; ocean blanket skip erased Country of Origin / Pre carriage / Place of Receipt; measured addressLines wiped Country of Origin @654.4; invented Printed By @ y≈22 nicked H 20.5; hblNo fieldSlot on label chip (BL value blank when bound); Arimo legal @8pt past content right; logo/agent wipes nick section borders. Fix: `normalizeHblDraftFormat42BrandingSlots` (left issuer @22,814.4 + logo, Delivery Agent ≥680, empty footer, no signatureBy); exclude FORMAT_42 from ocean blanket + keep title band y≥770; agent wipe clamp x≥301; `stampHblDraftFormat42BoundChrome` DRAFT + Delivery Agent + BL @438,796.5; `stampHblDraftFormat42LegalClause` wrapped @7pt ≤575; `strokeHblDraftFormat42SectionGrid` post-branding. Legal Vitest: restamp yields ~11 in-cell lines; assert ≥2 phrase hits + ≥8 cell runs with x/y bounds (wrap splits "In Witness whereof"). Vitest `hblDraftFormat42Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_41 pin fidelity (2026-11-30):** Pin `fg_hbl_format41_rpm_ref_721.pdf` (Jasper 41 / Bill of Lading, 595×842×1, logo @357×723). Defects vs user preview: ocean-HBL glyph skip erased ICC / combined-transport title band; measured addressLines wiped `Place of issue` @570.7; invented Printed By @ y≈22 nicked outer H 31; `signatureBy` null (pin `by FRESA DEMO…` @324,43.3); hblNo fieldSlot on Bill of Lading title; Arimo legal runs past V 575; branding/logo wipes nick section borders. Fix: `normalizeHblDraftFormat41BrandingSlots` (logo 145×70, Delivery Agent chrome ≥615, empty footer, signatureBy); exclude FORMAT_41 from ocean blanket skip; agent wipe clamp x≥301; `stampHblDraftFormat41BoundChrome` DRAFT + Delivery Agent + BL @489.5,549.5; `stampHblDraftFormat41LegalClause` wrapped ≤574; `strokeHblDraftFormat41SectionGrid` post-branding. Vitest `hblDraftFormat41Generate.test.ts` + brandingChrome (13/13). Not MASTER_PROMPT `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_40 pin fidelity (2026-11-30):** Pin `fg_hbl_format40_rpm_ref_717.pdf` (Jasper 40 / MULTI-MODAL, 595×842×1, logo @374×712). Defects vs user preview: invented Printed By @ y≈22 erased AUTHORISED SIGNATORY; signature used `By` instead of pin `For`; ocean-HBL glyph skip risked DRAFT / Destination Agent / MTD chips; phone wipe @315.5×242 could nick V 299.5; extract omitted cargo column Vs; Fresa MTO/DGS registration leaked in MTD chip; DRAFT could vanish after logo wipe. Fix: `normalizeHblDraftFormat40BrandingSlots` (logo pin box, issuer under logo @690.7, contact ≥632, empty footer, signatureBy); exclude FORMAT_40 from ocean blanket skip; agent wipe clamp x≥301; `stampHblDraftFormat40BoundChrome` DRAFT + MTD wipe + BL value; `strokeHblDraftFormat40SectionGrid` post-branding; Consignee Address party + `For {org}`. Vitest `hblDraftFormat40Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_40 legal clause overflow (2026-11-30):** Pin legal block is 4pt @x=300, y=152.7→93.8 but measured line ends run past outer V 575; generated Arimo runs overflowed right border + signature floor H 90.5. Fix: skip pin legal glyphs; `stampHblDraftFormat40LegalClause` restamps wrapped at **3.5pt** (fallback 3.2) inside clip x=300, maxWidth=268, topY=152.7, bottomY=92, leading 4.55. Vitest `hblDraftFormat40Generate.test.ts` asserts legal baselines ≥92 and ends ≤574. Not accepted.
- **HBL_DRAFT_REPORT_FORMAT_40 Destination Agent label (2026-11-30):** Bound generate dropped `Destination Agent` — `companyWipes` agent band overlapped label @622.7 so `overlapsBrandingChromeBox` skipped the glyph before draw. Fix: keep agent value wipes at @609.5/@600.1 only (top ≤616 with pad); protect `Destination Agent` / `Delivery Agent` in `shouldSkipSampleBrandingGlyph`; restamp label in `stampHblDraftFormat40BoundChrome`; skip pin `MTO/DGS…` glyph on FORMAT_40. Vitest generate + brandingChrome. Not accepted.
- **FG_HBL_FORMAT_16 freight footer borders (2026-11-30):** Pin `fg_hbl_format16_rpm_ref_556.pdf` — freight row floor H 108.5 (19→574) + Vs 159.5/298.5/437.5. User preview: Number of Original MTD(s) + Place and Date of issue looked open into signature. Root cause: `signatureBy` wipe (`x≥310`, `y≈96.5`, `h≈12` + pad) nicked the floor under the right two cells. Fix: clamp wipe below floor (top ≤106.5) + `strokeFgHblFormat16FreightFooterGrid` post-branding (H 140/108.5, V 159.5/298.5/437.5/575). Vitest `fgHblFormat16Generate.test.ts`. Not MASTER_PROMPT `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_36 pin fidelity (2026-11-30):** Pin `draft_hbl_html_format36_rpm_ref_703.pdf` (Jasper 36 / BILL OF LADDING, 594×842×1, logo @301.3×623.4). Defects vs user preview: ocean-HBL glyph skip erased opening multimodal legal (@590); measured `company` under logo @612.4 (issuer is @309.4,712.5); addressLines were legal glyph crumbs @590.6; invented Printed By/Date/Page @ y≈22; signature left "INDIA PVT LTD" after skipping "For FRESA DEMO"; B/L NO + Shipment Ref share one pin run (leftover skip erased labels); cargo V 506.2 wipe-nicked; Consignor not stamped as party. Fix: `normalizeHblDraftFormat36BrandingSlots` (logo pin box, issuer above logo, contact @421.7 ≥610, empty footer, signatureBy); exclude FORMAT_36 from ocean blanket skip; agent wipe clamp x≥301; `stampHblDraftFormat36BoundChrome` B/L+Ref; `strokeHblDraftFormat36SectionGrid` post-branding; Consignor party + `For {org}`; `paintFresaFooterStrip` early-return when all footer slots null. Vitest `hblDraftFormat36Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_27 pin fidelity (2026-11-30):** Pin `fg_hbl_format27_rpm_ref_655.pdf` (Jasper 27, 595×842×1, has logo @301×685). Defects vs user preview: ocean-HBL glyph skip erased B/L No / Ref No / Not negotiable / delivery-agent labels; measured `company` sat on delivery-agent @304,614.5 (issuer is @423,749.5); addressLine on "No.of Original B/L(s) issued" @440,556.5 nicked routing; invented Printed By @ y≈22; extract omitted outer V 20/575 + party|agent divider through Shipper. Fix: `normalizeHblDraftFormat27BrandingSlots` (logo pin box, issuer right of logo, contact ≥645, empty footer); exclude FORMAT_27 from ocean blanket skip; protect B/L/Ref/Not negotiable; agent wipe clamp x≥301; `stampHblDraftFormat27BoundChrome` B/L+Ref lines; `strokeHblDraftFormat27SectionGrid` post-branding. Vitest `hblDraftFormat27Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_26 pin fidelity (2026-11-30):** Pin `fg_hbl_format26_rpm_ref_653.pdf` (Jasper 26 / MTD BILL OF LADING, 595×842×1, has logo). Defects vs user preview: ocean-HBL glyph skip erased right-column legal clauses; companyInTopRight skip emptied B/L Number chip; measured phone wipe @315.5×242 nicked V 299.5; invented Printed By @ y≈22 erased TERMS CONTINUED; `Consignor` not treated as party label so live shipper never stamped; hblNo fieldSlot sat on title band; signature used `By` instead of pin `For`. Fix: `normalizeHblDraftFormat26BrandingSlots` (logo under H 785.5, issuer ≥645, empty footer, signatureBy); exclude FORMAT_26 from ocean blanket skip; protect B/L Number chip; agent wipe clamp x≥301; `stampHblDraftFormat26BoundChrome` BL @393,788.3; `strokeHblDraftFormat26SectionGrid` post-branding; Consignor party + `For {org}`. Vitest `hblDraftFormat26Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`.
- **HBL_DRAFT_REPORT_FORMAT_25 pin fidelity (2026-11-30):** Pin `fg_hbl_format25_rpm_ref_643.pdf` (Jasper 25, 595×842×2). Defects vs user preview: ocean-HBL glyph skip erased Booking/BL values; measured `addressLines` included cargo WEIGHT/MEASUREMENT @ y≈496.7 (wipes nicked particulars); invented Printed By @ y≈22 overwrote combined-transport footnote; Delivery Agent wipes crossed V 299.5/300.5; extract omitted outer V 20/575; mis-anchored fieldSlots (hblNo/referenceNo on label/EXPORT rows). Fix: `normalizeHblDraftFormat25BrandingSlots` (keep logo, agent contact ≥520, empty footer); exclude FORMAT_25 from ocean blanket skip; agent wipe clamp x≥301; `stampHblDraftFormat25BoundChrome` Booking/BL @ 302/441,729.5; `strokeHblDraftFormat25SectionGrid` post-branding; protect PLACE AND DATE / FREIGHT PAYABLE / No OF ORIGINAL in party bands. Vitest `hblDraftFormat25Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`.
- **FG_HBL_FORMAT_20 pin fidelity (2026-11-30):** Pin `fg_hbl_format20_rpm_ref_613.pdf` — no logo; Destination Agent org chrome; page-only footer (`Bill of Lading Number` + `Page 1 of 1`). Defects vs user preview: ocean-HBL glyph skip erased Destination Agent / right-column legal; `paintFresaFooterStrip` invented Printed By/Date and wiped BL Number; tariff addressLine @ y≈536.8 nicked routing H 544.5; Place of Issue / Signed cells looked open (extract omitted outer V 20/575). Fix: `normalizeFgHblFormat20BrandingSlots` (logo null, agent contact above 546, page-only footer); exclude FORMAT_20 from ocean blanket skip; page-only footer path (no Printed By wipe); `strokeFgHblFormat20SectionGrid` post-branding — outer V 20/575 (112.5→770.5), party V 298.5, Place|Signed V 299.5, charges H 197.5/169.5/141.5/112.5 + routing 544.5/515.5/487.5/458.5. Vitest `fgHblFormat20Generate.test.ts` + brandingChrome. Not MASTER_PROMPT `accepted`.
- **FG_HBL_FORMAT_20 Place/Date of Issue wipe (2026-11-30):** Bound generate skipped `Place of Issue of B/L` / `Date of Issue` / `Type of Service` / `Number & Sequence` — `collectHblPartyBands` treated cargo disclaimer `SHIPPER'S LOAD, STOW…` (@228.3) as a Shipper anchor, so Notify’s band ran 614→230 and swallowed the charges-grid labels. Fix: `isHblPartySectionLabel` excludes Shipper’s Load; last-party depth cap −72; protect issue/routing labels in `isInsideHblPartyBand`. Vitest asserts those labels. Not accepted.
- **FG_HBL_FORMAT_1 Issued-by + IATA/Account (2026-11-30):** Title-band kept pin `CMA CGM` via `keepFmt1TitleCarrier` — now dropped when org branded and restamped as company @345,786.3. Bound Consignee party band (~label−95) skipped Agent/IATA/Account labels; address↔company `boxesOverlap` dropped city line → y−40 wipe erased IATA @581.5. Fix: protect Agent/IATA/Account in `isInsideHblPartyBand`; Format-1 baseline-gap address filter + wipe clamp above IATA floor 590; company slot @616 above H 589. Vitest letterhead geometry + Issued-by asserts. Not accepted.
- **FG_HBL_FORMAT_1 no logo + section border restroke (2026-11-30):** Pin `fg_hbl_format1_rpm_ref_388.pdf` has **0 images** — user preview showed KingFisher logo in Issuing Carrier Agent. Fix: `normalizeFgHblFormat1BrandingSlots` sets `logo: null` and keeps org company text only (@13,612 above IATA floor); `strokeFgHblFormat1SectionGrid` post-branding restroke (HKG pattern) — outer V 10.5/584.5 + H 825.5/49.5, Shipper/Consignee 722.5 + account chips, Agent band 637.5/589/566, center V 291.5, routing 541.5/519.5/495.5 + Currency/CHGS Vs, cargo H 444.5/417.5/239.5 + V 63.5/121.5/147.5, charges V 217.5. Vitest `hblFormat1Letterhead.test.ts` + `fgHblFormat1Generate.test.ts` (no paintImageXObject + key rules). Not MASTER_PROMPT `accepted`.
- **INVOICE_REPORT_FORMAT_2 logo + outer frame (2026-11-30):** /Rotate 90 Tax Invoice India — measured face omitted the top outer horizontal (only bottom longH + verticals); `inferOuterFrame` was skipped for rotated pages so branding/logo wipes left a broken page box; logo wipe used an unrotated AABB and sat flush on landscape top (media X≈20). Fix: synthesize top/bottom from vertical extents; infer+`strokeOuterFrame` for rotated faces; `normalizeInvoiceFormat2BrandingSlots` insets logo origin for rotate-90 footprint; rotate-aware logo wipe + clamp; use measured `slots.logo` (not default fallback) for invoices. Vitest `format2Letterhead.test.ts` (slot inset + logo paint + top-edge continuity via pdftoppm). Not MASTER_PROMPT `accepted`.
- **INVOICE_REPORT_FORMAT_2 bank / terms / Created By (2026-12-04):** User PdfViewerModal vs pin `invoice-report-format-2-tax-invoice-india.pdf` — Bank Details values missing, terms line 2 cut at `acc`, `Created By : RAM` leaked. Root: `overlapsBrandingChromeBox` treated rotate-90 company `width≈716` as an X extent so glyphs at Bank value y≈102 were skipped; measure script `slice(0,120)` truncated terms; sample Created By stayed. Fix: rotate-aware overlap; Format-2 letterhead boxes clamped to right strip (y≥520, w=300); restore full terms in measured faces; skip `Created By : RAM`. Vitest `format2Letterhead.test.ts` asserts HDFC / full terms / no Created By RAM / no Powered By Fresa. QA: `reports/qa/fresa-multi-format/invoice-format2-tax-india/`. Not accepted.
- **INVOICE_REPORT_FORMAT_2 Helvetica overflow clip (2026-12-04):** User still saw cut text (e.g. `Total Amount (INR)` past outer H≈822). Helvetica/Arimo ~6–8% wider than pin Arial at 8pt. Fix: Format-2 rotate-90 face redraw uses 7.5pt for 8pt runs and shrink-to-fit against frame top before draw (no glyph slicing). Vitest asserts full header string + end y+w < 822.5. Not accepted.
- **INVOICE_REPORT_FORMAT_3 Summary Invoice pin fidelity (2026-12-04):** User PdfViewerModal vs pin `invoice-report-format-3-summary-invoice.pdf` — letterhead crumbs clipped (`Duba` / `www.z`), bank left FRESA address (`473A- SAI SHAHI` / `BUR DUBAI`) overlapped SWIFT column, telex cut at `fo`. Root: measured address slots were tiny right fragments; measure script strips FRESA bank name and `slice(0,120)` truncates telex; pin bank address stayed. Fix: `normalizeInvoiceFormat3BrandingSlots` full-width right stack (company + 5 contact lines @800.4→764.3, w=257); Format-3 letterhead baseline-gap / wipe / maxW; skip bank left demo + `stampInvoiceFormat3BankLeft` (maxW 135 clear of SWIFT @155.9); restore full telex in measured faces. Vitest `invoiceFormat3Generate.test.ts` 2/2. QA: `reports/qa/fresa-multi-format/invoice-format3-summary/`. Not accepted.
- **INVOICE_REPORT_FORMAT_3 header border (2026-12-04):** Letterhead rule @762.3 looked truncated under WEB — contiguous address wipe (bottom 760) erased the right span. Fix: wipe floor 762.3 + `strokeInvoiceFormat3LetterheadBottom` full-width after branding (Format-1 pattern). Vitest raster span check. Not accepted.
- **INVOICE_REPORT_FORMAT_4 Standard Tax Invoice pin fidelity (2026-12-04):** User PdfViewerModal vs pin `invoice-report-format-4-standard-tax-invoice.pdf` — outer top looked truncated (double border), letterhead address missing, bank `473A…` overlapped SWIFT, telex cut, PAHILAJRAI demo leaked. Root: `strokeHeaderBandBox` drew a second top at ~820 inside the outer frame; measured `addressLines` empty; bank demo stayed; measure `slice(0,120)`. Fix: `normalizeInvoiceFormat4BrandingSlots` blue right stack @804→749; skip headerBand stroke; bank skip + `stampInvoiceFormat4BankLeft` (maxW 152 clear of SWIFT @185); restore telex; expand invoice demo leftover. Vitest `invoiceFormat4Generate.test.ts`. QA: `reports/qa/fresa-multi-format/invoice-format4-standard/`. Not accepted.
- **INVOICE_REPORT_FORMAT_5 Tax Invoice India pin fidelity (2026-12-04):** User PdfViewerModal vs pin `invoice-report-format-5-tax-invoice-india.pdf` — letterhead clipped (`Q` / `www.zoyan.e`) and spilled into the blue INVOICE bar; `Beneficiary Name: YOUR COMPANY NAME` vanished when bound. Root: tiny measured address fragments; contact lines used phone/email below WEB floor; `invoiceDemoLeftover` skipped the whole beneficiary placeholder line before swap. Fix: `normalizeInvoiceFormat5BrandingSlots` 3-line stack @801.6/792.5/783.5 w=230; Format-5 hub/region/WEB lines + wipe floor 782; keep sample-company placeholders for replace. Vitest `invoiceFormat5Generate.test.ts`. QA: `reports/qa/fresa-multi-format/invoice-format5-tax-india/`. Not accepted.
- **INVOICE_REPORT_FORMAT_5 Shipper from header (2026-12-04):** PdfReadyModal showed Shipper as broken `Zoyan Logistics` + orphan `gistics`, no address; Bill To still pin `4G LOGISTICS…`. Root: catalogue Generate stamps bare org name over pin Shipper while `invoiceDemoLeftover` / sample-key skip required `entityBound`; spacer run @246 pulled wipe origin right. Fix: skip pin party leftovers whenever org chrome is set; `invoiceShipperStampText` fills letterhead name + short address (Format-5 one row above Job No); ignore whitespace sample anchors. Vitest shipper-header case. Not accepted.
- **INVOICE_REPORT_FORMAT_5 invoice detail alignment (2026-12-04):** Follow-up PdfReadyModal — Shipper value clipped (`Airpo`), looked jammed in front of the label; Place of Receipt / Vessel / colons missing (broken two-column grid). Root: branded Generate used full `invoiceSampleKeys` (Job No belowPad ate structure labels + `:`); wipe/stamp origin not locked to colon+6.7. Fix: branded → `partiesOnly` sample keys; protect structure labels/colons; stamp after `:`; Format-5 Shipper word-fit. Vitest asserts colon @Shipper + Place of Receipt / Vessel. Not accepted.
- **INVOICE_REPORT_FORMAT_6 Simple Invoice India pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `invoice-report-format-6-simple-invoice-(india).pdf` — letterhead collapsed (`Q` / phone+email overlap under Zoyan). Root: measured address fragments w≈5–63; companyWipes included Bill To Phone @702.6. Fix: `normalizeInvoiceFormat6BrandingSlots` 3-line stack @800.4/791.4/782.3 w=222; Format-5-style hub/region/WEB lines; wipe floor 780.4 + Format-1 letterhead rule restroke; beneficiary placeholder swap. Vitest `invoiceFormat6Generate.test.ts`. QA: `reports/qa/fresa-multi-format/invoice-format6-simple-india/`. Not accepted.
- **INVOICE_REPORT_FORMAT_8 Standard Invoice Arabic pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `invoice-report-format-8-standard-invoice-arabic.pdf` — empty measured addressLines + Customer wipes @710; FRESA Customer dual-column + bank crumbs; Bill To stamp missed `Customer` label. Fix: `normalizeInvoiceFormat8BrandingSlots` 5-line stack @792→748 w=230; skip headerBand stroke; Format-4-style hub/WEB lines; Customer sample/stamp (+ mirrored @300); bank left restamp; demo leftover. Vitest `invoiceFormat8Generate.test.ts`. QA: `reports/qa/fresa-multi-format/invoice-format8-arabic/`. Not accepted.
- **INVOICE_REPORT_FORMAT_9 Standard Invoice USA pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `invoice-report-format-9-standard-invoice-usa.pdf` — letterhead clipped (`Abu`); empty addressLines + bad wipe on Preparer Email; FRESA Shipper/Bill To + Consignee/Notify + bank crumbs; Prepared By RAM; right-col labels 6–9 erased by letterhead skip (y>656.8); party/Payable names ~10pt low; bank mid-word truncate; THANK YOU footer wiped; Telex face truncated @120. Fix: `normalizeInvoiceFormat9BrandingSlots` 5-line stack @792→748; skip headerBand stroke; Format-8/9 keep y<730 in `shouldSkipSampleBrandingGlyph`; party baseline on label/colon Y; bank word-fit + maxW 155; keep THANK YOU/computer-generated; Telex restamp; numbered party stamps; Payable to org; demo leftover. Vitest `invoiceFormat9Generate.test.ts` 2/2. QA: `reports/qa/fresa-multi-format/invoice-format9-usa/`. Not accepted.
- **INVOICE_REPORT_FORMAT_10 Standard Invoice pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `invoice-report-format-10-standard-invoice.pdf` — letterhead clipped (`Abu…`); empty addressLines + companyWipes on Client/Phone/Consignee; no Format-10 hooks; FRESA bank crumbs @382→358; Client blank when only org chrome. Fix: `normalizeInvoiceFormat10BrandingSlots` 5-line stack @792→748; skip headerBand stroke; letterhead packing/floors with Fmt4/8/9; Client stamp with billTo; bank left skip+restamp pinYs 382.4→358.6 maxW 152. Vitest `invoiceFormat10Generate.test.ts`. QA: `reports/qa/fresa-multi-format/invoice-format10-standard/`. Not accepted.
- **INVOICE_REPORT_FORMAT_10 Generate-panel letterhead (2026-12-04):** PdfReadyModal showed stub `Company` + empty address (org chrome missed / placeholder blocked merge). Fix: `coalesceCompanyName` skips blank/`Company`/Fresa; never paint stub in `applyBrandingSlots`; re-resolve org chrome in `generateCatalogLayoutPdf` for freightnest_generate when company/logo blank; merge in ReportGeneratePanel + useCatalogFormatLayoutPdf. Not accepted.
- **INVOICE_REPORT_FORMAT_11 Standard Invoice Land pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `invoice-report-format-11-standard-invoice-land.pdf` (portrait 594×841.9 despite “Land”; Format-3 letterhead twin). Defects: measured company width clipped (~157 vs pin 257); fragmented addressLines; Bill To/Consignee FRESA samples in companyWipes; bank FRESA crumbs @269.1→240.2 beside SWIFT @155.9; Telex face truncated @120. Fix: `normalizeInvoiceFormat11BrandingSlots` Format-3-class stack @811.7/800.4→764.3 w=257; letterhead packing/floors/maxW with Fmt3; bank left skip+restamp pinYs 269.1→240.2 maxW 135; Telex restamp @16.6,195; Format-3 letterhead rule restroke @762.3. Vitest `invoiceFormat11Generate.test.ts`. QA: `reports/qa/fresa-multi-format/invoice-format11-land/`. Not accepted.
- **INVOICE_REPORT_FORMAT_11 Generate-panel letterhead (2026-12-04):** PdfReadyModal showed empty header (logo + company wiped, pin parties left). Root: pack-ready Generate took shared Puppeteer pack and skipped measured client branding. Fix: `allowClientLayoutGenerate({ measuredNative })` prefers client even when pack ready; ReportGeneratePanel skips `runLiveGenerate` for measured PDF; `generateCatalogLayoutPdf` always merges org chrome + commercial logo on freightnest_generate. Vitest unbound letterhead + logo. Not accepted.
- **INVOICE_REPORT_FORMAT_12 Standard Invoice Preprinted pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `invoice-report-format-12-standard-invoice-preprinted.pdf` (615×793 preprinted; letterhead not extractable). Defects: empty addressLines; companyWipes on left party FRESA @675/Phone @650; bank FRESA crumbs @115.9→78.2; letterhead contact glue/clip. Fix: `normalizeInvoiceFormat12BrandingSlots` logo @24×737 + company @771 w=220 + 5-line stack @758→714; packing/floors with Fmt4/8/10 class; skip headerBand stroke; bank left skip+restamp; party block restamp @97; party/phone demo skip. Vitest `invoiceFormat12Generate.test.ts`. QA: `reports/qa/fresa-multi-format/invoice-format12-preprinted/`. Not accepted.
- **INVOICE_REPORT_FORMAT_13 Standard Invoice USA pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `invoice-report-format-13-standard-invoice-usa.pdf` — measured company wrongly RIGHT near logo; left pin DUBAI crumbs remained; address truncated; BILL TO in companyWipes; AWB label eaten by Bill To same-column sample pad; company doubled after logo restamp. Fix: `normalizeInvoiceFormat13BrandingSlots` left company @16.6,807.2 + crumbs @786.9→759.6; logo top-right @492.6×781.8; letterhead packing floors above INVOICE @734.9; skip headerBand stroke; skip DUBAI/BILL TO FRESA leftovers; BILL TO stamp; `invoiceDetailStructureRe` keeps AWB/CONTR/CUSTOMS; skip post-logo company restamp when companyLeftOfLogo. Vitest `invoiceFormat13Generate.test.ts` 2/2. QA: `reports/qa/fresa-multi-format/invoice-format13-usa/`. Not accepted.
- **INVOICE_REPORT_FORMAT_14 Invoice pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `invoice-report-format-14-invoice.pdf` — letterhead image-only on pin; measured addressLines empty + companyWipes on left Phone @675; bare `Customer` stamp hit CUSTOMER ID; left 4G/DBS crumbs; FRESA terms 1/2/7 stripped from face; For FRESA signature; meta grid (CUSTOMER ID/SHIPMENT/dates/TERMS) + title Page 1 of 1 erased by companyInTopRight letterhead skip; CUSTOMER ID treated as party label (52pt pad ate meta values). Fix: `normalizeInvoiceFormat14BrandingSlots` logo @28×770 + right company @804 w=220 + 5-line stack @793→753 (WEB) + signatureBy @429.6,41.4; packing floors above H 739; skip headerBand stroke; Format-14 y<730 keep in `shouldSkipSampleBrandingGlyph`; `Customer(?!\s*ID)` in sample collectors; skip Customer stamp; `stampInvoiceFormat14PartyBlock`; `stampInvoiceFormat14Terms`; For {org}. Vitest `invoiceFormat14Generate.test.ts` 2/2. QA: `reports/qa/fresa-multi-format/invoice-format14-invoice/`. Not accepted.
- **INVOICE_REPORT_FORMAT_15 Invoice FCY pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `invoice-report-format-15-invoice-fcy.pdf` — Format-14 twin (USD charges); same defects (empty addressLines, Phone wipe, CUSTOMER ID bill-to stamp, DBS crumbs, missing meta/Page 1, FRESA terms/signature). Fix: extend Format-14/15 family hooks (`normalizeInvoiceFormat14BrandingSlots` + packing/skip/party/terms/signature) to `INVOICE_REPORT_FORMAT_15_INVOICE_FCY`. Vitest `invoiceFormat15Generate.test.ts` 2/2. QA: `reports/qa/fresa-multi-format/invoice-format15-fcy/`. Not accepted.
- **INVOICE_REPORT_FORMAT_14/15 disclaimer truncate (2026-12-04):** User preview — “This is a computer generated document…” bottom half clipped on both formats. Root: `paintFresaFooterStrip` full-width wipe at Printed By y≈22.1 with height size+6 reached y≈33.1 and sliced through disclaimer @31.6. Fix: clamp Format-14/15 footer wipe top ≤28.5; `stampInvoiceFormat14ComputerGenerated` restamps @175.9,31.6 after footer. Vitest 14+15 4/4. Not accepted.
- **INVOICE_REPORT_FORMAT_16 Standard Tax Invoice Preprinted pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `invoice-report-format-16-standard-tax-invoice-preprinted.pdf` (595×842; image letterhead). Defects: empty addressLines (one long hub line); companyWipes on Client FRESA @684.7; footer slots defaulted to y=22 while pin strip is @84.1 → double Printed By + empty face strip; bank left FRESA crumbs @364.4→340.6; Telex truncated @120; meta values under companyInTopRight skipped; Client FRESA leftovers. Fix: `normalizeInvoiceFormat16BrandingSlots` logo@24×786 + company@820 w=220 + 5-line stack @809→765 + footer@84.1 + poweredByWipe; packing floors above TAX INVOICE @699; keep y<710 in letterhead skip; face footer band follows slot Y; bank skip+`stampInvoiceFormat16BankLeft`; Client sample skip; Telex restamp @300.9. Vitest `invoiceFormat16Generate.test.ts` 2/2. QA: `reports/qa/fresa-multi-format/invoice-format16-preprinted/`. Not accepted.
- **INVOICE_REPORT_FORMAT_17 Invoice Jasper pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `invoice-report-format-17-invoice-jasper.pdf` — Format-14/15 twin (INR charges; CFR). Same defects (empty addressLines, Phone wipe @675, 4G/DBS customer block, missing meta/Page 1, FRESA terms/signature, disclaimer clip risk). Fix: extend Format-14/15/17 family hooks (`normalizeInvoiceFormat14BrandingSlots` + packing/skip/party/terms/signature/disclaimer) to `INVOICE_REPORT_FORMAT_17_INVOICE_JASPER`. Vitest `invoiceFormat17Generate.test.ts` 2/2. QA: `reports/qa/fresa-multi-format/invoice-format17-jasper/`. Not accepted.
- **INVOICE_REPORT_FORMAT_18 Land Freight Transportation pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `invoice-report-format-18-land-freight-transportation-invoice.pdf` — Format-3-class letterhead (company @811.7 size 15.8 + crumbs @800.4→782.3 above VAT @760.3). Defects: tiny addressLine fragments collapsed hub/phone; companyWipes on Bill To Phone @653.5; empty Bill To; PORTS SHIPPING meta values eaten by companyInTopRight; 4G/DBS leftovers; 4th contact @773.3 ate pin header padding above VAT; pin top chrome `LAND_FREIGHT__TRANSPORTATION_INVOICE_…` left in header; letterhead bottom rule @780.4 nicked so header box looked open. Fix: `normalizeInvoiceFormat18BrandingSlots` logo@27.4×784.6 + company@811.7 w=222 + 3-line stack @800.4→782.3; packing hub/phone/email; wipe floor @781.5; keep y<760 in letterhead skip; Bill To sample skip + live stamp; skip Customer Ref; drop LAND_FREIGHT top chrome; `strokeInvoiceFormat18HeaderBox` (top@827 / floor@780.4 / sides). Vitest `invoiceFormat18Generate.test.ts` 2/2. QA: `reports/qa/fresa-multi-format/invoice-format18-land-freight/`. Not accepted.
- **INVOICE_REPORT_FORMAT_19 Debit Note Vietnam pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `invoice-report-format-19-debit-note-vietnam.pdf` — Format-18 twin letterhead (company @811.7 size 15.8 + crumbs @800.4→782.3 above DEBIT NOTE @759.2). Defects: DEBIT NOTE title mis-slotted into addressLines/companyWipes; contact stack collapsed/overlapped; pin top chrome `Debit Note -MAAINV…`; 4G messrs sample; Vietnamese labels/payment instructions collapsed to spaces (WinAnsi strip on Helvetica fallback); messrs colon missing after restamp. Fix: extend `normalizeInvoiceFormat18BrandingSlots` + Format-18 packing/header-box/top-chrome skip to FORMAT_19; `stampInvoiceFormat19Messrs` (`: {billTo}` @157.4,725.8); `drawSafeText` keeps Latin Extended on embedded Arimo; `loadFontBytes` falls back to `public/reports-fonts` in Node/vitest. Vitest `invoiceFormat19Generate.test.ts` 2/2. QA: `reports/qa/fresa-multi-format/invoice-format19-debit-vietnam/`. Not accepted.
- **INVOICE_REPORT_FORMAT_20 Tax Invoice India pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `invoice-report-format-20-tax-invoice-india.pdf` — Format-1 twin letterhead (company @811.7 size 15.8 + crumbs @800.4→782.3 above TAX INVOICE @759.2). Defects: tiny addressLine fragments clipped hub/phone; companyWipes on Bill To Phone @704.9; pin top chrome `TAX_INVOICE_MAAINV…`; 4G/AL NASER party leftovers; body meta under companyInTopRight at risk. Fix: extend `normalizeInvoiceFormat1BrandingSlots` + Format-1 packing/letterhead-bottom stroke to FORMAT_20; keep body y&lt;780; drop TAX_INVOICE_ top chrome. Vitest `invoiceFormat20Generate.test.ts` 2/2 (+ Format-1 overlap 3/3). QA: `reports/qa/fresa-multi-format/invoice-format20-tax-india/`. Not accepted.
- **INVOICE_REPORT_FORMAT_21 Warehouse Invoice pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `invoice-report-format-21-warehouse-invoice.pdf` — Format-3 twin letterhead (company @811.7 size 15.8 + 5 crumbs @800.4→764.3 above INVOICE @732). Defects: tiny addressLine fragments; companyWipes on Client/Consignee FRESA; pin top chrome `Standard Invoice-INV…`; bank left FRESA @392.3→363.5; invented Printed By @22 vs pin User strip @208. Fix: extend `normalizeInvoiceFormat3BrandingSlots` + Format-3 packing/letterhead-bottom to FORMAT_21; poweredByWipe @208; drop Standard Invoice top chrome; Client sample skip; `stampInvoiceFormat21BankLeft`. Vitest `invoiceFormat21Generate.test.ts` 2/2 (+ Format-3 2/2). QA: `reports/qa/fresa-multi-format/invoice-format21-warehouse/`. Not accepted.
- **PURCHASE_INVOICE_REPORT_FORMAT_1 pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `purchase-invoice-report-format-1.pdf` (595×842 PURCHASE INVOICE voucher; image letterhead). Defects: empty addressLines (no hub/phone/email); missing logo/company chrome vs pin; headerBand stroke risk; Client 4G leftover. Fix: `normalizePurchaseInvoiceFormat1BrandingSlots` logo@28×770 + company@804 w=220 + 4-line stack @792→759; Format-14-class packing floors above title @736.5; skip headerBand stroke; purchase codes join invoice face sample/Client stamp path. Vitest `purchaseInvoiceFormat1Generate.test.ts` 2/2. QA: `reports/qa/fresa-multi-format/purchase-invoice-format1/`. Not accepted.
- **PROFORMA_INVOICE_ALL_CHARGES header pin fidelity (2026-12-04):** User ReportGeneratePanel / PdfReadyModal vs pin proforma all-charges (PROFORMA INVOICE @752.4; PAPER CUPS / AIR WAY BILL). Defects: tiny addressLine fragments (w~4.8) clipped hub → stray “Q”; email/phone overlapped letterhead rule + PROFORMA bar; companyWipes risk on Bill To. Fix: extend `normalizeInvoiceFormat1BrandingSlots` + Format-1 packing/letterhead-bottom stroke to `PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT` + FORMAT_1/2 proforma twins; keep body y&lt;780; drop `Proforma Invoice-` top chrome. Vitest `proformaAllChargesGenerate.test.ts` 2/2. QA: `reports/qa/fresa-multi-format/proforma-all-charges/`. Not accepted.
- **PURCHASE_INVOICE_REPORT_FORMAT_2 pin fidelity (2026-12-04):** User CatalogFormatAutoOpen vs pin `purchase-invoice-report-format-2.pdf` — Format-1 twin letterhead (company @811.7 size 15.8 + crumbs @800.4→782.3 above PURCHASE INVOICE @759.2). Defects: tiny addressLine fragments clipped hub→“Q”; email/phone overlap on letterhead rule; invented Printed By @22 vs pin User strip @235.1; `Purchase Invoice-` top chrome; Client 4G leftover. Fix: `normalizePurchaseInvoiceFormat2BrandingSlots` letterhead + light-on-dark footer @235.1; Format-1 packing/letterhead stroke; keep body y&lt;780; drop top chrome; Client sample skip. Vitest `purchaseInvoiceFormat2Generate.test.ts` 2/2. QA: `reports/qa/fresa-multi-format/purchase-invoice-format2/`. Not accepted.
- **PROFORMA Format-1 / Format-2 All Charges pin fidelity (2026-12-04):** User pins `proforma-invoice-report-format-1/2-proforma-invoice-all-charges.pdf` — Format-1 twin letterhead (company @811.7 + crumbs @800.4→782.3 above PROFORMA INVOICE @752.4). Defects: tiny crumbs→“Q”; Bill To/Shipper wipes on party rows; invented Printed By @22 vs User strip (Fmt1 @236.8 / Fmt2 @416.0 / All Charges @242.5); Shipper/Consignee/Notify1 multi-line leftovers; `Proforma Invoice-` top chrome. Fix: extend `normalizeInvoiceFormat1BrandingSlots` light-on-dark footers; proforma multi-line party pad + Notify1 stamp; Format-1 packing already wired. Vitest `proformaFormat1And2Generate.test.ts` 4/4 + `proformaAllChargesGenerate.test.ts` 2/2. QA: `reports/qa/fresa-multi-format/proforma-format{1,2}-all-charges/`. Not accepted.
- **FG_HBL_HKG Email / Prepared By / agent border (2026-11-30):** Truncated Tel/Email + broken Notify|Agent vertical — branding wipes crossed pin divider x≈299.5; Email wipe clipped Tel glyphs; logo slot 155×75 crowded the band. Fix: `stampFgHblHkgAgentContactChrome` (inset wipes x≥301), cap logo ~70×32, restroke divider + meeting horizontals; DRAFT unbound. Vitest `fgHblHkgLetterheadChrome.test.ts`. Not MASTER_PROMPT `accepted`.
- **FG_HBL_HKG section grid restroke (2026-11-30):** User preview showed floating Shipper/Consignee/Notify horizontals + mismatched Notify bottom vs agent band. Incomplete post-branding restroke (only V 299.5 + H 565.5 + H 701.5). Fix: `strokeFgHblHkgSectionGrid` after branding (Format-29 pattern) — left party Hs 713.5/640.5 (20→300), Notify bottom 565.5 full width, center V 512→791, agent 701.5/776.5, routing 536.5/511.5/488.5 + routing Vs; agent contact wipe starts y=567 above Notify floor. Vitest border asserts in `fgHblHkgGenerate.test.ts` + `fgHblHkgLetterheadChrome.test.ts`. Not MASTER_PROMPT `accepted`.
- **HBL Draft Format-29 header overlap (2026-11-30):** Catalogue PDF stamped org address into mis-extracted title-row `addressLines` (y≈810.5 micro boxes) → overlapped MULTIMODAL title. Fixed via `normalizeHblDraftFormat29BrandingSlots`. Pin Grace mark at (356,722,170×37.5) was mislabeled `barcode` — now org `logo` there, barcode cleared, no title-row company; hub/Tel/Email under logo above Job-row rule (~671.8); pin outer page box restroked (`HBL_DRAFT_FORMAT_29_OUTER_FRAME` 15.5→583 × 21→827); signature `FOR {org}`. From-job: `jobRecordToFormatPdfData` reads HBL from sea FCL/LCL / `bl_number`; `stampHblDraftFormat29BoundChrome` places BL @ 299.3,770.8 and Job No on value row @ 656.2 (fieldSlot was on label y=664.7); job wipe stays below logo-cell floor; `strokeHblDraftFormat29IssuerGrid` restores 671.8 / 649.6 rules; `strokeHblDraftFormat29PlaceDatePagesGrid` restores Place and Date / Pages boxes after signature wipe. Skip `~BL_SERVICE_TYPE~` / Grace issuer. Vitest `hblFormat29Overlap.test.ts` + `hblFormat29JobFields.test.ts`. Pin: `draft_hbl_html_format29_rpm_ref_660.pdf`. Not MASTER_PROMPT `accepted`.
- **Four Fresa HBL faces Waves 1–4 (2026-11-30):** Isolated measured chrome modules — `fgHblHkg/` (ocean HBL), `fgHblFormat1/` (House Air Waybill), `fgHblMagiclogisys/` (MTD; pin CDN=~8KB complete), `fgHblFormat14/` (separate MTD; kept out of 852 registry to preserve count — measured + `hblOfficialCatalog` cover generate). Catalogue mappers per code; Vitest `fgHbl*Generate.test.ts`; QA under `reports/qa/fresa-multi-format/{hbl-hkg-245,hawb-format1-388,mtd-magiclogisys-405,mtd-format14-505}/`. Not MASTER_PROMPT `accepted`. Did not change Format-6 / HAWB five / Invoice / Arrival Notice.
- **Sea Bill of Lading → HBL_DRAFT_REPORT_FORMAT_6 (2026-11-30):** From-job HBL draft uses Fresa Format-6 (`hbl-draft-report-format-6.pdf`, 595×842). Module `hblDraftFormat6/` (map + stamp + `appendHblDraftFormat6ReversePdf`). Page 1 measured face; page 2 = pin Forwarder reverse **raster** (not Carrier `BL_Terms`). Visual correction: pin has **no** full-width outer bottom (y=25 is place/date underline x=121–386); footer wipe was erasing it — restroke via `strokeHblDraftFormat6PinChrome`; skip bare pin KGS/CBM glyphs; cargo baseline wipes; signature By wipe widened. Root cause `reports/qa/hbl-draft-format-6-correction/phase1-inspect-2026-11-30/ROOT_CAUSE_REPORT.md`. Visual QA p1 **2.38%** / p2 **0%**. Not MASTER_PROMPT `accepted`.
- **Job Air Waybills → MAWB_DRAFT_REPORT_FORMAT (2026-11-30):** From-job Airway Bill panel generates the Fresa IATA MAWB Draft (MAWB: / ORIGINAL 3 FOR SHIPPER) via measured face + `stampMawbDraftFace`. `BlDraftFromBookingPanel` gains `kind="mawb"` (`MAWB_DRAFT_FORMAT_CODE`); JobAirWaybillsPanel offers MAWB draft (primary) and HAWB draft. `resolveJobDocumentFormatCode('mawb')` → `MAWB_DRAFT_REPORT_FORMAT`. Not MASTER_PROMPT `accepted`.
- **HAWB five-format overlap/collapse/word-cut fix (2026-11-28):** Mapped all 5 Fresa HAWB CDN formats vs generate paths. Fixes: (1) nature clipped to page/column in `stampHawbMultiLine`; (2) `hawbFirstFlightCode` no longer dumps full airline into By-carrier; (3) HAWB fieldSlots get column max-widths + `drawSafeText` left `boxWidth` clip; (4) Draft-2 hawbNo chrome-only (skip fieldSlots dual path); (5) Orig-1 `agentRight` phone-only; (6) Orig-2 nature band widened 55/40 + sparse word-wrap. Not MASTER_PROMPT `accepted` (pixel harness + sign-off still open).
- **HAWB five-format overlap/collapse/word-cut audit (2026-11-28):** READ-ONLY. Traced `generateHawbOfficialPdf` → Draft/Draft-1/Draft-2 `generateOfficialMeasuredPdf` (+ `stampHawbMultiLine` / `stampHawbDraft1Chrome` / `stampHawbDraftDenseChrome`); Original-1/2 `generateHawbSparsePdf` (measured faces registered but unused). Concrete causes: party collapse was multiLine stacking (mitigated); nature page-exit (Draft-1 long_party w≈246); `byCarrier` falls back to full airline name into narrow cell; destination/flightDate fieldSlots lack column-width clip; Draft-2 hawbNo dual path (loop + dense chrome); Original sparse white page (no pin Fresa text; agent/agentRight/branding company dup; nature 24% band cuts words). Fix order applied in follow-up decision above.
- **Phase 1 Controlled PDF QA Pilot (2026-11-26):** Built pilot under `reports/qa/universal/pilot/` + `src/features/reports/qa/pilot/*`. Refreshed metadata: `LAYOUT_COUNTS_REFRESHED.json` (401/375), `HAWB_FORMAT_MAP_VERIFIED.json` (runtime paths; production format-map untouched). Generated **65/65** PDFs via `generateHawbOfficialPdf` / `generateOfficialMeasuredPdf` (5 HAWB + 24 measured invoices × fixtures). Layout QA + masked visual diffs. Verdicts: REVIEW 13, WARNING 18, FAIL 7 (incl. Fresa identity leaks on some invoices). No template/renderer changes. Stopped for approval before expanding families.
- **Phase 0.5 Evidence Reconciliation (2026-11-26):** READ-ONLY. `COUNT_RECONCILIATION.md`: 852 registry; 856=852+4 flows; 104=rpm_ref match method; 956=invalid 852+104 sum. `LAYOUT_FINGERPRINT_RECONCILIATION.md`: live **401 PDF / 375 strict** matches layouts.csv; layout-counts.json 402/376 stale (brochure removed). `HAWB_IMPLEMENTATION_TRACE.md`: official five measured/sparse; map stale; no HAWB_LOCK in TS. `RENDERER_USAGE_MATRIX.md` + `BARCODE_QR_USAGE_AUDIT.md`: pdf-lib/html2canvas/pdfmake/playwright; qrcode unused; 5 branding barcode slots. QA engine still not approved.
- **Universal Report System Audit (2026-11-26):** READ-ONLY audit deliverables under `reports/qa/universal/`. Verified registry size **852** (not user-claimed 956). Format-map 1016; refs 420; measured 421; JSON-shell 538; accepted 0. No template/renderer changes.
- **HAWB why-rough + Draft/Draft-2 chrome (2026-11-26):** User PDF `f94274e9…` (Draft 595×845). Root causes: (1) html2canvas rasters historically; (2) `drawSafeText` min 6pt; (3) pin demo AWB `176|MAA|…` / Draft-2 `MAA/DXB/…` not matched by skip regex so they stayed on live jobs; (4) Draft/Draft-2 fieldSlots miss agent/Issued-by/K/S/charge zeros/HAWB ref. Fixed leftover regex; `stampHawbDraftDenseChrome` for Draft + Draft-2 (agent@13,617.5, K/S, zeros, Draft top strip, Draft-2 title company + HAWB refs); party word-wrap without email. Vitest dense chrome + Draft-1 overlap/measured green. Not `accepted`.
- **HAWB Draft-1 pin font/layout pass (2026-11-26):** Side-by-side vs Fresa Draft-1 + user PDF `46bd472a…`. Root size defect: `drawSafeText` clamped min 6pt so pin 4–5pt legal/PPD/insurance drew as 6. Floor now 4pt — verified REF/GEN both 4/5/10. Also: kg `K`, CTN-under-pieces handling slot, AS ARRANGED weight/prepaid, multiline carrier sign, footer HAWB @11pt. Not MASTER_PROMPT `accepted`.
- **HAWB Draft-1 overlap fix (2026-11-26):** Live job PDF stacked city/phone/email on one baseline (stampHawbMultiLine reused last slot). Cap party lines to slot count, clip width ≤250pt, stop putting JOB NO in Accounting, Draft-1 badge truncated clear of title. Not pixel-accepted.
- **HAWB Draft-1 vector Generate (2026-11-26):** User side-by-side vs Downloads Fresa pin — system PDF was **html2canvas raster** (~217MB, 0 extractable text, blurry overlap). Draft/Draft-1/Draft-2 Generate now uses **measured vector** (`generateOfficialMeasuredPdf` + `mapHawbToOfficialFaceData`): same MediaBox/lines/labels as pin, Arimo stamps, Draft-1 black HAWB badge + title company, skip bad `cargo` kg-column stamp. Originals stay sparse. Airway T&C still appended. Not MASTER_PROMPT `accepted` (pixel harness + sign-off open).
- **HAWB Draft + Draft-1 polish (2026-11-26):** User said Draft / Draft-1 still rough vs Fresa pins. Rewrote `HawbDraftDenseFace` + `HawbDraft1DenseFace` only (Draft-2 / Original faces untouched): IATA routing+currency+declared band, destination+flight+insurance row, cell padding so ink clears borders, Draft top `176|MAA|…` strip, Draft-1 Notify/Dimensions/AS ARRANGED/Restricted Articles cert, charge `0.00`/`AS ARRANGED`. Same Airway T&C PDF now appends after **all five** HAWB faces (Draft-1 + Originals included). Not pixel-accepted.
- **HAWB Original-1/2 sparse vector (2026-11-26):** User compared system output to Fresa Original Pre-Printed Format-1 — we were wrongly rendering **Draft dense** on the Original page (0% match). Root cause: Original docs used `HawbDraftDenseFace`. Fix: `generateHawbOfficialPdf` routes Original-1/2 to `generateHawbSparsePdf` (pdf-lib data islands only, MediaBox 737×923 / 595×845). Slots re-pinned from Fresa pdfjs baselines (mawb/hawb top, PP PP, N.V.D., AS PER INV, cargo row, signature). Text-coord dump matches pin within ~0.5pt; org/neutral parties replace Fresa DEMO. No Draft grid, no html2canvas. Not MASTER_PROMPT `accepted` yet.
- **HAWB overlap hotfix (2026-11-26):** User job PDF showed measured stamp collisions (AEAUH/AUABP over Destination/Currency labels, empty agent). Generate for the five official HAWB codes again uses **dense React faces** (`generateHawbOfficialPdf`); measured kit skipped for HAWB until slots are re-pinned. Job hydrate: bare port codes → departure/To/destination; notify←consignee; agent←org; accounting←JOB NO.; chargeable←gross when missing.
- **HAWB measured migration (2026-11-26):** Unlocked HAWB from measured kit. `scripts/promote-hawb-to-measured.mjs` promotes all 5 specs into `measuredFaces.generated.ts` (demo spans → fieldSlots; Fresa identity stripped). Catalogue Generate prefers `generateOfficialMeasuredPdf` (vector lines/labels from pin) with catalogue fixture + org chrome; html2canvas faces remain fallback. Draft/Draft-1/Draft-2 carry full grid lines; Originals are sparse data stamps (matches Fresa pre-printed samples). Disabled invoice blue letterhead + Printed-By footer on HAWB. `hawbMeasuredGenerate.test.ts` 5/5. Not MASTER_PROMPT `accepted` (pixel harness + sign-off still open).
- **HAWB root cause (2026-11-26):** Same rough/overlap look keeps returning because architecture is wrong for Fresa fidelity — not because one more CSS pass is missing. Catalogue Generate for the five codes runs `generateHawbOfficialPdf` (hand React faces → **html2canvas PNG → jsPDF**). HAWB is **locked out** of the measured vector pipeline (`HAWB_LOCK` in `officialFaceRegistry.ts`) that fixed invoices/HBL. Vitest mostly checks `createHawbOfficialEvidencePdf` (sketch) + model mapping, **not** the html2canvas blob users see — so green tests do not mean visual match. Original-1/2 flip between sparse overlay and Draft dense faces on wrong page boxes. Fix that ends the cycle: extract pinned `hawb-*.pdf` into specs + vector/pdf-lib drawer (or Chromium print in prod) + CI against production PDFs. CSS clip/band tweaks alone will keep recurring.
- **HAWB pin fidelity pass 2 (2026-11-26):** Side-by-side vs Fresa text extracts. Draft: WT/VAL+Other PP grid, AS PER INV customs, Handling TOTAL (not nature), nature STC+CTN, By first Carrier=flight code. Draft-1: Dimensions cell (not Accounting), AS ARRANGED weight/total prepaid, PP row, AS AGENT FOR CARRIER. Draft-2: nature multiline without TOTAL dup, accounting FREIGHT PREPAID only, By=flight. Orig-1 customs AS PER INV; sparse agentRight gets PHONE. Fixture no longer forces N.C.V on all five. Vitest 41/41 pass (phase2 + 2.3 + 2.4 + 2.5). Not `accepted`.
- **HAWB five-format side-by-side pass (2026-11-26):** Compared all 5 Fresa pins (Draft 595×845, Draft-1 595×842×9, Draft-2 595×845, Orig-1 737×923 sparse, Orig-2 595×845 sparse). Digital Orig-1/2 use dense faces (no underlay/overlay collision). Rewrote Draft-1 with clipped bands, Notify, AS ARRANGED, black HAWB badges, full charges. Draft/Draft-2 keep clip + catalog fixture. Defects addressed: overlap, empty catalogue, rough Original UI. Not MASTER_PROMPT `accepted` (pixel harness + sign-off still open).
- **HAWB Original overlap root-cause (2026-11-26):** User screenshot vs Fresa Draft-2: generated Original used sparse overlay **on top of** underlay labels → double HAWB nos, agent/branding/flight stacked. Digital Original-1/2 now render **dense** faces (Draft / Draft-2) matching filled Fresa forms; sparse overlay kept only for physical `showUnderlay:false`. Underlay is boxes-only (no labels). Sparse skips branding when logo present + duplicate flight slot. Tests 16/16. Not pixel-accepted yet.
- **HAWB anti-overlap + typography pass (2026-11-26):** Re-downloaded all 5 Fresa HAWB URLs. Fonts on pins = ArialUnicodeMS + Helvetica (we keep Arial/Helvetica). Fixed text spill: `hawbClipBand` + `overflow:hidden` on cells, `hawbCapLines` (max 4 party / 2 agent), smaller legal (5pt), tighter margins (3mm), soft gray underlay labels so Original overlay ink doesn’t collide, smaller logos. Capture CSS clips `td/th`. Tests 16/16. Still not MASTER_PROMPT `accepted` (needs pixel harness + sign-off).
- **HAWB catalogue no longer empty (2026-11-26):** Opened/inspected all five pinned Fresa HAWB PDFs. Product still never returns Fresa CDN samples. When catalogue opens without a job (`!entityBound`), `mergeHawbCatalogPreviewFixture` fills pin-density cargo (HAWB/MAWB, parties, routing, pieces, STC, N.V.D./N.C.V/NIL) with **neutral** names — never Fresa DEMO / BABU / AL NASER. Org logo/company still win for Issued-by. Entity-bound jobs stay live-only (no invented parties). Wired into `generateHawbOfficialPdf` + Draft-2 Playwright path.
- **HAWB Draft-2 vs Fresa screenshot fix (2026-11-25):** User compared system Draft-2 (empty white HAWB box, sparse routing) to Fresa pin (black inverted HAWB NO badges, denser To/Carrier/Currency/CHGS/Declared columns, Other Charges above signature, EXTRA COPY). Rewrote `HawbDraft2DenseFace`; shared `hawbNoBadge`; Draft-1 top badge; Draft thicker frame + footer AWB; capture no longer forces black text over inverted badges. Tests 15/15. Still not pixel-accepted.
- **HAWB polish pass (2026-11-25):** Removed slate/gray cell fills and forced-uppercase labels (looked unfinished vs Fresa black-on-white). Tightened padding/borders to 1px black; account chips as nested top-right boxes; dropped orange DRAFT ribbon wash; capture CSS forces Arial + pure white cells; html2canvas scale 3. Tests 15/15. Still not pixel-accepted.
- **HAWB five-format Fresa fidelity pass (2026-11-25):** Pinned refs under `reports/references/files/hawb-*.pdf` (+ local `tools/tmp-hawb-fresa` PNGs) drive layout. Shared `hawbOfficialStyles` now use Arial/Helvetica metric stack with Fresa-like sizes (labels ~6pt, body ~8pt, title ~12pt, legal ~5.5pt). **Draft:** nested shipper/consignee account chips, agent+IATA/Account + Accounting row, AIR legal block, top AWB strip only (no HAWB/MAWB in title cell), currency/CHGS/declared row, TOTAL PACKAGES in nature column; margins 4mm on near-A4. **Draft-1:** unlabeled account chips, tighter title/logo. **Draft-2:** hawbTitle + EXTRA COPY footer + TOTAL PACKAGES. **Originals:** overlay font Arial. Page geometries unchanged (595×845 / 595×842 / 737×923). `phase2HawbOfficial.test.ts` 15/15 pass. **Not accepted** — full pixel harness + sign-off still required (MASTER_PROMPT).
- **Invoice Formats → `/reports/dashboard` (2026-11-25):** Invoice Detail **Formats** and **Reports catalog** open the sample-style dashboard with `invoice_id` (+ `job_id` / `party_id`). Dashboard filters to invoice-related formats, resolves missing job from the invoice, and passes context into `/reports/formats/:code` so generate hydrates invoice + linked job data (`resolveCatalogContextPdfData`).
- **Fonts + Fresa footer strip (2026-11-25):** Embed **Arimo Bold** (with Arimo Regular) so measured bold flags / titles match Fresa weight. Portrait footer always stamps `Printed By :` / `Printed Date :` / `Page n of m` at measured slots (Fresa date `DD-MON-YY hh:mmAM/PM`); wipes sample User:/Powered By; never copies Fresa identity. Coloured Format-1 footer chips are not white-wiped.
- **Overlap / border / logo size fix (2026-11-25):** Skip sample letterhead/agent glyphs under branding slots; wipe contiguous address bands before org contact lines; invoice Bill To/Client multi-line samples cleared before live stamps. Logo uses **78% inset + no upscale** so it stays inside the box without crowding borders; letterhead band + outer frame re-stroked after wipes. HAWB logos ~28×100.
- **Logo / header / footer chrome pass (2026-11-25):** `ensureReportBrandingChrome` fills missing logo+right company+footer for non-HBL faces; alias map covers booking/ASN/delivery-order code variants; ocean HBL still never invents shipper-column logos. Still not pixel-accepted for all 852 codes.
- **Fresa-aligned sprints A–D (2026-11-25):** Catalogue table keeps 4 Fresa columns with subsection bands (`fresaCatalogBand` + `FresaSamplePageTable`). Hydrate never fills BL/AWB shipper from org; entity-bound HBL skips sample party glyphs and stamps live Shipper/Consignee/Notify (incl. MAGIC without a Shipper label); portrait invoices stamp Bill To / Shipper / Consignee / Invoice No at sample-value anchors. Logo stays inside measured slots (`drawOrgLogoInSlot` aspect clamp; `logoSlotFit.test.ts`). Sprint D queue generates Invoice 1–4 / MAGIC / MAWB measured PDFs (`sprintDPixelQueue.test.ts`) — **not accepted** (needs harness + sign-off). Charge/GST grids still sample where no fieldSlots exist; rotated invoice fieldSlots remain disabled.
- **No in-app Fresa sample PDFs (2026-11-25):** Catalogue browse, AutoPdf, and Generate always use Freightnest native / measured / template-v2 / JSON / pack with organization branding. `resolveReportPdfWorkflow` and `allowsFresaSamplePdf` never enable Fresa CDN samples inside the product. ASN Location Wise and peers open Freightnest documents only; Fresa artwork remains for external layout comparison on fresatechnologies.com.
- **Format-4 Standard Tax Invoice letterhead (2026-11-25):** Branding wipes were erasing the outer top border and parking the logo flush against it (looked “on top of the box”). Logo/company now sit inset inside the letterhead band; wipes clamp inside the measured page frame; the outer frame is re-stroked after chrome; the grey TAX INVOICE title strip is painted between the measured horizontals. Field-slot values wipe sample text first so Shipper/Invoice No. do not double-print. Verified against pinned `invoice-report-format-4-standard-tax-invoice.pdf`.
- **Format-2 Tax Invoice India + all measured footers (2026-11-25):** Powered By wipe used `min(x, pageWidth-180)` and landed in the body (IGM overlap with company chrome). Portrait `fitSlotsInsideHeaderBand` also mutated /Rotate 90 letterhead slots. Fixes in the shared drawer (all measured codes): skip tall-strip letterhead fitting; clamp company/address into the header strip; rotate-aware overlap; footer values placed after labels with gap caps so Printed Date never stacks on the label/Created By; Powered By wipe stays on the footer strip only. Regenerated `brandingSlots.generated.ts` (392). Rotated fieldSlots stamps disabled (misaligned mediaBox coords). Verified vs pinned `invoice-report-format-2-tax-invoice-india.pdf`.
- **HBL family branding (2026-11-25):** Started one-by-one match with `FG_HBL_HKG` / `fg_hbl_hkg_rpm_ref_245.pdf`. Enrich now places org logo+company in the agent/carrier box (right), never shipper; no top-left invoice logo fallback for HBL; wipes only right-column branding. HAWB sparse overlays had logo+company at top-left over shipper — moved to Issued-by (right). 115 measured HBL codes share this chrome rule; full pixel acceptance still needs per-code verify+sign-off (MASTER_PROMPT). Attached user screenshot was HAWB-form geometry, not ocean HBL.
- **FG_HBL_FORMAT_1 House Air Waybill (2026-11-25):** Fresa pin `fg_hbl_format1_rpm_ref_388.pdf` has no shipper logo — chrome goes in Issuing Carrier Agent box (logo ~17,580 / company ~93,602). Shipper cell stays sample party text only. Address lines stay inside the agent box. Vitest `hblFormat1Letterhead.test.ts` + PNG vs pin. Not accepted (needs sign-off).
- **FG_HBL_FORMAT_1 title + signature match (2026-11-30):** Invoice letterhead glyph-skip was dropping `HOUSE AIR WAYBILL` / `Non Negotiable` / `Issued by` whenever any company slot existed — gated to top-right company chrome only. Agent address capped to city; pin signature `CHENNAI FREIGHT` / `SHANMUGAM` skipped+restamped with org even unbound; title-band `CMA CGM` kept. Visual QA `hawb-format1-388` ~2.58% mismatch. Not accepted.
- **HAWB_DRAFT_REPORT_FORMAT_1 one-face + T&C (2026-12-05):** Product Generate now `maxPages:1` (Fresa pin stays 9-copy reference). Airway T&C = page 2. Draft-1 chrome calls `strokeHawbDraftSectionGrid`; full `AS ARRANGED` rate column; CTN under pieces; skip mis-keyed consignee-band `carrier`; badge shrink-before-truncate; notify merge prefers consignee over fixture. Vitest measured/overlap/pageCount 4/4. Not `accepted`.
- **HAWB_DRAFT_REPORT_FORMAT_1 no double page box (2026-12-05):** User preview showed twin outer frame. Causes: (1) bare-Draft invent walls (10→585) gated to exact `HAWB_DRAFT_REPORT_FORMAT` only; (2) Draft-1/2 section restroke skips perimeter walls; (3) `strokeOuterFrame(inferOuterFrame)` used ±0.5pt top/bottom horizontals and redrew a second 26.5→812.5 twin over face.lines 26→812 — skipped for all HAWB/MAWB. Vitest pageCount asserts no bare-Draft walls + ≤2 Draft-1 outers. Not `accepted`.
- **HAWB_DRAFT_REPORT_FORMAT_1 logo + truncation (2026-12-05):** Pin logo box measured @432,754 / 85×41. Draft-1 paints org `logoUrl` there after face (brandingSlots null). Badge shrinks to 6.5pt before ellipsis; company capped before logo; nature multi-line continues below single slot; party wrap maxChars 52 + phones last; AS ARRANGED asserted full. Vitest overlap/logo/measured/pageCount green. Not `accepted`.
- **HAWB_DRAFT_REPORT_FORMAT_2 pin match pass (2026-12-05):** Dense chrome now restamps Draft-2 cell labels (`Carrier's` / Declared / Airport / Issuing signature); cert extract `…pro` / `…dangerous goods,` restored to `properly`; org logo @387,785 (81×39); company capped before logo; section grid restroke without second outer invent (shared HAWB skip). Vitest Draft-2 density + logo. Not `accepted`.
- **HAWB_DRAFT_REPORT_FORMAT section grid restroke (2026-12-05):** Value/agent wipes nick every section box; HAWB skips branding restroke path. Added `strokeHawbDraftSectionGrid` (full measured face lines + outer L/R/top/charges-floor) after dense chrome, then cell labels on top. Vitest 5/5. Not `accepted`.
- **HAWB_DRAFT_REPORT_FORMAT label clip fix (2026-12-05):** Value wipes (`size+5`) and tall agent wipe were shaving cell labels. Tighter HAWB wipes; dense chrome restamps `Issuing Carrier's Agent Name and city`, `Declared Value for Carriage/Customs`, `Airport of Destination` at pin coords; restore missing `s` in Carrier's. Vitest asserts full labels. Not `accepted`.
- **HAWB_DRAFT_REPORT_FORMAT pin/layout fix (2026-12-05):** Dense chrome + mapper vs pin `hawb-draft-report-format.pdf`. Fixes: UN/LOCODE→IATA on top strip (`AEAUH`→`AUH`); dual `PP` / `EK9876` / place without fieldSlot dual-paint; CTN @474.4 + `CTN - …` @373.5; `toCode` (DXB) beside destination city; bottom MAWB digit-run `17623456882`; `executedOn` from `invoiceDate|executedOn`; destination strips `(DXB)`; prepaid from freight terms. Org agent/signature chrome; brandingSlots stay null (pin has no logo). Page-2 airway T&C unchanged. Vitest `hawbDraftDenseChrome.test.ts` 5/5. Remaining: legal block Arimo vs pin word-glyphs; not `accepted`.
- **HAWB_DRAFT_REPORT_FORMAT LIVE Zoyan audit (2026-12-05):** READ-ONLY vs pin (pre-fix). Defects listed above were open; now addressed in follow-up decision. Not `accepted`.
- **HAWB_DRAFT_REPORT_FORMAT_1 LIVE Zoyan audit (2026-12-05):** READ-ONLY vs pin `hawb-draft-report-format-1.pdf`. Generated `tools/tmp-hawb-draft1/live-zoyan-bound-terms.pdf` + `catalogue-unbound-terms.pdf` (both append airway T&C). Product emits **10 pages** (9-copy face set + T&C); user wants **2** (1 face + T&C). Open defects + file:line fixes in `tools/tmp-hawb-draft1/AUDIT_HAWB_DRAFT_REPORT_FORMAT_1.md`: `maxPages:1` missing in `generateHawbOfficialPdf.ts` ~112; Draft-1 chrome never calls `strokeHawbDraftSectionGrid` (wipe grid gaps); `hawbFieldSlotMaxWidth.total:48` → `AS ARRAN`; badge maxW truncates long HAWB; no logo slot; mis-keyed `carrier`@658.9; unbound notify fixture merge. T&C append unchanged. **Not `accepted`.**
- **HAWB_DRAFT_REPORT_FORMAT pin density (2026-11-30):** Dense chrome now uses origin airport on AWB strip (`176|MAA|…` not DXB), restamps dual `PP`, `EK9876` by-carrier, `CHENNAI` place, issuing sign org, charge `0.00`/`S`/`K`; widened destination/flight clips; nature includes CTN via `hawbNatureLines`. Catalogue unbound test asserts pin landmarks. IATA/Account empty matches pin (no invented data). Not accepted.
- **INVOICE_REPORT_FORMAT_1 overlap (2026-11-30):** `stampInvoiceLabeledValue` now wraps Bill To / Consignee / Shipper into the column before Invoice No / Job No (pin band ~134→301); party address uses hard `\n` then `wrapTextToWidth`; Consignee near-label window tightened so it does not wipe Shipment/HBL; Format-1 pin Narration leftovers skipped when bound. Test `invoiceFormat1Overlap.test.ts`. Not accepted.
- **INVOICE_REPORT_FORMAT_1 letterhead (2026-11-30):** Dropped stray letterhead `TAX INVOICE` (@ y≈820) that collided with org name; rebuilt right address stack (hub / phone / email) via `normalizeInvoiceFormat1BrandingSlots` above the pin letterhead rule (~780.4); restroke full-width letterhead bottom (pin only had x≈180→578); skipped post-logo company re-stamp when logo is left of company (no double name). Not accepted.
- **INVOICE_REPORT_FORMAT_1 letterhead stack fix (2026-11-30):** Catalogue overlap was hub slot @800.4 dropped by `boxesOverlap(pad=4)` vs company size 15.8 → address/phone shifted onto phone/email baselines; email missing from letterhead. Fix: Format-1 baseline-gap address filter; pin ys 800.4/791.4/782.3 + company size 15.8; right-align `drawSafeText` clip; hub truncate; Bill To wipe pad 48 + leading ≈9; `wrapTextToWidth` preserves `\n` before WinAnsi collapse (party name/address rows). Vitest `invoiceFormat1Overlap.test.ts` 3/3 (incl. long address/email). Not accepted.
- **HBL queue chrome pass (2026-11-25):** `ORIGINAL_87` no longer takes shipper `companySlot` (agent name mid-page ~303,509). No invented logos when Fresa has none (`FORMAT_20`, `ORIGINAL_87`). MAGIC / FORMAT_14 / HKG keep right-header logo. FORMAT_14/16 company under logo (not Shipment Ref). Queue test `hblQueueLetterhead.test.ts`. Shipper-band audit clean across 114 HBL slots. Continue remaining catalogue HBL one-by-one vs Fresa pins.
- **FG_HBL_HKG vs Fresa pin (2026-11-25):** Matched `fg_hbl_hkg_rpm_ref_245.pdf`. F/Agent = org name+city; under-logo issuer + Tel/Email + Prepared By; signature `By {org}`; Code128 barcode at measured box; skip misaligned shipper/hblNo fieldSlots (org was landing in Shipper). Not accepted (needs sign-off).
- Plan map: `docs/reports/IMPLEMENTATION_PLAN_MAP.md` compares `Implemntation for report.md` to this frontend. Formats with a client layout/flow path are listed by default and auto-open PDF on `/reports/formats/:code` without Import / Bind / Activate.
- Format 8 Standard Invoice Arabic (`INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC`): Generate/auto-open now use the measured Fresa face (not the teal KSA JSON shell). JSON fallback theme/blocks were rewritten to black bilingual TAX INVOICE. Measured drawer embeds Arimo + Noto Naskh Arabic so bilingual labels survive.
- Full Fresa↔system map: `docs/reports/FRESA_SYSTEM_FORMAT_MAP.md` + `reports/references/fresa-system-format-map.csv` (`npm run report:format-map`). Measured faces (416) generate with Fresa colours/layout; org logo + company + footer use exact slots from `brandingSlots.generated.ts` (392 specs via `node scripts/enrich-measured-branding.mjs`). Header matches Fresa Tax Invoice pattern: **logo left, company/address right-aligned**. Remaining pinned specs were promoted with `node scripts/promote-specs-to-measured.mjs` (HAWB five stay hand-built). Generate prefers measured faces over referenceAccurate/JSON when available.
- Rotated PDFs (Format 2 Tax Invoice India and 17 others): geometry is mediaBox-space; faces store `rotateDeg` and the drawer calls `page.setRotation`. Content text/logo also draw with `rotate: 90°` so glyphs advance along +Y like the Fresa samples (fixes the sideways/scrambled Tax Invoice). Branding enrich treats high-X footers and tall letterhead strips for these faces. Invoice detail **Formats** / **Reports catalog** open `layouts=all` without a pinned code and list every commercial invoice strip in Recommended.
- Branding wipe fix (all measured faces): `wipeTextSlot` uses advance-along-Y for rotate-90 slots so white wipes no longer erase Client/IGM/table cells; org company is **not** stamped into body `companyWipes` (that caused “Zoyan Logistics” over party fields). Sample footer values are skipped before redraw; `YOUR COMPANY NAME` / Fresa demo placeholders swap to org company. Verified Format 2 extract: company only in letterhead + beneficiary, footer has single Printed By/Date/Page.
- Header/footer/logo coverage (develop): `enrich-measured-branding` now emits a Fresa-aligned logo + right company + footer chrome for **every** measured spec (392/392 logo+company). Generate always paints org logo via `ensureBrandingLogoSlot` (Format-1 box fallback). `resolveReportOrgChrome` prefers `organization.logo_url`, else bundled commercial PDF logo so reports are never logo-less.
- Critical path fix (2026-11-25): Invoice Formats were falling through to the JSON/html2canvas shell (missing logo, Shipper overlaps, wrong footer) instead of measured Fresa faces. `generateCatalogLayoutPdf` now **always** uses measured faces when registered (416 codes). JSON `brandLogoSrc` / shared chrome also fall back to the commercial logo. Remaining gap: opening every Fresa CDN PDF one-by-one for pixel acceptance still needs the Phase harness (`tools/reports` verify) — geometry redraw is measured, not yet `accepted` per MASTER_PROMPT layers.
- Format 2 overlay fix: letterhead wipes/address stamps are clamped to the tall header strip only (no more wiping Client `Phone : N/A` at x=143 or stamping org name onto IGM). Company is right-aligned in-strip; contact lines prefer address/web like Fresa.
- Conformance status is read from `reports/status.json`. That file is generated from `reports/signoff.csv`. A row with reviewer, date, and reference hash is `accepted`. A code with no reviewer is `in_progress`. Every other catalogue code is `reference_only`. Nothing is accepted.
- The catalogue still shows Generate. Non-accepted rows say "approximate, not final".
- A scanned PDF (fewer than 8 extracted text items) is `needs_manual` in the manifest. That overrides the default status.
- The same file URL is kept once. A later numbered-list heading replaces the four-column table heading, because the list name is the tighter section.
- A filename that already matches a registered code wins over a nearby URL match. That stops a neighbor entry from stealing the code.
- When a local pin under `src/features/reports/qa/fresa-references` has the same file name, the manifest copies it and logs `local-pin`. Anything else is downloaded. Nothing was skipped without a log line.
- Layout identity is the page size plus lines and rectangles, mapped through the PDF transformation matrix and rounded to 1 pt. Label text is the delta column, not part of the identity. There is no wider distance match: two files that differ by one rule stay in different layouts.
- 150 dpi PNGs and the saved HTML page are generated locally and left out of git. The PDFs, workbooks, text extracts, and CSV files are the pin.
- Poppler `pdftotext` and `pdftoppm` were on PATH and produced a text file and at least one PNG for every PDF.

## Phase status

| Phase | Status |
|---|---|
| 0 Inventory and clustering | Done. |
| 0.5 Code map, status file, layout recount | Done. |
| 1 Pilot extraction | Four pilots through round 8. None accepted. Full remesure after mask and pagination checker changes. |
| 2–8 | Not started. |

Counts from `reports/references/summary.json`:

| Count | Value |
|---|---|
| Registered catalogue codes | 852 |
| Files linked on the Fresa page | 451 |
| Files pinned | 451 |
| Download failures | 0 |
| PDF | 402 |
| Excel | 49 |
| Scanned (`needs_manual`) | 3 |
| Unique PDF layouts | **376** |
| Layouts with more than one file | 18 |
| Median extracted shapes on page 1 | 86 |
| Pinned files with no registered code | 135 |
| Catalogue codes with no pinned file | 545 |
| PDFs missing a text extract | 0 |
| PDFs missing a 150 dpi PNG | 0 |

Excel workbooks are not part of the 376. They have no page geometry.

The three scanned files are marked `needs_manual`. `BARCODE_AWB_REPORT_FORMAT` and `STANDARD_INVOICE_RPM_REF_79` stay in the report list. The Fresa Gold brochure is the third scanned file and is removed from the report list.

## Phase 0.5 counts

Code map (`reports/references/code-map.csv`): 852 catalogue codes, each with at most one file. 419 have a file (1 manual override, 104 `rpm_ref`, 314 normalized name). No file is used twice. Proposed code `ADVANCE_SHIPPING_NOTE_LOCATION_WISE_1` has the Location Wise- 1 PDF, so `ADVANCE_SHIPPING_NOTE_LOCATION_WISE` keeps only the base PDF.

The 545 codes that had no phase-0 filename match:

| Triage | Count |
|---|---|
| name_mismatch (proposed reference filled in) | 124 |
| no_reference | 418 |
| unknown | 3 |

The references that had no registered code. This is the original 135, plus the Location Wise- 1 file once it stopped sharing a registered code:

| Triage | Count |
|---|---|
| ignore | 108 |
| should_register | 28 |

Ignore means do not add a new catalogue code. One of those is the brochure. The rest are files that are now the reference for a code that already exists. `should_register` means the file still has no catalogue code. The 23 generic invoices and notices from the first pass are in that 28, along with Location Wise- 1.

Layouts, same 402 PDFs, detail-row rules removed from the second hash. `layouts.csv` was not changed:

| Fingerprint | Layouts |
|---|---|
| Strict (phase 0) | 376 |
| Detail-row lines excluded | 374 |

Status: 0 accepted, 6 in progress, 846 reference only.

## Open questions

- This repo cannot add a backend `generate(code, recordId)` payload. The status badge is client-side. Confirm that is enough until a backend repo is in the workspace.
- 376 of 402 PDFs are their own layout at a 1 pt geometry rounding. Eighteen clusters have more than one member, and some of those mix families (a MAWB draft sits with several HBL files; an arrival confirmation sits with delivery confirmations). Phase 1 should review those clusters before treating one cluster as one spec. I did not loosen the match to force a smaller number.
- 545 registered codes had no phase-0 filename match. 135 pinned files had no registered code. The code map and the triage CSVs below are that split. `ADVANCE_SHIPPING_NOTE_LOCATION_WISE_1` is a proposed code for the Location Wise- 1 file. It is not in the 852-code registry.
- The 402 PDFs and 49 Excel files were committed in `ce4a25f0` as normal git objects, not Git LFS. This phase removes the Fresa Gold brochure from that pin. PNGs stay gitignored.
- Catalogue gating defaults to soft (`VITE_REPORTS_GATE` unset). Hard gating is implemented for v2 invoice codes: they are previewed and generated only when status is `accepted`. Nothing is accepted, so hard mode withholds all 26. Browse still opens the entry and shows "format not available yet".
- `defaultPdfStyle` is not a field on `OrganizationProfile` or `Company`, and `reports.engine` is not a stored setting. The four Generate PDF screens call `generateInvoicePdf` (quotation and credit/debit notes through their mappers). Treating a missing value as classic matches current behavior. A stored per-company style needs a backend column that this repo cannot name. Do not invent the column.

## Decisions: Remove FG Delivery Order SEA Format-10 from catalogue (2026-12-15) — not accepted

Removed `FG_DELIVERY_ORDER_SEA_FORMAT_10` from `deliveryOrderFormatCatalog` and added it to `deliveryOrderMeasuredDuplicateCatalog` hide set (duplicate of SEA Format-3 face). Generator may remain for RPM alias; not listed in dashboard. Vitest deliveryOrderMeasuredDuplicateCatalog. Not accepted.

## Decisions: FG E-Delivery Order / E-DO SEA Format-1 / Export DO dynamic family — not accepted

Three registered sea delivery-order codes (`FG_E_DELIVERY_ORDER`, `FG_E_DELIVERY_ORDER_SEA_FORMAT_1`, `FG_EXPORT_DELIVERY_ORDER`) plus RPM aliases (`FG_EDELIVERY_ORDER_RPM_REF_837`, `FG_E_DELIVERY_ORDER_SEA_FORMAT1_RPM_REF_1147`, `FG_EXPORT_DELIVERY_ORDER_RPM_REF_1209`) now render through `src/features/reports/utils/generateFgEDeliveryOrderFamilyPdf.ts` (org letterhead, SEA Format-5-style meta for E-DO variants, seal cargo table with wrap, export branch/meta/letter face, Joint Tank Services tank-return chrome on E-DO SEA Format-1, KingFisher Wings footer). Matchers require `E_`/`EDELIVERY` or export/837/1147/1209 refs and reject `FG_DELIVERY_ORDER_SEA_FORMAT_1`, `FG_DELIVERY_ORDER_SEA_FORMAT_5`, and cross-variant overlap. Wired in `generateCatalogLayoutPdf.ts` before the non-E SEA family with `prefersDedicatedClientPdfOverPack` true. Not accepted — no pin raster diff or sign-off.

## Decisions: FG Delivery Order SEA Format 1/3/5/6/7/10 dynamic family — not accepted

Six registered sea delivery-order catalogue codes (`FG_DELIVERY_ORDER_SEA_FORMAT_1`, `_3`, `_5`, `_6`, `_7`, `_10`) plus RPM aliases (`FORMAT1_RPM_REF_538`, `FORMAT3_RPM_REF_560`, `FORMAT5_RPM_REF_628`, `FORMAT6_RPM_REF_668`, `FORMAT7_RPM_REF_755`, `FORMAT10_RPM_REF_1395`) now render through one dedicated pdf-lib module `src/features/reports/utils/generateFgDeliveryOrderSeaFamilyPdf.ts` (org letterhead, growing wrap cells, KingFisher Wings footer). Format-10 shares the Format-3 face (BL Status / Manifest / Dear Sir | Remarks / Terms header only). Matchers reject `DELIVERY_ORDER_REPORT_FORMAT_*`, `FG_E_DELIVERY_ORDER_SEA_FORMAT_1`, Abu Dhabi, Air, Trucker, and SEA Format-8; Format-10 is matched before Format-1 so `FORMAT_10` does not steal `FORMAT_1`. Wired in `generateCatalogLayoutPdf.ts` with `prefersDedicatedClientPdfOverPack` true for all six. Not accepted — no pin raster diff or sign-off.

## Verification log

### 2026-12-23 — Format-5 charge row height and alignment (not accepted)

```text
npx vitest run src/features/reports/templates/official/invoiceFormat5Generate.test.ts
# Test Files  1 passed (1)
# Tests  6 passed (6)
```

Regenerated `reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf` with live job `JOB/FE/11/26/00029`. Charge row rules measure 333.5 and 356.7 (23.2 pt). Description lines are 7.9 pt. Qty `1` starts at x 242.55; rate `12,000.00` ends at 284.83; currency `AED` is centered; total ends at 576.53. Cargo crop `shared-fix/F5-cargo-row.png` keeps `2.000`, `200.000`, `0.660` and a blank Volume Weight. Pin comparison crops: `F5-gen-cols-hi.png`, `F5-pin-cols-hi.png`, `F5-gen-desc-hi.png`, `F5-pin-desc-hi.png`. Header labels remain regular weight against the pin bold headers. Not accepted.

### 2026-12-23 — Format-5 wrap and invoice mapping audit (not accepted)

```text
npx vitest run src/features/reports/templates/official/invoiceFormat5Generate.test.ts src/features/reports/templates/official/invoiceFormat3Generate.test.ts src/features/reports/templates/referenceAccurate/referenceAccurate.layout.test.ts
# Test Files  3 passed (3)
# Tests  13 passed (13)
```

Format-5 charge crop `reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/F5-charge-wrap.png` wraps `Ocean Freight international` / `carriage and handling` inside the Charges cell. Cargo crop `shared-fix/F5-cargo-row.png` keeps headers and live `2.000`, `200.000`, `0.660`, with Volume Weight blank. Mapping audit: `invoice-map-audit.txt`. Batch generate `_failures.txt` = `none`. Charge-band pairs are under `batch-bands/`. Not accepted.

### 2026-12-21 — AWB Kingfisher Wings charges footer (not accepted)

```text
npx vitest run src/features/reports/utils/generateHawbKingfisherWingsPdf.test.ts
# Test Files  1 passed
```

Generated AWB charges crop `reports/qa/kf-house-faces/awb-charges.png` vs reference `reports/qa/kf-awb-pin/ref-charges-hi.png`. Labels and tab structure follow the house pin. Not accepted.

### 2026-12-21 — HBL / AWB Kingfisher Wings house faces (not accepted)

```text
npx vitest run src/features/reports/utils/generateHblKingfisherWingsPdf.test.ts src/features/reports/utils/generateHawbKingfisherWingsPdf.test.ts src/features/reports/utils/officialFormatGovernance.test.ts src/features/reports/constants/hawbFormatCatalog.test.ts
# Test Files  4 passed (4)
# Tests  12 passed (12)
```

Dashboard `/reports/dashboard` after staff login: **HBL Kingfisher Wings** first in HBL and **AWB Kingfisher Wings** first in HAWB, both bold red. Generated faces are 1-page A4 with no terms page. PNGs: `reports/qa/kf-house-faces/hbl-1.png`, `awb-1.png`, `dashboard.png`. Not accepted.

### 2026-12-21 — Invoice Formats 1/2/3/4/5/7/8 cleanup (not accepted)

Live-like generate for Formats 1–5, 7, 8 + pdftoppm PNGs. Browser modal not reopened (PNG substitute).

```text
npx vitest run invoiceFormat1Overlap.test.ts invoiceFormat4Generate.test.ts invoiceFormat5Generate.test.ts invoiceFormat7Generate.test.ts invoiceFormat8Generate.test.ts --maxWorkers=1
# Format-1/4/5/7/8 generate suites passed (Format-5 job-bound retried after file lock)
```

PNG: `reports/qa/fresa-multi-format/invoice-formats-1-8-audit/live5-f{1,2,3,4,5,7,8}-1.png` vs `pin-f*-1.png`. Remaining defects logged under Decisions. Not accepted.

### 2026-12-19 — Invoice live charges and container rows (not accepted)

PDF generate + pdftoppm PNG check against the live job shape. Browser modal not reopened.

```text
npx vitest run invoiceFormat3CompactCharges.test.ts invoiceFormat3CargoClearance.test.ts invoiceFormat3Generate.test.ts --maxWorkers=1
# Test Files 3 passed — 8 tests
npx vitest run invoiceFormat1Overlap.test.ts --maxWorkers=1
# Test Files 1 passed — 3 tests
```

PNG: `reports/qa/fresa-multi-format/invoice-format3-user-preview/live10-f3-band.png`, `live10-f11-band.png`, `live8-f1-band.png`, `live8-f5-cargo.png`. Not accepted.

### 2026-12-19 — Invoice catalogue family bound generate (not accepted)

PDF generate/pdfjs verification (no Reports UI chrome change this pass). Classic invoice PDF unchanged.

```text
npx vitest run invoiceFormatsCatalogueBound.test.ts invoiceFormatsMeasuredFamilyBound.test.ts
  invoiceFormats1to10BoundGenerate.test.ts invoiceFormats11to19BoundGenerate.test.ts
  invoiceFormatsAllBoundGenerate.test.ts referenceAccurate.test.ts --maxWorkers=1
# Catalogue bound: Test Files 1 passed — 119 catalogue invoice codes, 9 live charge lines, total 1,335.00
# Measured family bound: Test Files 1 passed
# Formats 1–10 / 11–19 / AllBound / referenceAccurate: passed

npx vitest run invoiceFormat{1Overlap,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21}Generate
  purchaseInvoiceFormat{1,2}Generate format2Letterhead --maxWorkers=1
# Dedicated format generate suites passed after re-run of Windows UNKNOWN file-lock writes
```

Caveats: Formats 22–85 aliased (no dedicated pin). Pixel/raster vs Fresa not run. Some bound sparse fixtures still keep pin bank/port sample text when the record has no replacement field. Not `accepted`.

### 2026-12-18 — Invoice Formats 1–10 meta + charge grid (not accepted)

```text
npx vitest run …invoiceFormat3CargoClearance.test.ts …invoiceFormats1to10BoundGenerate.test.ts …format2Letterhead.test.ts --maxWorkers=1
# Test Files  3 passed (3)
# Tests  15 passed (15)
```

### 2026-12-18 — Invoice Format-3 cargo clearance (not accepted)

```text
npx vitest run …invoiceFormat3CargoClearance.test.ts …invoiceFormats1to10BoundGenerate.test.ts …format2Letterhead.test.ts --maxWorkers=1
# Test Files  3 passed (3)
# Tests  14 passed (14)
```

### 2026-12-18 — Invoice Formats 1–10 bound generate (not accepted)

Format-2 rotate early-return fixed; rotated charge stamp; labeled wipe/draw uses `rotateDeg`. Bound suite + Format-2 letterhead pass.

```text
npx vitest run …invoiceFormats1to10BoundGenerate.test.ts …format2Letterhead.test.ts --maxWorkers=1
# Test Files  2 passed (2)
# Tests  13 passed (13)
```

### 2026-12-18 — HBL Sea Waybill TP-251218 (not accepted)

Pin page-1 underlay (exact section grid/colors, no invented outer page border) + pale-blue COPY / Non Negotiable watermark after cargo wipes; job wipe+stamp; BL Terms page 2.

```text
npx vitest run …generateHblSeaWaybillPdf.test.ts
# Test Files  1 passed (1)
# Tests  2 passed (2)
```

### 2026-12-18 — HBL official BL Terms as page 2 (not accepted)

```text
npx vitest run …appendOfficialCustomerTermsPdf.test.ts …hblDraftFormat6Generate… …hblDraftFormat23Generate…
# Test Files  3 passed (3)
# Tests  10 passed (10) — terms scaled to face size; Format 6/23 page 2 = BL Terms @ 595×842
```

### 2026-12-18 — Jasper 23–147 truncate + Format 147 container dedupe (not accepted)

Per-field BoundChrome slice strip finished for waves 40–147; Format 147 family container-once + whole-word put.

```text
npx vitest run …generateHblDraftFormat147FamilyPdf.test.ts …hblDraftFormat23Generate… …hblDraftFormat25Generate… …hblDraftFormat27Generate… …hblDraftFormat88Generate… …hblDraftFormat140Generate… …fgHblFormat10Generate…
# Test Files  6 passed (6)
# Tests  16 passed (16) — 147 family (container once) + 23/25/27/88/140
```

### 2026-12-18 — Jasper 1–87 container dedupe + no truncated text (not accepted)

Shared rpm_ref cargo band + Format 6 / FG14 dedicated+measured paths: each container once; whole-word fit (no `slice(0,N)` mid-value chop). Cluster: Format 6, 75, 87, FG14, FG10, Draft 29 + `hblRealMarksOnly`.

```text
npx vitest run src/features/reports/templates/official/hblShared/hblRealMarksOnly.test.ts \
  src/features/reports/templates/official/hblDraftFormat6Generate.test.ts \
  src/features/reports/templates/official/hblDraftFormat75Generate.test.ts \
  src/features/reports/templates/official/hblDraftFormat87Generate.test.ts \
  src/features/reports/templates/official/fgHblFormat14Generate.test.ts \
  src/features/reports/templates/official/fgHblFormat10Generate.test.ts \
  src/features/reports/templates/official/hblDraftFormat29/hblFormat29RoutingCargo.test.ts --reporter=dot
# Test Files  7 passed (7) — Format 75/87 retried after transient GENERATED.pdf file lock
# Tests  22 passed (22)
```

### 2026-12-18 — HBL container-number dual-print fix (not accepted)

Shared `hblRealMarksOnly` / `hblSplitContainerNumbers`: when marksFromJob echoes container nos, stamps that also list containers no longer double-print. Applied to Shipping Instructions, Magic/Format 10, 16, 20, 23, 25, 26, 29, HKG, labeled-routing helper, Jasper pilot rows, PoD table (one row per deduped container).

```text
npx vitest run …hblRealMarksOnly… …ShippingInstructions… …Format29… …Magic… …PoD… …Format25…
# helpers + named formats green (see session)
```

### 2026-12-17 — HBL Draft Jasper 25 dynamic containers + in-section wrap (not accepted)

Marks/container column lists every job container under `CONTAINER NO :` (no 5-row cap) down to freight floor; routing/cargo/issue values whole-word wrap with wipeCeiling/floorY; pin seal leftovers (`SL345567`, `M. SEAL`, etc.) skipped on bound paint.

```text
npx vitest run src/features/reports/templates/official/hblDraftFormat25Generate.test.ts src/features/reports/templates/official/hblDraftFormat25/hblFormat25RoutingCargo.test.ts --reporter=verbose
# Test Files  2 passed (2)
# Tests  4 passed (4)
```

### 2026-12-17 — HBL Draft Jasper 23 dynamic container band + in-section wrap (not accepted)

Container particulars grow one row per job container (floor above freight note); routing/cargo/footer values use whole-word wrap with wipeCeiling/floorY so section labels (Container No., Seal No., Place of Acceptance, Number of Original MTD, etc.) stay intact and values stay inside their cells.

```text
npx vitest run src/features/reports/templates/official/hblDraftFormat23Generate.test.ts --reporter=verbose
# Test Files  1 passed (1)
# Tests  2 passed (2)
```

### 2026-12-17 — HBL Draft Jasper 23 dynamic + typography (not accepted)

Root cause: measured face mixed page-2 ≤4.5pt conditions onto page-1 Shipper/routing grid. Fix: skip those glyphs on page 1; dedicated bound chrome owns parties/MTD/routing/cargo/container/freight (no dual-paint).

```text
npx vitest run src/features/reports/templates/official/hblDraftFormat23Generate.test.ts --reporter=verbose
# Test Files  1 passed (1)
# Tests  2 passed (2)
```

### 2026-12-17 — Job-bound batch: FG PoD + Jasper HBL set (not accepted)

Codes: `FG_PROOF_OF_DELIVERY`, `FG_HBL_HKG`, `FG_HBL_FORMAT_1`, `FG_HBL_FORMAT_10`, `FG_HBL_MAGICLOGISYS`, `FG_HBL_FORMAT_16`, `FG_HBL_FORMAT_20`, `HBL_DRAFT_REPORT_FORMAT_23`, `HBL_DRAFT_REPORT_FORMAT_29`. Layout/label colors unchanged; job hydrate + pin-anchor stamps only.

```text
npx vitest run src/features/reports/utils/generateProofOfDeliveryReportFormatPdf.test.ts src/features/reports/utils/jobBoundBatchSeaFormats.test.ts src/features/reports/templates/official/fgHblMagiclogisysGenerate.test.ts --reporter=verbose
# Test Files  3 passed (3)
# Tests  15 passed (15)
```

### 2026-12-16 — CFS Receipt + Shipment P&L + Job Houses dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateCargoReceiptNotePnlJobHouses.test.ts src/features/reports/utils/generateJobHousesRecordListPdf.test.ts --reporter=verbose
# Test Files  2 passed (2)
# Tests  7 passed (7)
```

### 2026-12-16 — Surrendered Letter + TDR + Truck Cargo Pickup dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateSurrenderedLetterTdrTruckPickup.test.ts --reporter=verbose
# Test Files  1 passed (1)
# Tests  4 passed (4)
```

### 2026-12-16 — Stuffing Report + Jasper dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateStuffingReportFamilyPdf.test.ts --reporter=verbose
# Test Files  1 passed (1)
# Tests  4 passed (4)
```

### 2026-12-16 — Shipment Status Confirmation + Shipping Instruction dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateShipmentStatusConfirmationReportFormatPdf.test.ts src/features/reports/utils/generateShippingInstructionReportFormatPdf.test.ts --reporter=verbose
# Test Files  2 passed (2)
# Tests  6 passed (6)
```

### 2026-12-17 — HBL Draft Jasper 1 / FG_HBL_FORMAT_1 dynamic (not accepted)

```text
npx vitest run src/features/reports/templates/official/fgHblFormat1Generate.test.ts src/features/reports/utils/jobBoundBatchSeaFormats.test.ts --reporter=verbose
# Test Files  2 passed (2)
# Tests  12 passed (12)
# QA: reports/qa/fresa-multi-format/hbl-format1-jasper/GENERATED.pdf
# Ref pin: reports/references/files/fg_hbl_format1_user_ref_draft.pdf
```

### 2026-12-16 — HBL Draft Jasper 14 / FG_HBL_FORMAT_14 dynamic (not accepted)

```text
npx vitest run src/features/reports/templates/official/fgHblFormat14Generate.test.ts --reporter=verbose
# Tests  2 passed (2)
# QA: reports/qa/fresa-multi-format/mtd-format14-505/GENERATED.pdf
```

### 2026-12-15 — Sailing Confirmation dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateSailingConfirmationReportFormatPdf.test.ts --reporter=verbose
# Sailing Confirmation dedicated face
```

### 2026-12-15 — Prealert USA Jasper + Proof Of Delivery dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generatePrealertUsaJasperReportFormatPdf.test.ts src/features/reports/utils/generateProofOfDeliveryReportFormatPdf.test.ts --reporter=verbose
# Prealert USA Jasper + Proof Of Delivery dedicated faces
```

### 2026-12-15 — Letter Of Guarantee + Pickup Confirmation dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateLetterOfGuaranteeReportFormatPdf.test.ts src/features/reports/utils/generatePickupConfirmationReportFormatPdf.test.ts --reporter=verbose
# Letter Of Guarantee + Pickup Confirmation dedicated faces
```

### 2026-12-15 — ISF Filing Document (+ Format-1) dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateIsfFilingDocumentFamilyPdf.test.ts --reporter=verbose
# ISF Filing Document + Format-1 dedicated faces
```

### 2026-12-15 — Import Security Filling Jasper AMS + Import Tally Sheet dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateImportSecurityFillingJasperAmsPdf.test.ts src/features/reports/utils/generateImportTallySheetReportFormatPdf.test.ts --reporter=verbose
# Import Security Filling Jasper AMS + Import Tally Sheet dedicated faces
```

### 2026-12-15 — FG Notice Of Delivery dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateFgNoticeOfDeliveryPdf.test.ts --reporter=verbose
# FG Notice Of Delivery dedicated face
```

### 2026-12-15 — FG Delivery Note Format-1 + Format UK dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateFgDeliveryNoteFormatFamilyPdf.test.ts --reporter=verbose
# FG Delivery Note Format-1 + Format UK dedicated faces
```

### 2026-12-15 — FG Delivery NOC Letter + FG Delivery Note dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateFgDeliveryNocLetterPdf.test.ts src/features/reports/utils/generateFgDeliveryNotePdf.test.ts --reporter=verbose
# FG Delivery NOC Letter + FG Delivery Note dedicated faces
```

### 2026-12-15 — Hide RPM 871 + FG Consignment Delivery Note family dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/arrivalNoticeSeaMeasuredDuplicateCatalog.test.ts src/features/reports/utils/generateFgConsignmentDeliveryNoteFamilyPdf.test.ts --reporter=verbose
# 871 hidden; FG Consignment Delivery Note + Format-1 dedicated faces
```

### 2026-12-15 — FG Arrival Information dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateFgArrivalInformationPdf.test.ts --reporter=verbose
# Test Files 1 passed / Tests 4 passed — ARRIVAL INFORMATION intact; parties + cargo wrap
```

### 2026-12-15 — FCR Document Report Format dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateFcrDocumentReportFormatPdf.test.ts --reporter=verbose
# Test Files 1 passed / Tests 4 passed — FCR title intact; long beneficiary/cargo wrap
```

### 2026-12-15 — Exchange Letter To Carrier Agent dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateExchangeLetterToCarrierAgentPdf.test.ts --reporter=verbose
# Test Files 1 passed / Tests 4 passed — EXCHANGE LETTER intact; BL + consignee wrap
```

### 2026-12-15 — Delivery Confirmation Report Format dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateDeliveryConfirmationReportFormatPdf.test.ts --reporter=verbose
# Test Files 1 passed / Tests 4 passed — title intact; Client|Notify parties grow; Dear Sir letter wraps
```

### 2026-12-15 — Consol IGM / Cell Note / VGM Form / Delivery Confirmation OSA dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateConsolIgmFillingLetterJasperPdf.test.ts src/features/reports/utils/generateContainerMovementFacilitationCellNotePdf.test.ts src/features/reports/utils/generateContainerVgmFormPdf.test.ts src/features/reports/utils/generateDeliveryConfirmationOsaPdf.test.ts
# Test Files 4 passed / Tests 17 passed — matcher true/false, Blob > 800 bytes, intact titles (no CONT AINER / DELIVER Y),
# long vessel/consignee/shipper/client/remarks/ports keep every token (hard-break only for unbreakable tokens),
# IGM multi-container + 30-row page break with Page N of N, VGM one form per container, no Fresa/FRESA DEMO text
npx vitest run (those 4 + Carting, Arrival Confirmation family, Booking Confirmation Air)
# Test Files 7 passed / Tests 33 passed
npx eslint <new faces + tests + kit + generateCatalogLayoutPdf>   # exit 0
npx tsc -b   # no errors in the new/edited files (pre-existing unrelated errors remain in DeliveryOrder* files)
```

Visual check: rendered all four faces (browse demo + entity-bound) to PNG via pdftoppm and compared with the left panes of `reports/review/sea_docs/*.png`; no overlap/clipping observed. Related run (prefersDedicatedClientPdfOverPack + deliveryOrderMeasuredDuplicateCatalog + phase3BrandingSeparation + the 4 new tests): 31/32 passed; the one failure is phase3BrandingSeparation "org without logo" (`applyReportCompanyBrandingToPdfData`, not touched here). A full `vitest run src/features/reports` was interrupted (too slow) and not completed. Not `accepted`.

### 2026-12-15 — Arrival Confirmation trio + Cargo Manifest + Carting Confirmation dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateArrivalConfirmationFamilyPdf.test.ts src/features/reports/utils/generateCargoManifestReportFormatPdf.test.ts src/features/reports/utils/generateCartingConfirmationReportFormatPdf.test.ts
# Test Files 3 passed / Tests 19 passed — matcher true/false (FG_ARRIVAL_INFORMATION, Format-2…21 excluded), Blob returned,
# long port/party/commodity text wraps with every token present, pdfjs text-box overlap check, multi-page header repeat,
# row taller than a page sliced (all tokens kept), entity-bound no demo leak, browse demo has no "fresa"
```

### 2026-12-15 — Arrival Confirmation trio + Cargo Manifest + Carting Confirmation dynamic (not accepted)

```text
npx vitest run src/features/reports/utils/generateArrivalConfirmationFamilyPdf.test.ts src/features/reports/utils/generateCargoManifestReportFormatPdf.test.ts src/features/reports/utils/generateCartingConfirmationReportFormatPdf.test.ts
# Test Files 3 passed / Tests 19 passed — matcher true/false (FG_ARRIVAL_INFORMATION, Format-2…21 excluded), Blob returned,
# long port/party/commodity text wraps with every token present, pdfjs text-box overlap check, multi-page header repeat,
# row taller than a page sliced (all tokens kept), entity-bound no demo leak, browse demo has no "fresa"
```

### 2026-12-15 — Hide Arrival Confirmation/Information RPM REF dupes (not accepted)

```text
npx vitest run src/features/reports/utils/arrivalNoticeSeaMeasuredDuplicateCatalog.test.ts --reporter=verbose
# Test Files 1 passed / Tests 2 passed — 732 / 152 / 839 hidden; ARRIVAL_CONFIRMATION* + ARRIVAL_INFORMATION kept
```

### 2026-12-15 — Sea Docs Extra DO hide + Job Houses dynamic (not accepted)

```
npx vitest run src/features/reports/utils/seaDocsExtraDuplicateCatalog.test.ts src/features/reports/utils/generateJobHousesRecordListPdf.test.ts --reporter=verbose
# Test Files 2 passed / Tests 5 passed — DO 2/4/5/6/7/11/12 hidden; Job Houses matcher + generate + entityBound
```

### 2026-12-15 — Remove FG Delivery Order SEA Format-10 (not accepted)

```
npx vitest run src/features/reports/utils/deliveryOrderMeasuredDuplicateCatalog.test.ts --reporter=verbose
# Test Files 1 passed — SEA Format-10 hidden from catalogue
```

### 2026-12-15 — FG E-Delivery Order family (E-DO / E-DO SEA Format-1 / Export DO) (not accepted)

```
npx vitest run src/features/reports/utils/generateFgEDeliveryOrderFamilyPdf.test.ts --reporter=verbose
# Test Files 1 passed / Tests 3 passed — matcher isolation + smoke all three faces + entity-bound no-leak
```

### 2026-12-15 — FG Delivery Order SEA Format 1/3/5/6/7/10 dynamic (not accepted)

```
npx vitest run src/features/reports/utils/generateFgDeliveryOrderSeaFamilyPdf.test.ts --reporter=verbose
# Test Files 1 passed / Tests 3 passed — matcher isolation + smoke generate all six SEA faces
```

### 2026-12-15 — FG Delivery Order Format-16 dynamic + Air USA 1-page (not accepted)

```
npx vitest run src/features/reports/utils/generateFgDeliveryOrderFormat16Pdf.test.ts src/features/reports/utils/generateFgDeliveryOrderAirUsaPdf.test.ts --reporter=verbose
# Test Files 2 passed / Tests 6 passed — Format-16 Delivery Note + Air USA 1-page
```

### 2026-12-15 — FG Delivery Order Air USA / For Trucker / Format-8 dynamic (not accepted)

```
npx vitest run src/features/reports/utils/generateFgDeliveryOrderAirUsaPdf.test.ts src/features/reports/utils/generateFgDeliveryOrderForTruckerPdf.test.ts src/features/reports/utils/generateFgDeliveryOrderFormat8Pdf.test.ts --reporter=verbose
# Test Files 3 passed / Tests 9 passed — Air USA, Trucker WO, Format-8 gate pass, no demo leak
```

### 2026-12-15 — FG Delivery Order Air Format-1 / Format-2 dynamic (not accepted)

```
npx vitest run src/features/reports/utils/generateFgDeliveryOrderAirFormat1Pdf.test.ts src/features/reports/utils/generateFgDeliveryOrderAirFormat2Pdf.test.ts --reporter=verbose
# Test Files 2 passed / Tests 6 passed — Format-1 table wrap + Format-2 stacked goods, no demo leak
```

### 2026-12-15 — FG Delivery Order Abu Dhabi dynamic (not accepted)

```
npx vitest run src/features/reports/utils/generateFgDeliveryOrderAbuDhabiPdf.test.ts --reporter=verbose
# Test Files 1 passed / Tests 3 passed — Consignee/D.O meta, wrap cargo, no demo leak
```

### 2026-12-15 — Delivery Order Report Format-18 dynamic (not accepted)

```
npx vitest run src/features/reports/utils/generateDeliveryOrderFormat18Pdf.test.ts --reporter=verbose
# Test Files 1 passed / Tests 3 passed — intact title, wrap cargo, no demo leak
```

### 2026-12-15 — Delivery Order Report Format-17 generate/UI fix (not accepted)

```
npx vitest run src/features/reports/utils/generateDeliveryOrderFormat17Pdf.test.ts --reporter=verbose
# Test Files 1 passed / Tests 3 passed — intact title, wrap cargo, no demo leak
```

### 2026-12-15 — Delivery Order Report Format-1 dynamic (not accepted)

```
npx vitest run src/features/reports/utils/generateDeliveryOrderFormat1Pdf.test.ts --reporter=verbose
# Test Files 1 passed / Tests 3 passed — letterhead, release box, wrap cargo, no demo leak
```

### 2026-12-14 — Hide Delivery Order (48) RPM REF duplicates (not accepted)

```
npx vitest run src/features/reports/utils/deliveryOrderMeasuredDuplicateCatalog.test.ts --reporter=verbose
# Test Files 1 passed / Tests 2 passed — DO RPM REF twins + POD sample alias hidden
```

### 2026-12-14 — Hide FG SEA Format-3 + Without Charges RPM dupes (not accepted)

```
npx vitest run src/features/reports/utils/arrivalNoticeSeaMeasuredDuplicateCatalog.test.ts --reporter=verbose
# Test Files 1 passed / Tests 2 passed — FG SEA Format-3 + Air/SEA Without Charges RPM hidden
```

### 2026-12-14 — Hide FG Arrival/Cargo RPM REF duplicates (not accepted)

```
npx vitest run src/features/reports/utils/arrivalNoticeSeaMeasuredDuplicateCatalog.test.ts --reporter=verbose
# Test Files 1 passed / Tests 2 passed — FG 399/593/893/233/553 hidden; canonical kept
```

### 2026-12-14 — FG Arrival Notice family letterhead batch (not accepted)

```
npx vitest run src/features/reports/utils/generateFgArrivalNoticeFamilyPdf.test.ts --reporter=verbose
# Test Files 1 passed / Tests 4 passed — letterhead on 399/593/893/Without Charges
```

### 2026-12-14 — Export Container Release Order Format1 rpm_ref_553 header/footer (not accepted)

```
npx vitest run src/features/reports/utils/generateExportContainerReleaseOrderFormat1Pdf.test.ts --reporter=verbose
# Test Files 1 passed / Tests 3 passed — org header, CRO body, KingFisher footer
```

### 2026-12-14 — FG Cargo Arrival Notice rpm_ref_233 dynamic (not accepted)

```
npx vitest run src/features/reports/utils/generateFgCargoArrivalNoticePdf.test.ts --reporter=verbose
# Test Files 1 passed / Tests 3 passed — ARRIVAL NOTICE layout, wrap cells, no demo leak
npx vitest run src/features/reports/utils/prefersDedicatedClientPdfOverPack.test.ts --reporter=verbose
# Test Files 1 passed / Tests 5 passed — includes FG rpm_ref_233 routing
```

### 2026-12-14 — FG Cargo Arrival Notice SEA Format3 rpm_ref_1322 dynamic (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeSeaWithoutChargesPdf.test.ts --reporter=verbose
# Test Files 1 passed / Tests 4 passed — 1322 dynamic wrap, Agent + 6-col goods
```

### 2026-12-14 — FG Cargo Arrival Notice SEA rpm_ref_1172 typography/dynamic (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeSeaFormat3Pdf.test.ts --reporter=verbose
# 1 file / 4 tests passed — HBL title, bold labels, Client|Shipper, growing cells
```

### 2026-12-14 — SEA Arrival Notice FCL Vietnam (Format-10 / rpm_ref_420) truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeSeaFormat10Pdf.test.ts src/features/reports/utils/arrivalNoticeSeaMeasuredDuplicateCatalog.test.ts src/features/reports/utils/generateSeaArrivalNoticeLclVietnamPdf.test.ts --reporter=verbose
# 3 files / 8 tests passed — navy bilingual title, FCL cargo + charges, RPM_REF_420 hidden; LCL still distinct
```

### 2026-12-14 — SEA Arrival Notice LCL Vietnam truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateSeaArrivalNoticeLclVietnamPdf.test.ts src/features/reports/utils/arrivalNoticeSeaMeasuredDuplicateCatalog.test.ts src/features/reports/utils/prefersDedicatedClientPdfOverPack.test.ts --reporter=verbose
# 3 files / 9 tests passed — navy bilingual title, LCL cargo headers, RPM_REF_422 hidden from catalogue
```

### 2026-12-14 — Cargo Arrival Notice Report Format-1 dynamic face (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeReportFormat1Pdf.test.ts src/features/reports/utils/prefersDedicatedClientPdfOverPack.test.ts --reporter=verbose
```

### 2026-12-14 — SEA Without Charges Generate/auto-open hardening (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeSeaWithoutChargesPdf.test.ts src/features/reports/utils/prefersDedicatedClientPdfOverPack.test.ts src/features/reports/utils/generateCatalogLayoutPdf.withoutCharges.integration.test.ts src/features/reports/utils/clientLayoutFallback.test.ts --reporter=verbose
# 4 files / 11 tests passed — full "CARGO ARRIVAL NOTICE" title via generateCatalogLayoutPdf; RPM_REF_251 matcher; pack bypass
```

### 2026-12-14 — Dedicated client faces prefer Generate over shared pack (not accepted)

```
npx vitest run src/features/reports/utils/clientLayoutFallback.test.ts src/features/reports/utils/prefersDedicatedClientPdfOverPack.test.ts src/features/reports/utils/generateCargoArrivalNoticeSeaWithoutChargesPdf.test.ts --reporter=verbose
```

### 2026-12-14 — Cargo Arrival Notice SEA Without Charges (rpm_ref_251) truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeSeaWithoutChargesPdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-14 — Cargo Arrival Notice SEA Without Charges Format-1 truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeSeaWithoutChargesFormat1Pdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-14 — Cargo Arrival Notice SEA Format-2 truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeSeaFormat2Pdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-14 — Cargo Arrival Notice SEA Format-1 truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeSeaFormat1Pdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-14 — Cargo Arrival Notice SEA Format-3 truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeSeaFormat3Pdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-14 — Arrival Notice Format-10 SEA FCL Vietnam truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeSeaFormat10Pdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-14 — Arrival Notice Format-9 SEA Without Charges truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeSeaFormat9Pdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-14 — Arrival Notice Format-8 SEA Without Charges truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeSeaFormat8Pdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-14 — Arrival Notice Format-7 SEA truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeSeaFormat7Pdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-14 — Arrival Notice Format-6 SEA truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeSeaFormat6Pdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-11 — Delivery Order Format-15 truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateDeliveryOrderFormat15Pdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-11 — Delivery Order Air Jasper truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateDeliveryOrderAirJasperPdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-11 — Cargo Arrival Notice Air Without Charges truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeAirWithoutChargesPdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-11 — Cargo Arrival Notice Air truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoArrivalNoticeAirPdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-11 — Air Shipment Profit & Loss dynamic face (not accepted)

```
npx vitest run src/features/reports/utils/generateAirShipmentProfitAndLossPdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-11 — Barcode AWB dynamic face (not accepted)

```
npx vitest run src/features/reports/utils/generateBarcodeAwbPdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-11 — Booking Confirmation Air truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateBookingConfirmationAirPdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-11 — Cargo Manifest Air LC Jasper truncation fix (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoManifestAirLcJasperPdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-11 — Cargo Manifest Air Jasper dynamic face (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoManifestAirJasperPdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-11 — Cargo Manifest Air House dynamic face (not accepted)

```
npx vitest run src/features/reports/utils/generateCargoManifestAirHousePdf.test.ts --reporter=verbose
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-10 — Format-7 Bill To + charge wipe bounds (not accepted)

```
npx vitest run src/features/reports/templates/official/invoiceFormat7Generate.test.ts src/features/reports/templates/official/invoiceFormat3CompactCharges.test.ts src/features/reports/templates/official/invoiceFormat9Generate.test.ts
Test Files  3 passed (3)
Tests  5 passed (5)
```

### 2026-12-10 — Invoice compact charges + cargo columns (not accepted)

```
npx vitest run src/features/reports/templates/official/invoiceFormat3CompactCharges.test.ts src/features/reports/templates/official/invoiceFormat3Generate.test.ts src/features/reports/templates/official/invoiceFormat9Generate.test.ts
Test Files  3 passed (3)
Tests  9 passed (9)
```

### 2026-12-09 — Format-9 numbered meta / PARTICULARS total / title box (not accepted)

```
npx vitest run src/features/reports/templates/official/invoiceFormat9Generate.test.ts src/features/reports/utils/resolveCatalogContextPdfData.jobFields.test.ts
Test Files  2 passed (2)
Tests  5 passed (5)

npx vitest run src/features/reports/templates/official/invoiceFormat3Generate.test.ts
Test Files  1 passed (1)
Tests  5 passed (5)
```

### 2026-12-09 — Job Reports dashboard + Edit values on transport formats (not accepted)

```
npx vitest run src/features/reports/utils/invoiceDashboardHref.test.ts src/features/reports/utils/saveFormatEditValues.test.ts src/features/reports/hooks/catalogFormatEntityBound.test.ts
Test Files  3 passed (3)
```

### 2026-12-09 — Invoice Formats typography/tables/Edit values (not accepted)

```
npx vitest run src/features/reports/utils/saveFormatEditValues.test.ts
Test Files  1 passed (1)
Tests  4 passed (4)

npx vitest run src/features/reports/templates/official/invoiceFormat3Generate.test.ts src/features/reports/templates/official/invoiceFormat9Generate.test.ts --testTimeout=120000
Test Files  2 passed (2)
```

### 2026-12-09 — Format-9 USA header/charges/Consignee + cross-format (not accepted)

```
npx vitest run src/features/reports/templates/official/invoiceFormat9Generate.test.ts --testTimeout=120000
Test Files  1 passed (1)
Tests  3 passed (3)
```

### 2026-12-09 — PdfReadyModal Shipper/BOE/charges/multi-container (not accepted)

```
npx vitest run src/features/reports/templates/official/invoiceFormat3Generate.test.ts -t "job-bound: values"
Test Files  1 passed (1)
Tests  1 passed (1)

npx vitest run src/features/reports/utils/resolveCatalogContextPdfData.jobFields.test.ts --testTimeout=30000
Test Files  1 passed (1)
Tests  2 passed (2)
```

### 2026-12-09 — Invoice→Formats typography/tables/Edit values (not accepted)

```
npx vitest run src/features/reports/templates/official/invoiceFormat3Generate.test.ts -t "entityBound: embeds" --reporter=dot
Test Files  1 passed (1)
Tests  1 passed (1)
(+ Format-3 job-bound / Format-9 / saveFormatEditValues helpers previously 8/8; one entityBound write hit a locked GENERATED-charges.pdf then passed after delete)
```

### 2026-12-09 — Format truncation + Edit values save-back (not accepted)

```
npx vitest run src/features/reports/utils/saveFormatEditValues.test.ts src/features/reports/templates/official/invoiceFormat3Generate.test.ts src/features/reports/templates/official/invoiceFormat9Generate.test.ts --reporter=dot
Test Files  3 passed (3)
Tests  9 passed (9)
```

### 2026-12-09 — Invoice charges/container + colon values (not accepted)

```
npx vitest run src/features/reports/templates/official/invoiceFormat3Generate.test.ts --reporter=dot
Test Files  1 passed (1)
Tests  5 passed (5)
```

### 2026-12-09 — Invoice title white patch (Format-3) (not accepted)

```
npx vitest run src/features/reports/templates/official/invoiceFormat3Generate.test.ts --reporter=dot
Test Files  1 passed (1)
Tests  4 passed (4)
```

### 2026-12-09 — Job → invoice formats layout (not accepted)

```
npx vitest run src/features/reports/templates/official/invoiceFormat5Generate.test.ts src/features/reports/utils/resolveCatalogContextPdfData.jobFields.test.ts --reporter=dot
Test Files  2 passed (2)
Tests  8 passed (8)
```

### 2026-12-09 — Job → Reports live job fields (not accepted)

```
npx vitest run src/features/reports/utils/resolveCatalogContextPdfData.jobFields.test.ts src/features/reports/utils/resolveCatalogContextPdfData.invoiceMerge.test.ts src/features/reports/hooks/catalogFormatEntityBound.test.ts src/features/reports/templates/official/hblDraftFormat29/hblFormat29JobFields.test.ts --reporter=dot
Test Files  4 passed (4)
Tests  8 passed (8)
```

`npx vitest run src/features/reports/templates/official/invoiceFormat5Generate.test.ts src/features/reports/hooks/catalogFormatEntityBound.test.ts` (2026-12-08 invoice responsive meta wrap)

```
Test Files  2 passed (2)
     Tests  7 passed (7)
```

Status remains `reference_only` — not accepted.

`npx vitest run src/features/reports/templates/official/invoiceFormat3Generate.test.ts` (2026-12-07 finance→invoice formats live-only + Format-3)

```
Test Files  1 passed (1)
     Tests  3 passed (3)
```

Status remains `reference_only` — not accepted.

`npx vitest run src/features/reports/utils/resolveCatalogContextPdfData.invoiceMerge.test.ts src/features/reports/templates/official/invoiceFormat5Generate.test.ts` (2026-12-07 invoice live data + charges stamp)

```
Test Files  2 passed (2)
     Tests  6 passed (6)
```

Status remains `reference_only` — not accepted.

`npx vitest run src/features/reports/templates/referenceAccurate/referenceAccurate.test.ts -t "Tax Invoice letterhead"` (2026-12-07 Tax Invoice Format-1 overlap)

```
Test Files  1 passed (1)
     Tests  1 passed | 10 skipped (11)
```

Status remains `reference_only` — not accepted.

`npx vitest run src/features/reports/templates/referenceAccurate/referenceAccurate.test.ts` (2026-12-07 Arrival Notice Format-5 Sea referenceAccurate)

```
Test Files  1 passed (1)
     Tests  10 passed (10)
```

Status remains `reference_only` — not accepted.

`npx vitest run src/features/reports/templates/referenceAccurate/referenceAccurate.test.ts` (2026-12-07 Air Quotation browse pad/logo/dynamic charges)

```
Test Files  1 passed (1)
     Tests  10 passed (10)
```

Status remains `reference_only` — not accepted.

`npx vitest run …/proformaFormat1And2Generate.test.ts …/proformaAllChargesGenerate.test.ts` (2026-12-04 Proforma Format-1/2 + All Charges)

```
Test Files  2 passed (2)
     Tests  6 passed (6)
```

QA artifacts: `reports/qa/fresa-multi-format/proforma-format1-all-charges/` + `proforma-format2-all-charges/` + `proforma-all-charges/`. Status remains `reference_only` — not accepted.

`npx vitest run …/purchaseInvoiceFormat2Generate.test.ts` (2026-12-04 Purchase Invoice Format-2)

```
Test Files  1 passed (1)
     Tests  2 passed (2)
```

QA artifacts: `reports/qa/fresa-multi-format/purchase-invoice-format2/GENERATED.pdf` + `PIN_TEXT_XY.txt` / `GEN_TEXT_XY.txt`. Status remains `reference_only` — not accepted.

`npx vitest run …/purchaseInvoiceFormat1Generate.test.ts …/brandingChrome.test.ts` (2026-12-04 Purchase Invoice Format-1)

```
Test Files  2 passed (2)
     Tests  65 passed (65)
```

QA artifacts: `reports/qa/fresa-multi-format/purchase-invoice-format1/GENERATED.pdf` + `PIN_TEXT_XY.txt` / `GEN_TEXT_XY.txt`. Status remains `reference_only` — not accepted.

`npx vitest run …/invoiceFormat21Generate.test.ts …/invoiceFormat3Generate.test.ts` (2026-12-04 Format-21 Warehouse Invoice)

```
Test Files  2 passed (2)
     Tests  4 passed (4)
```

QA artifacts: `reports/qa/fresa-multi-format/invoice-format21-warehouse/GENERATED.pdf` + `PIN_TEXT_XY.txt` / `GEN_TEXT_XY.txt`. Status remains `reference_only` — not accepted.

`npx vitest run …/proformaAllChargesGenerate.test.ts` (2026-12-04 Proforma Invoice All Charges header)

```
Test Files  1 passed (1)
     Tests  2 passed (2)
```

QA artifacts: `reports/qa/fresa-multi-format/proforma-all-charges/GENERATED.pdf` + `PIN_TEXT_XY.txt` / `GEN_TEXT_XY.txt`. Status remains `reference_only` — not accepted.

`npx vitest run …/invoiceFormat20Generate.test.ts …/invoiceFormat1Overlap.test.ts` (2026-12-04 Format-20 Tax Invoice India)

```
Test Files  2 passed (2)
     Tests  5 passed (5)
```

QA artifacts: `reports/qa/fresa-multi-format/invoice-format20-tax-india/GENERATED.pdf` + `PIN_TEXT_XY.txt` / `GEN_TEXT_XY.txt`. Status remains `reference_only` — not accepted.

`npx vitest run …/invoiceFormat19Generate.test.ts …/invoiceFormat18Generate.test.ts` (2026-12-04 Format-19 Debit Note Vietnam)

```
Test Files  2 passed (2)
     Tests  4 passed (4)
```

QA artifacts: `reports/qa/fresa-multi-format/invoice-format19-debit-vietnam/GENERATED.pdf` + `PIN_TEXT_XY.txt` / `GEN_TEXT_XY.txt`. Status remains `reference_only` — not accepted.

`npx vitest run …/hblDraftFormat56Generate.test.ts …/brandingChrome.test.ts` (2026-12-01 Format-56 pin fidelity)

```
Test Files  2 passed (2)
     Tests  28 passed (28)
```

QA artifacts: `reports/qa/fresa-multi-format/hbl-format56-838/GENERATED.pdf` + pin dump scripts. Status remains `reference_only` — not accepted.

`npx vitest run …/hblDraftFormat55Generate.test.ts …/brandingChrome.test.ts` (2026-12-01 Format-55 pin fidelity)

```
Test Files  2 passed (2)
     Tests  27 passed (27)
```

QA artifacts: `reports/qa/fresa-multi-format/hbl-format55-824/GENERATED.pdf` + pin dump scripts. Status remains `reference_only` — not accepted.

`npx vitest run …/hblDraftFormat54Generate.test.ts …/brandingChrome.test.ts` (2026-12-01 Format-54 pin fidelity)

```
Test Files  2 passed (2)
     Tests  26 passed (26)
```

QA artifacts: `reports/qa/fresa-multi-format/hbl-format54-821/GENERATED.pdf` + pin dump scripts. Status remains `reference_only` — not accepted.

`npx vitest run …/hblDraftFormat44Generate.test.ts …/brandingChrome.test.ts` (2026-12-01 Format-44 pin fidelity)

```
Test Files  2 passed (2)
     Tests  16 passed (16)
```

QA artifacts: `reports/qa/fresa-multi-format/hbl-format44-771/GENERATED.pdf` + `_hbl44-pin-dump.txt` / `_hbl44-face-dump.txt`. Status remains `reference_only` — not accepted.

`npx vitest run …/hblDraftFormat43Generate.test.ts …/brandingChrome.test.ts` (2026-12-01 Format-43 pin fidelity)

```
Test Files  2 passed (2)
     Tests  15 passed (15)
```

QA artifacts: `reports/qa/fresa-multi-format/hbl-format43-754/` (PIN_DUMP, FACE_DUMP, GENERATED.pdf, pin copy under `_refs/fg_hbl_format43_rpm_ref_754.pdf`). Status remains `reference_only` — not accepted.

`npx vitest run …/hblDraftFormat36Generate.test.ts …/brandingChrome.test.ts …/hblDraftFormat27Generate.test.ts …/hblDraftFormat26Generate.test.ts …/hblDraftFormat25Generate.test.ts …/fgHblFormat20Generate.test.ts` (2026-11-30 Format-36 pin fidelity)

```
Test Files  6 passed (6)
     Tests  19 passed (19)
```

`npx vitest run …/hblDraftFormat27Generate.test.ts …/brandingChrome.test.ts` (2026-11-30 Format-27 pin fidelity)

```
Test Files  2 passed (2)
     Tests  10 passed (10)
```

`npx vitest run …/format2Letterhead.test.ts …/format4Letterhead.test.ts …/logoSlotFit.test.ts` (2026-11-30 Format-2 logo + outer frame)

```
Test Files  3 passed (3)
     Tests  9 passed (9)
```

pdftoppm edge scan on generated Format-2: top border `missingAlongTop: 0` (was ~30 near logo before restroke).

`npx vitest run …/hblDraftFormat6Generate.test.ts …/hblDraftFormat6/hblDraftFormat6VisualQa.test.ts` (2026-11-30 Format-6 visual correction — underline + units)

```
Test Files  2 passed (2)
     Tests  5 passed (5)
```

`node tools/reports/hbl-draft-format-6-correction-visual-qa.mjs` → page1 **2.38%** / page2 **0.00%** vs pin. Bottom underline dens gen 0.487 ≈ ref 0.46.

`npx vitest run …/hblDraftFormat6Generate.test.ts …/hblDraftFormat6VisualQa.test.ts` (2026-11-30 Format-6 two-page + terms)

```
Test Files  2 passed (2)
     Tests  4 passed (4)
```

`node tools/reports/hbl-draft-format-6-visual-qa.mjs` → `reports/qa/hbl-draft-format-6/` REFERENCE/GENERATED/OVERLAY/DIFF PNGs (page1 ~2.1% mismatch; page2 ~25.7% expected — blank pin vs BL Terms).

`npx vitest run …/hawbSparseOriginal.test.ts …/phase2HawbOfficial.test.ts …/phase2_4Acceptance.test.ts` (2026-11-26 Draft+Draft-1 polish)

```
Test Files  3 passed (3)
     Tests  30 passed (30)
```

`npx vitest run src/features/reports/templates/hawb/official/hawbSparseOriginal.test.ts src/features/reports/templates/hawb/official/phase2_4Acceptance.test.ts` (2026-11-26 Original-1 sparse)

```
Test Files  2 passed (2)
     Tests  13 passed (13)
```

Side-by-side pdfjs text coords: gen vs Fresa pin (`hawb-original-pre-printed-report-format-1.pdf`) — same MediaBox 737×923; field baselines align (e.g. MAWB 103/895.3, HAWB 458/895.8, cargo 483.7, executed 156.7). Allowed diffs only: org name / neutral parties vs Fresa DEMO.

`npx vitest run src/features/reports/templates/hawb/official/phase2HawbOfficial.test.ts` (2026-11-25 HAWB fidelity)

```
Test Files  1 passed (1)
     Tests  15 passed (15)
```

Compared against pinned Fresa HAWB PDFs (`reports/references/files/hawb-*.pdf`) + PNG extracts in `tools/tmp-hawb-fresa`. MediaBox/page intent evidence PDFs match; pixel acceptance + sign-off still open.

`node --test tools/reports/build-manifest.test.mjs`

```
✔ section headings follow the table column and the later list (7.4989ms)
ℹ tests 1
ℹ pass 1
ℹ fail 0
```

`npx vitest run src/features/reports/utils/reportConformanceStatus.test.ts --reporter=dot`

```
Test Files  1 passed (1)
     Tests  1 passed (1)
```

`node tools/reports/build-manifest.mjs` (final run, 2026-11-17)

```
{
  "pageLinks": 451,
  "pinned": 451,
  "downloadFailed": 0,
  "pdf": 402,
  "xlsx": 49,
  "scanned": 3,
  "uniqueLayouts": 376,
  "multiMemberLayouts": 18,
  "medianShapes": 86,
  "catalogueCodes": 852,
  "referenceWithoutCode": 135,
  "codeWithoutReference": 545,
  "missingText": 0,
  "missingPng": 0
}
```

pdfjs printed `Warning: TT: undefined function: 32` once. Text extraction still completed. `reports/references/failures.log` is empty.

The catalogue badge was not clicked in a browser. No dev server was running, and the catalogue requires a signed-in session. The status values are covered by the unit test; the list components render that status next to the existing format badge and do not remove Generate.

### Phase 0.5

`node tools/reports/build-code-map.mjs`

```
catalogueCodes 852
mappedToReference 419
override 1
rpm_ref 104
normalized_name 314
codesWithoutReference 545 (name_mismatch 124, no_reference 418, unknown 3)
referencesWithoutCode 136 (should_register 28, ignore 108)
```

`node tools/reports/build-status.mjs`

```
codes 852
accepted 0
inProgress 6
reference_only 846
```

`node tools/reports/fingerprint-counts.mjs`

```
pdfs 402
strictLayouts 376
detailRowNormalizedLayouts 374
failed 0
```

`npx vitest run src/features/reports/utils/reportConformanceStatus.test.ts` — 1 passed.
`node --test tools/reports/build-manifest.test.mjs` — 1 passed.

pdfjs printed `Warning: TT: undefined function: 32` once during the fingerprint recount. Both hashes were still produced for all 402 PDFs.

## Cleanup before Phase 1

`node tools/reports/review-map.mjs`

```
ignoreRows 108
duplicate_of_mapped 107
no_mapped_file 1
variant_layout 0
familySectionDisagreements 1
nameMatchSample 30
noReferenceCodes 418
noReferenceGroups 32
```

The 107 duplicates are the same path and the same SHA-256 as the file already mapped to that code, so the fingerprint was skipped. `reports/references/ignore-variants.csv` has a header and no rows. The remaining ignore row is the Fresa Gold brochure, which has no mapped code. Nothing was registered.

`reports/references/map-review.csv` has one family/section disagreement: `OUTSTANDING_LETTER_REPORT_FORMAT_5_OUTSTANDING_LETTER_WITH_INVOICES` is family `finance`, module `accounts`, and the Fresa section is `Invoice Formats`. The same file has a seeded sample of 30 normalized-name matches.

`reports/references/no-reference-groups.csv` groups the 418 codes. The largest groups are commercial/invoice/INVOICE 54, air HAWB draft 25, ops pending shipments 25, arrival notice 25, daily status 20, job status 20, cargo manifest 20, and advance shipping note 20.

## Phase 1 pilots

Pilots only: Tax Invoice India 1, HBL Jasper, Arrival Notice Jasper. No other layout, Excel file, or scanned file was extracted. Nothing is accepted.

`node tools/reports/extract.mjs --pilots`

```
INVOICE spans 205, dynamic 65, lines 269, rects 38, images 1, characters 2355, pdftotext words missing 0, warnings []
HBL spans 87, dynamic 29, lines 93, rects 28, images 2, characters 2457, pdftotext words missing 1 (24.000CBM), warnings []
ARRIVAL spans 126, dynamic 45, lines 424, rects 67, images 2, characters 1860, pdftotext words missing 1 (:07-FEB-19), warnings []
```

`node tools/reports/validate-spec.mjs` on each draft: valid, 0 errors.

The pdfjs line `Warning: TT: undefined function: 32` is `console.log`, not `console.warn`. A scan of the 401 pinned PDFs printed it for one file only: `fg_hbl_format33_rpm_ref_684.pdf`. That file still produced 39 text items, 860 characters, and 0 words missing against `pdftotext`. The three pilots did not print it. Empty text items are positioning gaps. Zero-width text items are 0. Font names were read (invoice: ArialMT, Arial-BoldMT, Consolas; HBL and arrival: Helvetica, Helvetica-Bold, subset Arial Unicode). Those fonts were not copied. Show-text fill colors on the invoice are black and white, but the show-text operator count does not equal the span count, so each span kept the default black. That loses white text on colored bars.

Dynamic spans and guessed bindings are in `reports/specs/<CODE>.dynamic.csv`. Bindings that were filled: invoice `invoice.tax` 2, `company.name` 2, `cargo.marks` 1 (60 of 65 blank); HBL `company.name` 1, `cargo.containerNo` 1 (27 of 29 blank); arrival 45 of 45 blank. HBL used the format-6 variant. Invoice and arrival are singleton layouts, so their dynamic marks are demo-value guesses.

Rendered PDFs: `reports/output/<CODE>.pdf`. Six layers from `node tools/reports/diff-pilot.mjs`:

Tax Invoice India 1: page pass (594 x 841.9). Geometry fail, 269/269 lines, 1 of 38 rects unmatched (a white rect at y -280.1, 792 x 1122, outside the page, not drawn). Static text fail, 0 of 140 missed on position, 140 font or size mismatches (Helvetica instead of Arial/Consolas). Dynamic text fail, 0 of 65 missed on position, 65 font or size mismatches, wrap/clip not implemented. Raster fail, 36,848 pixels, 1.70% at 150 dpi after logo and company masks (limit 0.5%). Pagination not exercised: both files are 1 page.

HBL Jasper: page pass (595 x 842). Geometry pass, 93 lines and 28 rects. Static text fail, 0 of 58 missed on position, 16 font or size mismatches. Dynamic text fail, 0 of 29 missed on position, 25 font or size mismatches, wrap/clip not implemented. Raster fail, 11,451 pixels, 0.53%. Pagination not exercised.

Arrival Notice Jasper: page pass (595 x 842). Geometry pass, 424 lines and 67 rects. Static text fail, 0 of 81 missed on position, 30 font or size mismatches. Dynamic text fail, 0 of 45 missed on position, 36 font or size mismatches, wrap/clip not implemented. Raster fail, 28,670 pixels, 1.32%. Pagination not exercised.

Poppler printed `No display font for 'Symbol'` and `No display font for 'ArialUnicode'` while rasterizing. The dev review page is `/reports/spec-review` and is registered only when `import.meta.env.DEV`. The dev server returned the pilot list, the HBL spec, the HBL reference PNG, and a compiled page module. The route still sits behind the reports permission, so the signed-in click path was not exercised.

## Pilot round 2

Same three pilots plus `TRIAL_BALANCE_REPORT_FORMAT_1_TRIAL_BALANCE_SUMMARY` (`reports/references/files/trial-balance-report-format-1-trial-balance-summary.pdf`). No other layout was extracted. Nothing is accepted. Scaling was not started.

Comparator and threshold changes. No numeric limit was raised. Geometry stays 0.1 pt, text position stays 0.5 pt, size stays 0.5 pt, raster stays 0.5% (ratio 0.005), pixelmatch stays 0.1, raster stays `pdftoppm -png -r 150` for both files, masks stay logo and company only.

- Font identity is the mapped family and weight (`reports/font-map.json`), not the raw PDF font name.
- A text-width check was added at 0.5 pt (reference span width against the re-extracted rendered width).
- A line also has to match width within 0.1 pt, stroke color, and dash. A rectangle also has to match stroke color and dash. Fill matching is unchanged.
- Elements fully outside the page box are dropped before either side is compared. The invoice dropped 6, which removes the off-page white rectangle from round 1.

`reports/spec.schema.json` now allows `stroke: null` for a fill-only rectangle. That is a schema correction, not a tolerance change.

Bundled fonts, not copied from the reference PDFs: Arimo regular and bold (Arial and Helvetica), Noto Sans regular and bold (Unicode fallback), Liberation Mono regular and bold (Consolas). Map: `reports/font-map.json`. `@pdf-lib/fontkit` is required to embed them. Each golden span is drawn with horizontal scaling so its advance matches the reference span width.

`node tools/reports/extract.mjs --pilots`

```
INVOICE pages 1, spans 236, dynamic 65, lines 269, rects 34, images 1, characters 2311, droppedOutside 6, colors #000000 #ffffff, curves 32, nonAxisPaths 1, pdftotext words missing 29
HBL pages 1, spans 88, dynamic 29, lines 93, rects 27, images 2, characters 2456, xobjects 2, lineStyle 108, undecodedText 6, textRenderMode 4, pdftotext words missing 1 (24.000CBM)
ARRIVAL pages 1, spans 126, dynamic 45, lines 424, rects 66, images 2, characters 1860, curves 189, nonAxisPaths 18, xobjects 2, lineStyle 451, undecodedText 2, textRenderMode 11, pdftotext words missing 1 (:07-FEB-19)
TRIAL BALANCE pages 3, spans 624, dynamic 302, lines 51, rects 0, images 0, characters 4916, page 3 spans 0, markedContent 784/162/2, pdftotext words missing 4
```

Shading ops recorded: 0 on all four. Dash is stored when `setDash` appears; geometry passed with dash equality, so these four did not show a dash mismatch. CMYK and opacity: 0. Curves, non-axis paths, form XObject markers, line cap/join, marked content, undecoded show-text, and nonzero text render mode are counted and not reconstructed. Image bytes are not copied. The missing `pdftotext` words are split tokens (`<h3>T` + `AX INVOICE</h3>`, `LTD` split from `PVT L`), not dropped glyphs.

`node tools/reports/validate-spec.mjs` on each spec: valid, 0 errors.

`node tools/reports/render-spec.mjs <CODE>` and the same command with `--overflow`. Overflow modes actually applied: invoice clip 59, shrink 4, wrap 2; HBL clip 19, wrap 10, shrink 0; arrival clip 34, wrap 7, shrink 4; trial balance clip 269, shrink 33, wrap 0. Shrink and wrap run only when the span's binding has a number, currency, date, or text format. Unbound dynamic spans use clip. Golden renders keep the reference demo strings. Invoice white text: 5 spans, all 5 re-extracted as `#ffffff`.

Spans whose reference advance is more than 0.5 pt away from the bundled font's natural width, and which the renderer therefore scales: invoice 17 of 236, HBL 40 of 88, arrival 53 of 126, trial balance 242 of 624. After that scaling, the 0.5 pt width check failed on 0 spans.

`node tools/reports/diff-pilot.mjs` for each code. Poppler again printed `No display font for 'Symbol'` and `No display font for 'ArialUnicode'` on the reference files.

Tax Invoice India 1: page pass (594 x 841.9, 1 page). Geometry pass, 0 unmatched lines, 0 unmatched rects. Static text pass, 171 spans, 0 failures. Dynamic text pass, 65 spans, 0 failures. Raster fail, 30,390 pixels, 1.40% (limit 0.5%). Heatmap `reports/output/raster/INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA-page-1-diff.png`. Pagination not a multi-page pass. Single-page invariants: header present, summary after last row (last row y 427.9, summary top 230.6), no-overflow fail. Spans past the right edge: `p1s21` `.fresatechnologies.com` (535.5 + 81.4), `p1s121` `eight` (581.1 + 18.9), `p1s236` `echnologies` (563.2 + 36.2). Page width is 594. They intersect the page, so they were kept.

HBL Jasper: page pass (595 x 842, 1 page). Geometry pass, 0 unmatched lines, 0 unmatched rects. Static text pass, 59 spans, 0 failures. Dynamic text pass, 29 spans, 0 failures. Raster fail, 38,693 pixels, 1.78%. Heatmap `reports/output/raster/HBL_DRAFT_REPORT_FORMAT_JASPER-page-1-diff.png`. Pagination not a multi-page pass. Single-page invariants: no overflow, header present, summary-after-last-row fail (last row y 170.7, summary top 194.7). The detail band is y 170.7–594.7 and the summary band is y 101–235.8, so they overlap. The highest span inside the summary percentage band sits above the lowest detail span.

Arrival Notice Jasper: page pass (595 x 842, 1 page). Geometry pass, 0 unmatched lines, 0 unmatched rects. Static text pass, 81 spans, 0 failures. Dynamic text pass, 45 spans, 0 failures. Raster fail, 45,442 pixels, 2.09%. Heatmap `reports/output/raster/ARRIVAL_NOTICE_REPORT_FORMAT_1_CARGO_ARRIVAL_NOTICE_JASPER-page-1-diff.png`. Pagination not a multi-page pass. Single-page invariants: no overflow, header present, summary after last row (last row y 387.5, summary top 200.4).

Trial balance: page pass (595 x 842, 3 pages). Geometry pass, 0 unmatched lines, 0 unmatched rects. Static text pass, 322 spans, 0 failures. Dynamic text pass, 302 spans, 0 failures. Raster fail, 100,147 pixels, 1.53% across three pages. Heatmaps `reports/output/raster/TRIAL_BALANCE_REPORT_FORMAT_1_TRIAL_BALANCE_SUMMARY-page-1-diff.png`, `page-2-diff.png`, `page-3-diff.png`. Pagination exercised and failed: header repeats false, footer repeats false, summary after last row false, row break true. Page 3 has no spans, lines, rectangles, or images (marked content only). The printed footer says page 1 of 2 and page 2 of 2. The blank third page has no header and no footer, and the summary check looks at that last page, so GRAND TOTAL on page 2 does not satisfy it. Row break is true only inside the percentile detail bands. Page 2's detail band is y 487.4–671.9, so rows below y 487 are outside that check.

Raster causes, from the heatmaps and the capture gaps. Every pilot's text edges differ because Arimo, Noto Sans, and Liberation Mono are substitutes, and horizontal scaling stretches a span to its reference advance. That matches the width check and still changes the glyph shapes wherever the reference width came from TJ adjustments or character spacing rather than the font's own advances. HBL and arrival barcodes stay red: they are images or nonzero text-render-mode drawing, and image bytes are not copied. Arrival also leaves 189 curves and 18 non-axis paths undrawn. Invoice leaves 32 curves undrawn, and three spans run past the right edge. Trial balance page 2 shows the stretched column text. Trial balance page 3 is blank on both sides. Poppler also has no display font for Symbol and Arial Unicode while rasterizing the references.

Bindings. Dictionary `reports/binding-dictionary.csv` (63 rows) targets only the paths in `src/features/reports/contracts/reportBindings.ts` (invoice, bill of lading, arrival notice). A dynamic span takes the nearest static label on the same line to its left, otherwise the nearest label above. A label of at least 4 characters that is a unique prefix of one dictionary key is accepted, so a truncated `Bill T` can match `bill to`. Exact keys added for labels the prefix rule cannot see: `hbl ha`, `gst18 sgst9`, `gst18 cgst9`. There is no trial-balance contract.

`node tools/reports/build-bindings.mjs` → dictionary 63, unresolved 360. `npx vitest run src/features/reports/contracts/reportBindings.test.ts` → 1 passed.

Resolved dynamic spans: invoice 18 of 65, HBL 13 of 29, arrival 17 of 45, trial balance 33 of 302. The trial-balance matches are labels that already exist on the three contracts, such as `total`. The other 269 trial-balance spans stay unresolved.

Unresolved spans, all of them, are in `reports/output/unresolved-bindings.csv`:

| Pilot | No static label | Label not in the dictionary |
|---|---|---|
| Tax Invoice India 1 | 2 | 45 |
| HBL Jasper | 0 | 16 |
| Arrival Notice Jasper | 0 | 28 |
| Trial balance | 155 | 114 |

Invoice examples of unresolved labels: no label on the first date, `User :`, `AX INVOICE</h3>`, `WEB : www`, `Shipment No.`, `Due Date`, `Reference No.`, `IGM No.`, `SEAL FEE`. Those strings are not paths on the three contracts, so they were left unresolved.

## Pilot round 3

Same four pilots. Nothing accepted. No other layout was rendered. Thresholds are unchanged: geometry 0.1 pt, text position 0.5 pt, text width 0.5 pt, raster ratio 0.005, pixelmatch 0.1, `pdftoppm -png -r 150`.

Checker changes, all stricter or additive:

- A span fails the width check when its rendered horizontal scale differs from the reference Tz, even if the advances match. Fit-to-width scaling is a failure. This round had 0 such failures.
- Natural width delta is reported per span and does not change the 0.5 pt tolerance. A font mapping is listed when its mean absolute natural delta exceeds 0.5% of the reference glyph advance.
- Arial Unicode is compared as Arimo. Noto is accepted on that span only for a glyph outside Latin.
- Geometry fails when a captured path is not redrawn within 0.1 pt, and when a curve, non-axis path, unresolved XObject, shading, opacity, undecoded show-text, nonzero text render mode, or unknown operator remains. Marked content is recorded and is not a geometry element. Line cap and line join are compared.
- Raster pixels are classified. The 0.5% limit is unchanged.
- Pagination ignores trailing blank pages. Golden output still keeps them, so the page-count check still sees them. `--live` omits trailing blank pages. Row break and summary-after-last-row run only on layouts classified as tables. Detail bands come from repeating column edges.
- CI compares `reports/ci-baseline.json` and fails when a passing layer starts failing, a mismatch count rises, or the raster ratio rises. The workflow is `.github/workflows/report-pilots.yml`.

`node tools/reports/extract.mjs --pilots` then render, then `node tools/reports/diff-pilot.mjs` for each code. `node --test tools/reports/round3.test.mjs` — 2 passed. `node tools/reports/census.mjs` — 401 PDFs, 0 failures.

Tax Invoice India 1, form: page pass. Geometry pass (1 path redrawn, uncaptured 0). Static text fail, 14 width failures, all over 0.5 pt and none from horizontal scale. Dynamic text pass, 65 spans. Raster fail, 37,068 px, 1.71%. Causes: text glyph 80.93%, text position 3.25%, vector 15.82%, image/barcode 0, color 0. Pagination not a multi-page pass. Header present. Three spans still cross the right edge (`p1s21`, `p1s121`, `p1s236`). Font over 0.5% natural deviation: Consolas to Liberation Mono, 11 spans, mean 7.82%.

HBL Jasper, form: page pass. Geometry fail, 0 unmatched lines, rects, and paths, 10 uncaptured (6 undecoded show-text, 4 nonzero text render mode). Static text pass, 59 spans. Dynamic text pass, 29 spans. Raster fail, 22,561 px, 1.04%. Causes: text glyph 68.44%, text position 0.37%, vector 2.57%, image/barcode 28.62%, color 0. No font mapping over 0.5%.

Arrival Notice Jasper, form: page pass. Geometry fail, 30 paths redrawn, 13 uncaptured (2 undecoded show-text, 11 nonzero text render mode). Static text fail, 2 width failures. Dynamic text pass, 45 spans. Raster fail, 38,996 px, 1.79%. Causes: text glyph 54.97%, text position 0.35%, vector 2.45%, image/barcode 42.02%, color 0, other 0.22%. Fonts over 0.5%: Arial Unicode to Arimo 0.81% (66 spans), Helvetica to Arimo 0.58% (26 spans).

Trial balance, table: page pass, 3 pages including the blank page. Geometry pass. Static text fail, 68 failures. Dynamic text fail, 134 failures. Of the 202 text failures, 182 are position or string and 20 are width. Raster fail, 37,427 px, 0.57%. Causes: text glyph 92.72%, text position 1.16%, vector 6.11%. Pagination exercised and failed. The trailing blank page is ignored (1). Footer repeats on the two content pages. Header does not repeat. Row break passes inside the column-aligned detail band. Summary-after-last-row fails: last detail y 150, summary top y 699.9. The row template has 29 rows and 196 filled cells; 14 of those cells sit on a column whose header mapped to `ledger.debit`, `ledger.openingBalance`, or `ledger.closingBalance`. Fonts over 0.5%: Arial Unicode to Arimo 4.71%, Arial Bold to Arimo Bold 22.15%, Arial to Arimo 12.74%.

Images, bytes not copied:

| Pilot | Box | Proposed class | Demo value used |
|---|---|---|---|
| Invoice | 27.4, 784.6, 82 × 39.6 | logo | |
| HBL | 360, 627, 155.4 × 75 | logo | |
| HBL | 380, 795, 194 × 17 | barcode | PLMAAJEA00081 |
| Arrival | 21, 742.7, 552 × 77.3 | logo | |
| Arrival | 350, 211, 220 × 35 | barcode | Yours faithfully , |

The arrival barcode's nearest text is the closing line, so the generated bars are not the reference payload. No QR image appears in these four pilots. Proposed allowed differences, for a decision: logo (already masked), barcode generated from the bound value, QR generated from the bound value, decorative Fresa branding. Class `other` is proposed as not allowed. The wide arrival header matched the logo rule because it sits in the top band.

`reports/label-inventory.csv` has 1,343 labels from 401 PDFs. `reports/binding-proposals.csv` proposes paths for the top 300. 225 of those are new fields the contracts do not have (`ledger.debit`, `ledger.credit`, `document.user`, `company.website`, `invoice.dueDate`, `shipment.number`, and slug fields where the nearest text was a value such as `inr` or `1`). Resolved 270, unresolved 171 (167 outside the top 300, 4 with no label). Files: `reports/output/pilot-bindings-resolved.csv`, `reports/output/pilot-bindings-unresolved.csv`.

Capability census, 401 PDFs, 509 pages, extraction only. Files using each feature: curves 110 (5,776 ops), images 359 (449), nonzero text render mode 227 (6,710), word spacing 78 (2,041), character spacing 20 (957), TJ 60 (4,928), dash 29 (82). Shading, CMYK, opacity, and non-100 Tz: 0. The common unsupported features are nonzero text render mode and the curves that are still uncaptured outside these four pilots.

## Pilot round 4

Same four pilots. Nothing accepted. No other layout was rendered. The 0.5% raster limit, 0.1 pt geometry, and 0.5 pt text position and width limits are unchanged.

Checker changes:

- Natural width uses the full glyph string, including the padding spaces the display text trims. The old Arial means (12.74% and 22.15%) compared the trimmed string with an advance that still included those spaces.
- Text widths are stored to 0.01 pt. The 0.5 pt width limit is unchanged. A whitespace-only TJ segment is not required to reappear as its own extracted span.
- An empty show-text array is not undecoded content. Text render modes 0–3 are captured. Modes above 3 would still fail geometry.
- Overflow uses the baseline origin. The reference is allowed to let the advance cross the page edge.
- On a table, the running header is the column-title row (Opening Balance, Debit, Credit, Closing Balance) and the title above it. Page-1 account names are not required on later pages. A parenthesized amount or a currency code is not a header label.
- A form header is the top 18% of the page. A summary band is only the region below the last detail row. An empty summary passes. The trial-balance reference now passes header repeat, row break, summary-after-last-row, and footer repeat.
- Branding spans are omitted from the golden draw and from the text checks. The arrival page-width header image is class `letterhead`.
- Raster now also reports non-text pixels and a blurred text-region measurement. The original full-page 0.5% result is still recorded and still fails.

Font samples after the measurement fix: Arial `01` at 9 pt, Tc 0.036, TJ 0.1, reference 10.01, Arimo 10.00. Arial Bold `Debit` reference 22.50, Arimo 22.50. Arial Bold `TRIAL BALANCE` reference 80.78, Arimo 81.10. Consolas `Bank` reference 21.76, Liberation Mono 23.70 (8.95% on all 11 Consolas spans). Consolas in the file advances at 549.8 units; Liberation Mono is the Courier-metric 600-unit font. No horizontal scaling was applied. Fonts still over 0.5% natural deviation: Arial to Arimo 0.57% (313 spans), Arial Unicode to Arimo 0.52% (261 spans). Arial Bold is under 0.5%.

Trial balance text failures fell from 68 static and 134 dynamic to 1 static and 11 dynamic. Every remaining failure is width, between 0.5 and 0.8 pt, on long account names. The golden cells use the reference strings, including unbound columns. The 182 position-or-string failures were whitespace segments the re-extraction dropped.

Geometry is pass on all four. The 6 and 2 undecoded operators were empty show-text arrays. HBL has four fill-and-stroke settings and arrival has eleven; those modes are now drawn and are not geometry failures.

Barcodes, decoded with ZXing from a temporary page render and not stored: HBL Code 128 `PLMAAJEA00081`, module 0.96 pt, quiet zone 9.83 pt. Arrival Code 128 `PLJEAMAA00001 / 16-JAN-19`, module 0.48 pt, quiet zone 6.72 pt. The arrival payload is no longer the closing line.

Pagination on the reference: trial balance passes, including the ignored trailing blank page. The three single-page pilots keep pagination pass false because they are not the multi-page fixture. Their own invariants pass (no overflow, header present).

Label inventory is 1,242 after dropping currency codes and bare numbers. Resolved 200, unresolved 211 against the top 300. Contract proposals, not wired, are in `src/features/reports/contracts/proposals/`. Arrival notice and quotation had no label whose main family was that document. Fields with no current source include `party.notify`, `shipment.freightTerms`, `shipment.igmNo`, `shipment.referenceNo`, `ledger.openingBalance`, and `ledger.closingBalance`.

`reports/ci-baseline.json` is the round 4 layer result.

## Pilot round 5

Same four pilots. Nothing accepted. No threshold was loosened. `reports/allowed-differences.md` was not in the repo, so no extra boxes were added from it.

Checker changes:

- Natural width is the unkerned advance (`kern: false`). The 0.5% group listing and the 0.5 pt width failure limit are unchanged. Drawing already used glyph advance widths rather than GPOS x-advances; the flag makes that explicit.
- The full-page raster also masks branding span boxes and the letterhead image, and will mask boxes from `reports/allowed-differences.md` when that file exists. The 0.5% limit is unchanged. Mask rectangles are outlined on the heatmaps. The blurred text measurement is taken before those extra masks.
- MuPDF is a second raster measurement. The pass/fail layer is still Poppler at 150 dpi.

Renderer change, not a checker change: Consolas spans add Tc of `(1126 − 1229) / 2048 × size` so Liberation Mono advances at 549.8 units per em. Horizontal scale stays 100.

System-font diagnostic, Poppler, logo and company masks only. Windows Arial, Arial Bold, and Consolas were read for the render and were not copied. HBL and arrival have no Arial or Consolas spans, so those two numbers did not move.

| Pilot | Full page | Blurred text |
|---|---|---|
| Invoice | 28,705 px, 1.32% | 9.65% |
| HBL | 23,046 px, 1.06% | 7.94% |
| Arrival | 34,346 px, 1.58% | 11.97% |
| Trial balance | 27,280 px, 0.42% | 2.34% |

The invoice text-only heatmap is glyph-edge antialiasing, solid red on omitted Fresa lines, and solid red on the three long lines whose advance is 0.5–0.8 pt off the embedded Arial. Text-position pixels are 3.9% of that diff. Table rules are a separate 20% vector difference. Trial balance with real Arial falls under 0.5% full-page; the remaining blur is the same edge effect.

Kerning off did not remove the width misses. Unkerned Arial-to-Arimo is 0.57% (313 spans); the kerned figure is 0.50%. Arial Unicode-to-Arimo is 0.52% unkerned and 0.64% kerned. The reference font's advance is the part that disagrees.

Consolas Tc at 7.9 pt is −0.3973. All 11 invoice spans are within 0.3 pt: Beneficiary Name 152.3/152, Bank 21.8/21.7, `: HDFC` 26.1/26.1, A/c No 30.5/30.4, `: XXXXXXXXXXX` 56.6/56.5, IBAN Code 43.5/43.4, `: ABA:XXXXXX` 52.2/52.1, Swift Code 47.9/47.8, `: XXXXXX` 39.2/39.1, Address 39.2/39.1, `: CHENNAI.` 43.5/43.4.

MuPDF versus Poppler, same masks: invoice 1.35% versus 1.49%, HBL 0.86% versus 0.87%, arrival 1.56% versus 1.35%, trial balance 0.55% versus 0.57%. None pass. Poppler's Symbol and Arial Unicode warnings are not the raster gap. Arial Unicode is embedded on HBL (41 spans), arrival (66), and the trial balance (261). Symbol is not a text font in these four files. Non-embedded text fonts: HBL Helvetica 40 and Helvetica Bold 7; arrival Helvetica 26 and Helvetica Bold 34; trial balance Arial 313 and Arial Bold 50. Invoice Arial, Arial Bold, and Consolas are embedded.

Official layers after kerning off, Consolas Tc, and the new masks: invoice static 3 width, raster 1.49%; HBL text pass, raster 0.87%; arrival static 2 width, raster 1.35%; trial balance static 1 and dynamic 11, all width, raster 0.57%, pagination pass. Geometry uncaptured is 0 on all four.

Rehearsal, seed 5, 20 PDFs, not the pilots. Multi-page 3, nonzero text render mode 11, families sea docs, commercial, ops list, finance, other, air docs, quotation, wms. No fixes. Failure classes: raster 15 documents, pagination 3 (the multi-page forms), static width 3 documents / 7 spans, dynamic width 3/3, geometry mismatch 1, static position or string 1 document / 2 spans. Four documents had none of those classes. `reports/output/rehearsal/summary.json`.

`reports/ci-baseline.json` is the round 5 layer result. The raster ratios and the invoice static count went down. The 0.5% limit did not.

Verification: `node --test tools/reports/round5.test.mjs tools/reports/round3.test.mjs` (4 passed), `node tools/reports/round5-measure.mjs`, `node tools/reports/rehearse.mjs`.

## Pilot round 6

Same four pilots, plus the rehearsal set. Nothing accepted. No threshold was loosened. `reports/allowed-differences.md` was not created: the draft was not in the request and it is not in the repo.

Checker changes:

- Multi-page forms use a continuation-page model. An empty header band is allowed. A non-empty header must contain the strings shared by every non-empty header. A page-number footer is required on every page only when the form prints page numbers. Tables keep the header, footer, row-break, and summary rules. The 0.1 pt, 0.5 pt, and 0.5% limits are unchanged. A single page still does not pass pagination.
- The blurred text measurement is also reported split by spans on embedded fonts and spans on non-embedded fonts. There is no new threshold.
- Font size is stored to 0.0001 pt. The 0.5 pt size limit is unchanged. Rounding the size to 0.1 pt was stretching a long line by about 0.6 pt after the advance table already matched.

Renderer changes, not checker changes: a span whose reference font is not embedded is written with that BaseFont, no font file, and the reference Widths. A standard-14 name uses the standard widths for a character the reference never showed. Arimo is not embedded for those spans. A span whose reference font is embedded is drawn with Arimo outlines, and the glyph positions come from the reference advance table. Tz is not used. The Consolas Tc adjustment is not applied when that table is present.

Font census, 401 PDFs, 0 files failed: 40,474 spans on embedded fonts, 30,660 spans on non-embedded fonts. The non-embedded share is 43.1%. `reports/font-census.csv` has one row per font and file (987 rows).

Width misses over 0.5 pt on the four pilots: none.

Official layers, Poppler at 150 dpi. The pass/fail rasterizer is still Poppler.

| Pilot | Page | Geometry | Static | Dynamic | Raster | Non-text | Pagination |
|---|---|---|---|---|---|---|---|
| Invoice | pass | pass, uncaptured 0 | pass | pass | 25,445 px, 1.17% | 0.28% | single page |
| HBL | pass | pass, uncaptured 0 | pass | pass | 10,980 px, 0.50%, does not pass | 0.02% | single page |
| Arrival | pass | pass, uncaptured 0 | pass | pass | 21,634 px, 0.99% | 0.03% | single page |
| Trial balance | pass | pass, uncaptured 0 | pass | pass | 25,094 px, 0.38% | 0.04% | pass |

Blurred text, Poppler, no threshold. Invoice has no spans on a non-embedded font.

| Pilot | All text | Embedded spans | Non-embedded spans |
|---|---|---|---|
| Invoice | 9.55% | 9.55% (42,152 / 441,420) | none |
| HBL | 6.67% | 10.76% (21,577 / 200,564) | 2.44% (4,729 / 194,058) |
| Arrival | 9.61% | 10.29% (23,769 / 231,087) | 8.13% (8,488 / 104,431) |
| Trial balance | 2.50% | 3.47% (14,897 / 428,931) | 1.74% (9,525 / 547,004) |

MuPDF, same masks, not the pass/fail engine.

| Pilot | Full page | Non-text | Blur, embedded | Blur, non-embedded |
|---|---|---|---|---|
| Invoice | 22,997 px, 1.06% | 0.18% | 9.19% | none |
| HBL | 9,880 px, 0.45% | 0.01% | 8.64% | 3.35% |
| Arrival | 25,242 px, 1.16% | 0.30% | 8.49% | 4.58% |
| Trial balance | 0.37% | 0.05% | 3.62% | 1.37% |

The three multi-page HBL references now pass the form rules. HBL Draft 122 continuation pages are 2 and 3: page 2 is a container annex with its own header, page 3 has an empty header. HBL Draft 142 and 52 continuation page is 2, the back page. None of the three prints a page number, so the footer rule passes. The trial balance is a table and still passes header, footer, row break, and summary. No reference failure remains on these four files.

Rehearsal causes, not fixed. `INVOICE_REPORT_FORMAT_14_INVOICE` has one geometry mismatch: the line from (20, 95.5) to (573, 95.5) is dashed 2.5 on, 1.5 off in the reference and solid in the render. Coordinates, width, and color match. `drawLine` clears the dash inside its own graphics state, so the dash set immediately before the call does not reach the stroke. `HBL_DRAFT_REPORT_FORMAT_148` has two static position-or-string failures, spans p1s80 and p1s81. The detention sentence starts at x 22. The tail segments " tue", " per", " day", " until", and " returned." start past the 595 pt page edge. They are drawn as separate text objects and dropped on re-extraction, so the checker cannot find them.

Seed 5, the same 20 PDFs, after the font change. Multi-page 3, text render modes 11. Eleven documents had no failing class. `reports/output/rehearsal/seed-5.json`.

| Failure class | Documents | Instances |
|---|---|---|
| raster | 8 | 8 |
| geometry mismatch | 1 | 1 |
| static position or string | 1 | 2 |

Seed 6, 20 further PDFs, pilots and the seed 5 codes excluded. Multi-page 5, text render modes 8. Four documents had no failing class. None of the five multi-page files failed pagination. `reports/output/rehearsal/seed-6.json`.

| Failure class | Documents | Instances |
|---|---|---|
| raster | 14 | 14 |
| static width | 3 | 45 |
| dynamic width | 2 | 6 |
| geometry mismatch | 2 | 2 |

`reports/ci-baseline.json` is the round 6 layer result. The text failure counts went to zero and the raster ratios went down. The 0.5% limit did not. The trial balance passes all six layers and is not accepted.

## Pilot round 7

Nothing is accepted. Thresholds are unchanged: geometry 0.1 pt, text 0.5 pt, raster 0.5% at 150 dpi Poppler. `reports/allowed-differences.md` is the mask policy. It is pending client confirmation and contains no coordinate boxes, so the checker added no new rectangles. Logo, letterhead, and branding masks remain. Live values and barcodes stay in the golden comparison.

Checker changes, and nothing else in the checker:

1. A text piece whose origin is at or past the page's right edge is dropped on both sides of the text comparison, the same way a fully off-page element is dropped. The 0.5 pt tolerance is unchanged.
2. Three report-only numbers were added. They do not pass or fail a document: image/barcode pixel count, branding-mask pixel count, and text-ink difference (differing pixels in non-branding text regions divided by reference ink pixels in those regions).

Renderer changes:

- `drawLine` receives the dash array and dash phase, so a dash set for that stroke is not cleared inside pdf-lib's graphics state.
- Line join is set inside a graphics-state pair around `drawLine`. Straight rules on the trial balance were extracted with join 1 and drawn with join 0 until this.
- A non-embedded font copies the reference FontDescriptor (no FontFile), Encoding including Differences, FirstChar, LastChar, Widths, and ToUnicode. A font with none of those is the standard face of the same name.
- Where the text matrix horizontal scale is not the vertical font size, the draw uses that scale in the text matrix and keeps the stored font size. `Tz` is not used.
- Pieces that start past the right edge are not drawn.

`INVOICE_REPORT_FORMAT_14_INVOICE` geometry, static text, and dynamic text pass. The dashed rule matches. Raster passes, 7,024 px, 0.32%.

`HBL_DRAFT_REPORT_FORMAT_148` static text passes. Five pieces were dropped, all from the detention sentence: " tue" at (603.8, 112.2), " per" at (614.7, 112.2), " day" at (625.8, 112.2), " until" at (637.7, 112.2), " returned." at (598.5, 106.2). Page width is 595.

Non-embedded blur on the four pilots did not approach 0. Poppler, same masks as round 6:

| Pilot | Full page | Non-text | Embedded blur | Non-embedded blur | Text-ink difference |
|---|---|---|---|---|---|
| Invoice | 25,445 px, 1.17% | 0.28% | 9.55% (42,152 / 441,420) | none | 0.1559 |
| HBL | 10,980 px, 0.50%, does not pass | 0.02% | 10.76% (21,577 / 200,564) | 2.44% (4,729 / 194,058) | 0.0673 |
| Arrival | 21,634 px, 0.99% | 0.03% | 10.29% (23,769 / 231,087) | 8.13% (8,488 / 104,431) | 0.1251 |
| Trial balance | 25,094 px, 0.38% | 0.04% | 3.47% (14,897 / 428,931) | 1.74% (9,525 / 547,004) | 0.1402 |

The trial balance was drawn again after the line-join fix and has no failing class. It is not accepted. The baseline ratios did not move.

One span, HBL `BILL OF LADING`, Helvetica-Bold 11 pt. Both sides are Type 1, WinAnsi, not embedded, with no descriptor, widths, or FontFile. The span crop differs by 0 pixels. Poppler is given the same face on both sides.

One span, trial balance `p1s404` `(2,924,913.22)`, Arial,Bold 6.96 pt. pdffonts shows TrueType, WinAnsi, not embedded on the reference. The copied dictionary and Windows Arial Bold are the same 490 ink pixels, so Poppler substitutes Arial Bold for that dictionary. The reference crop matches that face after a 1 px (0.48 pt) downward shift, with 33 antialias pixels left. On other files Poppler logs `Couldn't find a font for 'ArialUnicodeMS', subst is 'Helvetica'`.

Seed 6 width misses, before the fix: 51 instances, all simple WinAnsi. No CID Identity-H. No symbolic font. `HBL_DRAFT_REPORT_FORMAT_15` was ArialUnicodeMS, 32 instances. `LETTER_OF_GUARANTEE_REPORT_FORMAT` was Helvetica, 1 instance. Both cleared when the reference dictionary was copied. `AIR_QUOTATION_REPORT_FORMAT` was Arial, 7, and Arial,Bold, 11. The font size is the vertical scale; the text matrix X scale is 0.9667, 0.9688, 1.0161, or 1.0217. Drawing that scale cleared them. The grouper then reported no misses on the three documents.

The 40 rehearsal documents are in `reports/rehearsal-raster.csv`. `BARCODE_AWB_REPORT_FORMAT` is one of the 40 and is the scanned file, so it has no ratios. No new threshold. Text-ink difference is above 1 on three documents because the differing pixels exceed the reference ink in the text boxes: container outturn 3.9389, freight manifest LCL exports 2.8826, container load plan 2.7135.

`reports/full-run.csv` is the 401-file run. Excel stayed out. `BARCODE_AWB_REPORT_FORMAT` and `STANDARD_INVOICE_RPM_REF_79` are marked out of scope. The other 399 were extracted, rendered, and verified. 193 have no failing class. Page passes on all 399.

| Failure class | Documents | Instances |
|---|---|---|
| raster | 200 | 200 |
| static position or string | 15 | 318 |
| dynamic position or string | 9 | 11 |
| pagination | 4 | 4 |
| geometry mismatch | 3 | 3 |

Those five are every cause the run produced. Layer results on the 399: geometry 396 pass / 3 fail, static 384 / 15, dynamic 390 / 9, raster 199 / 200. Pagination: 75 multi-page pass, 320 single-page, 4 multi-page fail. Nothing found in this run was fixed. Nothing is accepted.

## Pilot round 8

Nothing is accepted. Geometry 0.1 pt, text 0.5 pt, and raster 0.5% are unchanged.

### Checker changes

1. Raster now records `maskedFraction` (masked pixels over page pixels, all pages) and fails when that fraction exceeds 25%. The 0.5% differing-pixel limit is unchanged.
2. Page-number detection no longer matches the substring inside words such as "stoppage". Forms ignore textless pages when checking footer page numbers.
3. Table header repeats use label-like header texts only (`:` labels and "TRIAL BALANCE"), and join adjacent same-line segments so split labels such as `F` + `ROM DATE :` still match.

### Renderer change (named for text-ink investigation)

`drawText` is no longer used for positioned spans. Drawing goes through `showText` so the outer text render mode and stroke survive. Re-measure of the three high text-ink docs did not improve; no further fix.

### Mask integrity

`HBL_DRAFT_REPORT_FORMAT_122`: logo slot = largest page-1 image, 554×780.1 pt near-full-page form background, also classed decorative Fresa branding because y is in the bottom 16%. The slot is applied on all three pages → about 5.64M masked pixels (fraction 0.8643). Output draws neither decorative branding nor non-barcode images, so that area is blank.

Documents with masked fraction over 15% (all over 25%, all raster-fail): HBL 127, 130, 118, 132, FG_HBL_FORMAT10_RPM_REF_472, HBL 122, MAWB_DRAFT_REPORT_FORMAT, HBL 129.

### Raster split

R1 (non-text > 0.5%): 48. R2 (non-text passes; T unset): 157. Heatmaps for the 10 worst R1 are under `reports/output/round8/r1/`. Dominant causes: tall form/branding strips not drawn; other unmasked artwork; fills/strokes.

### High text-ink trio

`CONTAINER_OUTTURN_REPORT_FORMAT`, `FREIGHT_MANIFEST_LCL_EXPORTS_REPORT_FORMAT`, `CONTAINER_LOAD_PLAN_REPORT_FORMAT` share a 58.9×799 left-edge image (logo slot + decorative branding), renderMode 2 titles, and non-embedded ArialUnicodeMS. Poppler logs `Couldn't find a font for 'ArialUnicodeMS', subst is 'Helvetica'`. Crops are in `reports/output/round8/*-region-*.png`. No general fix applied; numbers unchanged after the showText path.

### Text-ink calibration

Seed 8, 20 documents across font families. Values and crops in `reports/output/round8/calibration.json` and `reports/output/round8/calibration/`. T is not set.

### Arabic (12 documents)

Reference: embedded CID `ArialUnicodeMS` Identity-H plus simple Helvetica. Output: Arimo CID for embedded runs, Helvetica / copied simple faces for the rest. Extracted Arabic strings are presentation forms (e.g. U+FE70–U+FEFF), not base letters. Proposal only: keep reference positions for golden compares; for live Arabic, shape with an open Arabic font or draw the presentation forms; never copy FontFile.

### Pagination, geometry, dynamic

All four former pagination failures pass against the reference after the checker fixes. Geometry: Daily Status and Consol IGM miss three near-white 2 pt filled rects; Advance Shipping Note misses one short vertical rule (cap 2). Dynamic: seven confirmation/manifest docs fail on address lines with Arabic comma `،`; two Arabic invoices fail on bilingual title/labels.

### Live overflow renders

Ten documents rendered with `long-values.json` overflow (no raster compare). Page counts unchanged. Almost all stressed fields clip (default overflow rule). Invoice 1 shrinks two number fields; air quotation shrinks four; HBL 15 wraps one field to maxLines. Outputs in `reports/output/round8/live/`.

### Full remesure

`reports/full-run.csv` and `reports/rehearsal-raster.csv` include `masked_fraction`. Clean on all layers: 188 of 399. Summary: `reports/full-run-summary.md`.


Verification: remesure via `node tools/reports/_r8-remeasure.mjs`, R1 heatmaps, calibration seed 8, live overflow renders, Arabic font dump.

## Track A

Nothing is accepted. `reports/signoff.csv` was not edited. Geometry 0.1 pt, text 0.5 pt, raster non-text 0.5%, text-ink T = 0.40, and masked fraction 25% are unchanged. The in-flight full remesure was already stopped before the speedups; Vite was left running.

### Speedups

Cache directory `reports/cache/objects/<sha256>/` stores the spec, the reference text regions, golden reference PNGs, and the rendered PDF. The key is the reference SHA-256 plus `tools/reports/pipeline-version.mjs`. A spec or text-region hit requires the extract version. A golden PNG hit requires the raster version. A rendered PDF hit requires the extract and render versions. Checker-only changes do not invalidate those artifacts. Form backgrounds are overlaid at compare time and are not copied into shipped output.

Verify runs in a worker pool (`tools/reports/verify-pool.mjs`), one document per worker, temp PNGs under `reports/cache/work/<workerId>/`. This machine used 6 workers. Iterations use the fixed 80-document list in `reports/cache/subset-80.json` (four pilots, baseline failures, seed-8 family fill). The full 399 ran for the final report.

Final full-run timings (summed across documents, wall clock 371 s): extract 336 s, render 240 s, reference raster 400 s, rendered raster 412 s, diff 1531 s. Cache on that run: spec 88 hit / 311 miss, golden PNG 88 hit / 311 miss.

### Setup (kept)

T = 0.40 and the image classes are in `reports/allowed-differences.md`, still pending client confirmation. Image census: 399 PDFs, 447 images (`reports/image-census.csv`). Classes: logo 215, letterhead 123, other 38, form_background 30 images in 18 documents, barcode 27, qr 12, decorative 2. Documents with an `other` image are listed in `reports/image-census-other.md`.

The >40% rule matches 18 documents, not 8. All 18 pass page, geometry, static, dynamic, and raster when the reference background is composited under both rasters for verification only (`reports/output/track-a/overlay-form-background.json`). The background is not shipped.

Filled rectangles at least 1×1 pt stay rectangles. Horizontal and vertical rules longer than 2 pt stay lines, so the short Advance Shipping Note rule is kept. Daily Status and Consol IGM geometry pass after re-extract.

Noto Naskh Arabic (OFL) is bundled. Presentation forms and the Arabic punctuation in `reports/char-fallback.json` are drawn with it. Horizontal scale is forced to 1 for those runs. Overflow for live text is wrap, then shrink to 70% of size, then clip with a warning. Numbers shrink, then clip with a warning. The 10-record live render wrote `reports/output/track-a/overflow-warnings.json` (346 clip warnings on the stressed values).

### Loop

Baseline is `reports/full-run-track-a.csv` (not the partial iter1 file).

| | Documents | Clean | R1 | R2 |
|---|---|---|---|---|
| First run | 399 | 332 | 41 | 9 |
| Last run | 399 | 334 | 41 | 7 |

First-run class counts: raster R1 41, raster R2 9, static position or string 14, dynamic position or string 9, static font family or weight 1, static width 1.

Last-run class counts: raster R1 41, static width 13, static position or string 12, raster R2 7, dynamic width 4, dynamic position or string 1.

No previously clean document failed a layer. Gained clean: `FCR_DOCUMENT_REPORT_FORMAT`, `PRE_ALERT_TO_CLIENT_REPORT_FORMAT`.

Iteration 1 kept: draw Arabic presentation forms with Noto Naskh, accept NFKC / visual-order Arabic and joined mixed-script runs in the checker, and classify a narrow tall edge strip as decorative before the logo slot.

Iteration 2 reverted: a uniform 0.0082 pt-per-glyph spacing bias. It pulled some small labels inside 0.5 pt and left titles outside. None of the 20 rechecked text-failure documents became clean.

Stopped after that revert. The class that affects the most documents is raster R1, and it has no general fix inside the current thresholds. What remains is deferred or needs a decision.

### Checker changes

1. Text-ink limit T = 0.40, from the 20-document calibration (drop HBL 33 at 1.17, ceiling of the rest).
2. Raster passes only when non-text ≤ 0.5%, text-ink ≤ T, and masked fraction ≤ 25%.
3. `form_background` is copied from the reference raster onto the render for the compare only. It is not added to the masked fraction.
4. Logo, letterhead, and decorative images are masked. The logo slot is only a logo-class image.
5. Arabic text matches after NFKC, after reversing Arabic runs, and with whitespace ignored. Mixed-script pieces on one baseline are joined when the gap is at most 8 pt.
6. A non-Latin run drawn in Noto Naskh Arabic is accepted when the reference face maps to Arimo or Noto Sans.
7. The pool can skip heatmaps, Gaussian text blur, and natural-width deviation. Those skips do not change the pass rule. The single-document CLI still writes heatmaps and computes deviation.

### Deferred

- Arabic spacing bias. It did not clear three documents.
- Vietnam delivery-order static position misses (2 documents).
- Stuffing-report font family / width (1 document).
- Confirmation-address Arabic-comma width (4 documents), same width limit as the Arabic decision below.

### Decisions needed

Raster R1, 41 documents. Geometry already passes. The remaining pixels sit outside text boxes and allowed images, and several of these documents also have text-ink above 1 because the open font is heavier than the reference (examples: container outturn non-text 0.0403 and text-ink 3.94; GL voucher non-text 0.0485 and text-ink 3.64). Moving either limit would be a threshold change.

Arabic width, 13 static and 4 dynamic documents. Noto Naskh at the reference origin, with uniform character spacing and no horizontal scale, still misses the 0.5 pt width limit on some titles (standard Arabic invoice title 72.49 pt reference vs 73.9 pt rendered before the reverted bias). Presentation forms and logical Arabic already compare as the same string.

### Crops

Ten reference/render pairs, top of page 1, are in `reports/output/track-a/crops/`: invoice, HBL Jasper, HBL 122 (form background), arrival notice, air quotation, advance shipping note, daily status, container outturn, Arabic invoice, carting confirmation.

Verification: `node tools/reports/verify-pool.mjs subset`, then `node tools/reports/verify-pool.mjs full`. Last run file: `reports/full-run-track-a-last.csv`.

## Track A2

Nothing is accepted. `reports/signoff.csv` was not edited. No threshold, status value, mask, or limit changed.

Before is `reports/full-run-track-a-before-a2.csv` (the Track A last run). After is `reports/full-run-track-a-last.csv`.

| | Documents | Clean | R1 | R2 | Static position | Static width | Dynamic width |
|---|---:|---:|---:|---:|---:|---:|---:|
| Before | 399 | 334 | 41 | 7 | 12 | 13 | 4 |
| After | 399 | 334 | 41 | 7 | 13 | 13 | 4 |

No previously clean document failed a layer. Two file-lock errors during the pool (HBL Jasper, and two of four duplicate trucker rows) were remeasured or restored from the passing measurement of the same file. HBL Jasper is still clean.

### R1 histograms

Report only. `diagnoseNonText` records distance of each differing non-text pixel to the nearest text span box and to the nearest allowed image box. Totals: 0-1 px 66,175; 2-3 px 99,245; 4-8 px 224,804; over 8 px 2,068,544. Far-pixel causes: fills 62,694, strokes 800,458, clip 0, images 0, other 1,205,392. Clip stays 0 because clip paths are not in the spec. Table: `reports/output/track-a2/r1-histogram.md`. Ten worst crops: `reports/output/track-a2/r1/worst/`.

### Arabic

Each presentation-form glyph is placed at its reference x using that glyph's advance. No uniform spacing and no scale. Joins break on all 12 documents (max interior gap 2.7 pt to 8.92 pt). The standard invoice title moved from 73.9 pt under uniform spacing to 71.9 pt against a 72.5 pt reference, and it is still outside 0.5 pt. Invoice 8 lost its static position failure. FORMAT1 939 and 941 gained one. Widths and crops: `reports/output/track-a2/arabic/`.

### Non-Arabic fixes

Not applied in Track A2. The 4 dynamic width failures are Arabic-comma addresses. The two Vietnam delivery orders were still failing here; Track A3 clears them.

### Checker changes

Items 1-7 are the Track A list above. Item 8 is new:

8. `diagnoseNonText` writes distance histograms for a report. It does not change the mask, the whitening, or the pass rule.

## Track A3

Nothing is accepted. `reports/signoff.csv` was not edited. No threshold, mask, or status changed. The checker did not change.

| | Documents | Clean | R1 | R2 | Static position |
|---|---:|---:|---:|---:|---:|
| Before | 399 | 334 | 41 | 7 | 13 |
| After | 399 | 336 | 41 | 7 | 11 |

The two Vietnam delivery orders moved from static position to clean. No other class changed. No previously clean document was re-rendered.

Layer isolation for the 10 worst R1 documents is in `reports/output/track-a3/layers.md`. Geometry-only ratios stay above 0.5%. The differing segments are strokes. Spec coordinates are stored at 0.1 pt. No filled-rect-to-stroke conversion was present, so the renderer was not changed for that and the 41 R1 documents were not re-rendered. 18 of the 41 are rotated pages whose media-box coordinates are drawn on the rotated page size. That does not cover the 23 unrotated R1 documents.

Noto Sans already contains U+1EA0–U+1EF9. Precomposed glyphs in that range are now embedded instead of a base letter plus a combining dot. Both Vietnam delivery orders pass all layers.

Review sheets are `reports/review/<family>/<code>.png` with `reports/review/index.csv`. `npm run report:signoff -- <code> <reviewer>` writes a sign-off row only when every layer passes or the code's line in `reports/exceptions.md` contains `approved`. It was not run.

### Exceptions

`reports/exceptions.md` lists every document that cannot pass, with the reason: Arabic joins and widths, Arabic-comma dynamic widths, the two Vietnam delivery orders, the 41 R1 documents, the 7 R2 text-ink documents, the 18 form-background overlays, and proof of delivery.

## Track A4

Nothing is accepted. `reports/signoff.csv` was not edited. No threshold, mask, or status changed.

Before is `reports/full-run-track-a-before-a4.csv`. After is `reports/full-run-track-a-last.csv`.

| | Documents | Clean | R1 | R2 | Static position | Geometry-only raster |
|---|---:|---:|---:|---:|---:|---:|
| Before | 399 | 336 | 41 | 7 | 11 | not measured |
| After | 399 | 343 | 31 | 7 | 11 | 10 |

Static width stayed 13. Dynamic width stayed 4. Dynamic position stayed 1. No document gained raster R1. Three documents that were clean now fail only the new geometry-only raster: ADVANCE_SHIPPING_NOTE_FORMAT_1, FG_STANDARD_INVOICE_TANZANIA_RPM_REF_1431, FG_TAX_INVOICE_INDIA_FORMAT4_RPM_REF_1007. Their page, vector geometry, static, dynamic, and masked raster checks still pass.

The renderer writes the reference `/Rotate`, MediaBox, and CropBox, and draws in MediaBox coordinates. After the re-render, all 391 documents match on `/Rotate`, MediaBox, CropBox, and UserUnit. Before that, 146 differed: 127 by 0.02 or 0.04 pt of MediaBox rounding, 18 rotated documents by `/Rotate` 90 versus 0 and a swapped MediaBox, and ADVANCE_SHIPPING_NOTE_FORMAT_1 by a CropBox. No UserUnit differed. The 18 rotated documents still fail raster R1. Page and vector geometry pass, and the geometry-only raster passes. GL voucher non-text moved from 0.0485 to 0.0191 and text-ink from 3.6388 to 0.5523.

Line and rect coordinates and widths are stored to 0.0001 pt. Geometry colors are `r,g,b` with 6 decimal places. The geometry check still tolerates 0.1 pt and does not round either side.

The geometry-only raster is additive. It strips text and images, diffs at 150 dpi, and fails above 0.5% of page pixels. It does not change masks or the masked raster pass. Ten documents pass vector geometry and fail it. The list is in `reports/exceptions.md`.

On the 23 non-rotated R1 documents, the top segments after the page-box and precision render had identical coordinates. Filled rules were drawn as strokes, path colors were parsed as hex so a gray fill became black, and a later reference fill was painted underneath an earlier path. Those three are fixed. Ten of the 23 are now clean. Seven still fail the geometry-only raster on one-pixel rule coverage. That was not changed further.

### Checker changes

Items 1-8 are unchanged. Items 9 and 10 are new:

9. The vector geometry check compares in displayed (rotated) coordinates. Values are not rounded to 0.1 pt before the compare. The tolerance stays 0.1 pt.
10. An additive geometry-only raster strips text and images from both content streams, diffs at 150 dpi, and fails above 0.5% of page pixels. It does not change the masked raster pass.

## Fidelity freeze

No checker change. No threshold, mask, status, or `reports/signoff.csv` change. Counts stay at the Track A4 table above: 399 documents, clean 343, R1 31, R2 7, static position 11, static width 13, dynamic width 4, dynamic position 1, geometry-only raster 10.

`reports/exceptions.md` classifies every remaining failure. `reports/full-run-summary.md` has the same counts by class and by cause. Review sheets were regenerated with `node tools/reports/review-pack.mjs`. How to run the pool, read a sheet, and sign off is `docs/reports/HANDOFF.md`.

Classic Generate PDF is frozen. `docs/reports/CLASSIC_FILES.md` lists the generator and the mappers the four screens use. `npm run report:guard-classic` hashes those files and compares 150 dpi rasters of one quotation, invoice, credit note, and debit note with `reports/classic-snapshots/`. The guard is in `.github/workflows/report-pilots.yml`.

Guard at the start of this part, after the baseline commit `a8e693c5`, and again after the classification and review pack:

```
{"ok":true,"files":6,"pages":{"invoice":1,"quotation":1,"credit-note":1,"debit-note":1}}
```

Review pack: `{"documents":391,"sheets":391}`.

## Invoice family

No code is accepted. Classic Generate PDF is unchanged. `VITE_REPORTS_ENGINE` defaults to `legacy`. `readDefaultPdfStyle` returns `classic` when the payload has no `defaultPdfStyle`. That field is still absent from `OrganizationProfile` and `Company`.

The invoice contract is `src/features/reports/engine/invoiceReportContract.ts`. The dictionary resolves 133 of 1,016 dynamic spans on 26 specs. 883 spans are in `reports/invoice-unresolved.csv`. Notify party and net weight stay blank. Details are in `docs/reports/backend-requirements-invoice.md`.

Reports and Formats call v2 only when the engine is `v2` and the code is an invoice format. Credit notes, debit notes, and quotations are not routed there. A thrown v2 render returns the classic blob and the notice in `invoiceV2Gate.ts`. The browser does not host `renderSpec`, so that call throws and the current layout is still shown.

Ten invoice-shaped records (no live tenant API in this workspace) are summarized in `reports/invoice-v2-samples.json`. All are one page. Empty fields stayed empty. Sample 1's text extract has no Fresa name or URL. Charge lines do not map onto format 1, which has no description slot.

Guard after these edits, and again after the full re-verify:

```
{"ok":true,"files":6,"pages":{"invoice":1,"quotation":1,"credit-note":1,"debit-note":1}}
```

Full verify, 399 documents, cache hits on every spec and golden render. Counts stayed 343 clean, R1 31, R2 7, static width 13, static position 11, dynamic width 4, dynamic position 1, geometry-only 10. No document that was clean in `reports/full-run-track-a-before-invoice.csv` failed. The pool still lists the same three geometry-only codes against the first Track A baseline.

```
{"documents":399,"regressions":3,"regressionCodes":[{"code":"ADVANCE_SHIPPING_NOTE_FORMAT_1","classes":["geometry-only raster"]},{"code":"FG_STANDARD_INVOICE_TANZANIA_RPM_REF_1431","classes":["geometry-only raster"]},{"code":"FG_TAX_INVOICE_INDIA_FORMAT4_RPM_REF_1007","classes":["geometry-only raster"]}]}
```



## Flow real-record compare (quotations / CN / DN)

No threshold/mask/status/signoff changes. Classic generators untouched. No new templates.

- Endpoints: `GET /quotations` (10 real: 4 FCL, 3 air, 3 LCL), `GET /credit-notes` (0 real), `GET /debit-notes` (0 real). CN/DN used anonymized synthetic copies from real invoices (marked synthetic).
- Artifacts: `reports/flow-spike/real/<type>/<id>-compare.png`, `blanks.md`, `summary.json`, `quotation-fields.md`, `credit-note-sign.md`, `decisions-needed.md`.
- Money: quotation diffs 0. CN/DN tax diffs where `tax_total` null and `tax_amount` set (classic reads `tax_total` only; flow reads `tax_amount`).
- Stress: 40-line quote paginated (2 pages, last line present); long name not clipped; multi-currency EUR printed; missing party/job renders; flow failure falls back with classic notice.

## Flow decisions (staging CN/DN, tax_amount, quotation binds)

- CREDIT_NOTE_FLOW_1 / DEBIT_NOTE_FLOW_1 catalogue only when soft gate AND `VITE_REPORTS_FLOW_STAGING=1`, labelled `staging only: no real records tested`. Synthetic notes do not count toward release.
- Flow tax: `tax_amount` only; `assertFlowTaxIntegrity` on every record. Classic `tax_total` difference listed in `docs/reports/RELEASE_NOTES_PHASE1.md` for INV/26/00089, 00093, 00094, 00095, 00097, 00098.
- Quotation flow binds transit, weight, volume, containers, incoterm|incoterms, terms_and_conditions, carrier/airline, flight/voyage, remarks. Fill share after: air 33.3%, FCL 45.0%, LCL 46.7%.
- CN/DN wording: Related Invoice; invented terms sentences removed.

## Flow release pack (status path, staging docs, client pack)

- Temporary signoff proof (not committed): `reports/flow-spike/status-path-proof.json` � both flow release codes `accepted` under temp status; hard gate lists exactly those two; legacy engine lists none.
- `build-status` now includes flow option codes (remain `reference_only` until a real sign-off). Committed `status.json` has 0 accepted.
- Kill switch: `VITE_REPORTS_ENGINE` unset/legacy. Fallback notice tested. Docs: `STAGING_TEST.md`, `ROLLBACK.md`, RELEASE_NOTES kill switch section.
- Quotation screen vs flow: 0 shown-but-blank after binding commodity/department/status/shipment/job. Client pack under `reports/client-pack/`.

## Catalogue spec draw

Generate on the catalogue now asks the dev spec renderer (`/__reports/invoice-v2` → `renderSpec`) for any code that is not already a dedicated measured face, before the shared JSON shell. The spec file supplies page size, lines, and labels. The open record supplies values. FRESA demo identity stays blank. A missing spec falls through. This is not a sign-off. Raster match is still not exact: substitute fonts, empty logo slots, and unbound spans. 545 catalogue codes have no pinned file. Nothing is accepted.

## Decisions: Format-129 pin fidelity - Not accepted

HBL_DRAFT_REPORT_FORMAT_129 now has its own module (`hblDraftFormat129/`: types, Chrome with the 16 pin rules, BoundChrome, Legal) plus `normalizeHblDraftFormat129BrandingSlots` and measured-PDF hooks mirroring Formats 44 and 128. Logo sits at 375x732 (124.3x60), outside the Bill of Lading No. cell. Issuer and TEL/EMAIL sit under the logo; Agent at Destination stays empty. The B/L number is stamped once in the BL cell. Shipper, consignee, notify, routing, cargo, freight and `By {org}` come from the live record (DEMO-SHIPPER / DEMO STEEL and Fresa identity are skipped). Legal text is skipped and restamped inside its own column, never past V 295.5 into the signature boxes. Printed By is not invented. The DRAFT watermark is repainted as vector text.

Verification: `hblDraftFormat129Generate.test.ts` 3/3 pass (writes `reports/qa/fresa-multi-format/hbl-format129-1259/GENERATED.pdf`). Format 44 and 128 tests still pass. No raster diff against the pin, so the code is **not accepted**.

Known gaps: CREATED chip dropped; issuer is left-aligned (pin is centred); DRAFT watermark is an approximation; Receipt/Delivery fall back to POL/POD when unset; legal text is shrunk uniformly to fit; unbound mode still shows pin demo values (no Fresa identity).

## Decisions: Format-130 pin fidelity - Not accepted

HBL_DRAFT_REPORT_FORMAT_130 (rpm_ref_1261, MULTIMODAL TRANSPORT DOCUMENT / TIGERS WORLDWIDE LOGISTICS, 595x842x2) now has its own module (`hblDraftFormat130/`: types, Chrome, BoundChrome, index) plus `normalizeHblDraftFormat130BrandingSlots` and measured-PDF hooks mirroring Format 127. Defect fixed: the pin extracts only 25 DEMO values (no labels, 0 vector lines), so output showed floating DEMO-SHIPPER / CAP SAN JUAN / TTNU text. The form_background underlay is now painted full-bleed (595x842, not inset into 20x20 554x802). Rules are black on the pin, so no green and no invented outer box. TIGERS logo + company + Regd. Off. + Tel/Email band is wiped (x 280-461 / 280-549, y 743.6-818 / 787, clear of the MTD/BL chip and the Shipment Reference rule). Org logo goes in the 282x775 108x41 box, company at 282,763, hub at 754.5, TEL + EMAIL at 746. The pin "For TIGERS WORLDWIDE LOGISTICS PVT. LTD." band is wiped and restamped as `For {org}` (black bold). All pin glyphs are skipped; every pin demo cell is wiped (also when unbound) and live values stamp only when bound. Destination Delivery Agent stays empty; Notify takes live lines only; Printed By is not invented; page 2 stays blank like the pin.

Verification: `hblDraftFormat130Generate.test.ts` 3/3 pass (writes `reports/qa/fresa-multi-format/hbl-format130-1261/GENERATED.pdf` and `GENERATED_UNBOUND.pdf`). Format 127/128/129 tests and `brandingChrome.test.ts` still pass (71/71). Rendered at 150 dpi and compared by eye with the pin PNG. No six-layer harness run and no sign-off, so the code is **not accepted**.

Known gaps: Place of Acceptance / Port of Discharge text starts at x 205 (pin sits on the column rule at 202); long routing values shrink to fit; Place of Acceptance comes from the shared `values.placeOfReceipt` (this fell back to POL in the fixture); Freight Payable at, Route/Transshipment and Measurement are stamped only from explicit data (pin demo FCL / JEDDAH not copied); long org names wrap to a second line that would touch the address row; faint antialias remnants of pin demo glyphs are possible; the underlay is a full-page render, so a clean form_background extract would remove the wipe dependency.

## Decisions: Format-132 pin fidelity - Not accepted

HBL_DRAFT_REPORT_FORMAT_132 (rpm_ref_1280, MULTI-MODAL TRANSPORT DOCUMENT / Magiclogisys Global Private Limited, 595x842x1) now has its own module (`hblDraftFormat132/`: types, Chrome, BoundChrome, index) plus `normalizeHblDraftFormat132BrandingSlots` and measured-PDF hooks cloned from Format 130. Defect fixed: the pin extracts only 29 DEMO values (no labels, 0 vector lines), so output showed floating DEMO-SHIPPER / CAP SAN JUAN / TTNU text. The form_background underlay is now painted full-bleed (595x842, not inset into 20x38.32 554x783.68). The black grid lives in the underlay, so no invented outer box. Wipes (PNG probe @150 dpi): Magiclogisys letterhead band x 298-563 / y 652.4-739.4 (below the MTD/BL + Shipment Reference chips, above the Registration row rule H 651.3); Registration value (MTO/DGS/1544/MAR/2022) and blue SEAWAY BL wiped and left blank (the "Registration No." and "FMC REG NO.:" labels stay); "For MAGICLOGISYS GLOBAL PRIVATE LIMITED" band x 379-563 / y 114.5-126.7, restamped as `For {org}` (black bold, 8.5 pt). Org chrome: logo in the 66x55 circle box @306,654; company @306,714; hub / TEL / EMAIL @378 (y 694/683/672). Pin demo cells are wiped always (also unbound); live values stamp only when bound at the pin baselines. Footer is empty (no Printed By). Delivery Agent, Notify, Route, Measurement and Shipment Reference are empty on the pin and take live data only.

Verification: `hblDraftFormat132Generate.test.ts` 3/3 pass (writes `reports/qa/fresa-multi-format/hbl-format132-1280/GENERATED.pdf` and `GENERATED_UNBOUND.pdf`). Format 130 test and `brandingChrome.test.ts` still pass (3 files, 69/69). Rendered at 150 dpi: pixel diff against the pin PNG shows zero differing pixels outside the wipe/value rects, and no long pin rule pixel is lost outside the letterhead/registration/seaway/for wipes. No six-layer harness run and no sign-off, so the code is **not accepted**.

Known gaps: Place of Receipt comes from the shared `values.placeOfReceipt` (this fell back to POL in the fixture); Mode is derived from container/mode data; the Measurement and Shipment Reference cells are empty on the pin but stamped from live data; the company name is black bold Helvetica, not the pin's blue serif title; the logo box shape is the pin circle's bounding box; no MTO registration number is stamped because the record has no such field; long routing values shrink to fit; the underlay is a full-page render, so a clean form_background extract would remove the wipe dependency.

## Decisions: Format-134 pin fidelity - Not accepted

HBL_DRAFT_REPORT_FORMAT_134 (rpm_ref_1287, COMBINED TRANSPORT BILL OF LADING, 595x842x1, vector Format 89 class, 26 pin lines) now has its own module (`hblDraftFormat134/`: types, Chrome, BoundChrome, Legal, index) plus `normalizeHblDraftFormat134BrandingSlots` (wired after Format 132 and in the flat `getReportBrandingSlots` lookup) and measured-PDF hooks cloned from Format 89. Defects fixed: Zoyan no longer lands at the title / B/L band (raw company@353,812); DEMO-SHIPPER / DEMO STEEL and every other pin demo value are skipped by position (`isFormat134PinDemoGlyph`) and wiped; Ocean Vessel/Voyage stamps live vessel when bound (just "/" when empty); "Signed as Agents By" gets the "By" label restored (the generic `^By$` skip dropped it) plus `By {org}` at 315,71.6. The red title glyph is kept (face runs carry no colour, so it is repainted in pin red #de0804). The pin's 26 vector lines are stroked at 0.5 pt black, then restroked late after the logo/branding wipes together with the B/L value. Org chrome: logo box 302,698 271x82; company @316,686; hub / TEL / EMAIL @316 at y 672 / 659 / 646 (pin Head Office / Singapore / Tel.No glyphs at x 300+, y 640-692 are not drawn). To Obtain Delivery Contact stays empty (no invented agent), Notify is live-only, footer / Printed By is empty. The RECEIVED legal (x 302, y 628-564, 9 lines) and LAW AND JURISDICTION text are kept as pin glyphs with a clip so wipes do not destroy them.

Verification: `hblDraftFormat134Generate.test.ts` (writes `reports/qa/fresa-multi-format/hbl-format134-1287/GENERATED.pdf`) passed 3/3 before the red-title assertion was added. That assertion was then rewritten to read pdfjs Uint8ClampedArray colours via `Array.from`, and its re-run has NOT been confirmed (the shell tool was unavailable). Rendered with pdftoppm and checked by eye: live parties, B/L, routing, cargo, payable, originals, place of issue, Zayan under the logo, `By Zayan Logistics`, legal and Singapore jurisdiction visible; no Fresa / DEMO / Printed By. No pixel diff against the pin and no six-layer harness run, so the code is **not accepted**.

Known gaps: the logo slot is 271x82, not the pin's full 271x131 (so a centred org logo does not collide with the letterhead text); the letterhead stack is left-aligned @316, the pin is centred (x about 437); a long org name wraps to y about 674 and can touch the hub line; Freight Payable at is derived from the prepaid / collect mark when there is no explicit field; Place of Acceptance depends on the upstream `pol` fallback; Vol (CBM) uses `chargeableWeight` / `measurement`; the pin logo image (Fresa sail + FRESA DEMO) is wiped, not reused.


## Decisions: Format-135 pin fidelity - Not accepted

Pin: `rpm_ref_1291` / `fg_hbl_format135_rpm_ref_1291.pdf` (`reports/qa/fresa-multi-format/hbl-format135-1291/`, 595x842x1, vector, black 0.5pt rules, no form_background underlay). HBL_DRAFT_REPORT_FORMAT_135 now has its own module (`hblDraftFormat135/`: types, Chrome, BoundChrome, Legal, index) plus `normalizeHblDraftFormat135BrandingSlots` (wired after Format 134 in `ensureReportBrandingChrome` and the flat `getReportBrandingSlots` lookup; excluded from `defaultFresaFooterSlots`) and measured-PDF hooks cloned from every Format-134 site in `generateOfficialMeasuredPdf.ts`. Approach: vector clone of the 134 geometry adapted to 135 - the pin's 31 xy-only lines are stroked at 0.5pt black and restroked late after the logo/letterhead wipes together with the B/L value; every pin demo glyph (letterhead MUMBAI--1111 / INDIA / Phone / Email, NSAJED B/L, shipper / consignee demo, INMAA / NHAVA / JEDDAH routing, cargo row, TTNU container row) is dropped by position (`isFormat135PinDemoGlyph`, never matching static labels) and live values are stamped only when the record is bound; the Received legal (x>=304, y 85-180) keeps its pin glyphs; the title stays black (no red helper).

Raw branding defects fixed: company was @347.1,606.1 (the Email glyph); addressLines was @425,539.5 (the Originals LABEL); invented Printed By footer; logo was null although the pin has an image. Now: logo = full pin image box 302,662 269x130; company @316,646; hub / TEL / EMAIL @316 on 633 / 620 / 606 (wipe bottom >= 580, above the routing labels @567.5); issuer, signatureBy, barcode and footer null. Delivery Agent is never stamped (empty on the pin); no For/By signature is invented.

Verification: `npx vitest run src/features/reports/templates/official/hblDraftFormat135Generate.test.ts` -> 1 file passed, 3/3 tests passed (face + normalized chrome + predicate, LIVE Zayan generate with rules / labels / legal / live values / no Fresa-demo leak, unbound preview leak check). Writes `GENERATED.pdf` to the QA folder. No pixel diff against the pin and no six-layer harness run, so the code is **not accepted**.

Known gaps: the letterhead stack is left-aligned @316 (pin glyphs are right-ish / centred, x about 347-430); the org logo fills the full pin box so a non-square logo is letterboxed; the pin Fresa sail image is replaced, not reused; Place of Receipt / Place of Delivery depend on upstream `pol` / `pod` fallbacks (the LIVE test confirms both populate); net weight stamps only when the record carries `netWeight`; container-row Pcs mirrors the cargo packages; legal glyphs at the page edge ("agr", "measu") are already truncated on the pin and kept as-is; `tsc --noEmit` was not confirmed (process crashed), only vitest.

## Decisions: Format-136 pin fidelity - Not accepted

Pin: `rpm_ref_1293` / `fg_hbl_format136_rpm_ref_1293.pdf` (`reports/qa/fresa-multi-format/hbl-format136-1293/`, 595x842x2, vector, black 0.5pt rules, no form_background underlay). Page 1 = 31 xy-only lines + logo IMAGE @385x721 101.5x49; page 2 = blank terms back, outer box only (4 lines, no text). HBL_DRAFT_REPORT_FORMAT_136 now has its own module (`hblDraftFormat136/`: types, Chrome, BoundChrome, Legal, index) plus `normalizeHblDraftFormat136BrandingSlots` (wired after Format 135 in `ensureReportBrandingChrome` and the flat `getReportBrandingSlots` lookup; excluded from `defaultFresaFooterSlots`) and measured-PDF hooks cloned from every Format-135 site in `generateOfficialMeasuredPdf.ts` (NOT the Format-132 underlay).

Vector approach: the pin's 31 page-1 lines are stroked at 0.5pt black and restroked late (page 0) after the logo / letterhead / signature wipes together with the MTD + Shipment Reference values; page 2 restrokes the 4 outer lines only, and branding wipes are skipped on page 2 so it stays outer-box-only. Every pin demo glyph is dropped by position (`isFormat136PinDemoGlyph`, never matching static labels or the legal): Fresa letterhead under the logo, the whole `Registration No. : MTO/DGS/...` run (Fresa identity - only the label `Registration No. :` is restamped @354.9,658.3, value blank), MTD / Ref values, consignor / consignee demo, routing, cargo, FREIGHT COLLECT (mid + row), JEDDAH, `FOR FRESA...`. Live values stamp only when the record is bound. Taken-in-charge legal (x>=303, y 583-650, size 6) keeps its pin glyphs. `For {org}` is stamped ONCE through the generic `signatureBy` slot (@439.5,108.5 size 8 bold, same path as Format 130 / 132) - not in bound chrome. Delivery Agent is never stamped. Mid / row FREIGHT PREPAID|COLLECT only when the live prepaid / collect mark says so.

Raw branding defects fixed: company @374.3 (the Fresa glyph), 2 narrow address slots, Phone+Email wipe only, invented Printed By footer. Now: logo = pin box 385,721 101.5x49; company @320,711.4 size 9; hub / TEL / EMAIL @320 on 700 / 690 / 680 size 7 (wipe bottom >= 668, above Registration @658.3 / legal 647.6); issuer / barcode / footer null. Extra generate fixes: keep chip labels (`MTD Number`) from the generic top-right letterhead skip; keep the static header `description of goods ( said to contain)` from `hblDemoLeftover` when bound; skip the `referenceNo` fieldSlot (label row) to avoid a double stamp.

Verification: `npx vitest run src/features/reports/templates/official/hblDraftFormat136Generate.test.ts` -> 1 file passed, 3/3 tests passed (face + chrome + predicate; LIVE Zayan generate with 2 pages / rules / labels / legal / live values / `For Zayan Logistics` once / page 2 outer box only / no Fresa-demo leak; unbound preview leak check). Format 132 / 135 generate tests and `brandingChrome.test.ts` also still pass (72/72 together). Writes `GENERATED.pdf` (+ pdftoppm PNGs) to the QA folder. No pixel diff against the pin and no six-layer harness run, so the code is **not accepted**.

Known gaps: pin labels / chip values are bold in the PNG while the measured face draws labels regular (pre-existing face limitation, not changed here); MTD value is regular and Ref value bold per the pin PNG; Gross slot maxW is 41 (not 50) so it stays left of V 510.5; the letterhead stack is left-aligned @320 (pin is centred); the org logo fills the 101.5x49 box, so a non-square logo is letterboxed; the pin Fresa sail image is replaced, not reused; Place of Acceptance / Place of Delivery depend on the upstream `pol` / `pod` fallbacks (the LIVE test shows Acceptance populated from POL); Freight Payable at and Route / Date of Period of Delivery are explicit-field only (not in the live data model yet); `tsc --noEmit` still reports pre-existing project-wide errors (alias / unused vars) - none in `hblDraftFormat136/`; the only new one is the test's `purpose: 'preview'` typing, same as the Format 135 test.

## Decisions: Format-137 pin fidelity - Not accepted

Pin: `rpm_ref_1317` / `fg_hbl_format137_rpm_ref_1317.pdf` (`reports/qa/fresa-multi-format/hbl-format137-1317/`, 595x842x1, vector, black 0.5pt rules, no form_background underlay, 26 xy-only lines, logo IMAGE @31x767 93.21x45 top-left above the Shipper cell). HBL_DRAFT_REPORT_FORMAT_137 (COMBINED TRANSPORT BILL OF LADING + DRAFT) now has its own module (`hblDraftFormat137/`: types, Chrome, BoundChrome, Legal, index) plus `normalizeHblDraftFormat137BrandingSlots` (wired after Format 136 in `ensureReportBrandingChrome` and the flat `getReportBrandingSlots` lookup; excluded from `defaultFresaFooterSlots`) and measured-PDF hooks cloned from every Format-135/136 site in `generateOfficialMeasuredPdf.ts` (vector wiring, NOT an underlay). Approach: the pin's 26 lines are stroked at 0.5pt black and restroked late after the logo / FOR DELIVERY / BY wipes together with the B/L + Booking values; every pin demo glyph (shipper / consignee / notify stacks, PLMAAJEA B/L, B/EXP booking, origin, FRESA DEMO DUBAI UAE stack, routing, cargo row + container lines + FREIGHT PREPAID / ALL DESTINATION terms, demo PREPAID, FRESA DEMO INDIA BY org, 28-JAN-19) is dropped by position (`isFormat137PinDemoGlyph`, never matching labels) and live values stamp only when the record is bound. Kept: title, DRAFT, every label, For notification purpose (now painted pin red 209,8,4), Page 1 of 1, BY / DATED / AT / ON, US export-control legal.

Raw branding defects fixed: logo was null (pin has an image); addressLines included the TRANSSHIPMENT PORT label @511.5; invented Printed By footer; fieldSlots hblNo @372 / referenceNo @372,721.5 sit on label rows (hblNo already skipped for HBL, referenceNo now skipped for 137). Now: logo = pin box 31,767 93x45; org company @302,574.5 + hub @565 + combined TEL/EMAIL @556 in the FOR DELIVERY cell (wipe x>=301, bottom >=525, above routing top H 520.5; no logo-restamp doubling); signatureBy @382,28 size 5 stamps the org NAME ONLY right of the kept BY label (no For/By prefix); issuer, barcode and footer null. The generic `^By$` ocean skip no longer drops the BY label (`isFormat137ByLabelGlyph`); the blanket right-column letterhead skip is exempted for 137; the hblDemoLeftover COLLECT header is kept.

Defect found and fixed during verification: the measured face stores each RECEIVED legal run cut at 120 glyphs (pin runs are 173-189), so the legal read "...(unless othe". Face glyphs for that block are skipped and the full pin text is restamped verbatim from `stampHblDraftFormat137ReceivedLegal` (static carrier legal, not Fresa identity). The export-control legal is drawn verbatim from the face (runs <180 glyphs, bypassing the 180-glyph `drawSafeText` cap).

Verification: `npx vitest run src/features/reports/templates/official/hblDraftFormat137Generate.test.ts` -> 1 file passed, 3/3 tests passed (face + normalized chrome + demo/label predicates, LIVE Zayan generate with rules / labels / both legals / red notice / live values / org in FOR DELIVERY + BY / no Fresa-demo leak, unbound preview leak check). Regression run of brandingChrome + Format 89 / 128 / 134 / 135 / 136 / 137 tests: 7 files, 80/80 pass. Writes `GENERATED.pdf` to the QA folder. Rendered with pdftoppm and compared by eye with the pin PNG. No pixel diff against the pin and no six-layer harness run, no sign-off, so the code is **not accepted**.

Known gaps: labels render regular weight (the measured face carries no bold flag; the pin labels are bold); the demo "BY" org was size 5 and is stamped size 5 regular; Place of Receipt / Origin fall back to POL, Place of Delivery to POD when no explicit field exists; Loading Pier derives FCL from a container when no mode field exists; the container-line "K" on the pin (truncated KGS) is written as KGS; "ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT" is NOT restamped (no data field); the PREPAID / COLLECT mark in the charge row is stamped only from explicit freight terms; a long org name wraps to a second line that collides with the hub line; the pin Fresa sail image is replaced, not reused; Arial vs Arimo metrics; `tsc --noEmit` crashed (exit 134, OOM) so only vitest + ReadLints were confirmed.

## Decisions: Format-138 pin fidelity - Not accepted

Pin: `rpm_ref_1321` / `fg_hbl_format138_rpm_ref_1321.pdf` (`reports/qa/fresa-multi-format/hbl-format138-1321/`, 595x842x2, vector, black 0.5pt rules, no form_background underlay). Page 1 = 15 xy-only lines + logo IMAGE @359x672 151.21x73 (mid-right, above H 671.5); page 2 is EMPTY (no lines, no text) and stays blank (face pageCount 2, page-2 lines 0 / texts 0, no branding wipes or chrome on page 2). HBL_DRAFT_REPORT_FORMAT_138 (CARTA PORTE) now has its own module (`hblDraftFormat138/`: types, Chrome, BoundChrome, index; no Legal - the pin has none) plus `normalizeHblDraftFormat138BrandingSlots` (wired after Format 137 in `ensureReportBrandingChrome` and the flat `getReportBrandingSlots` lookup; excluded from `defaultFresaFooterSlots`) and measured-PDF hooks cloned from every Format-135/136/137 site in `generateOfficialMeasuredPdf.ts` (vector wiring, NOT an underlay).

Approach: the pin's 15 lines are stroked at 0.5pt black and restroked late (page 0) after the logo / letterhead wipes, with the AGENTE DESPACHANTE label and the BL value restamped. Every pin demo glyph is dropped by position (`isFormat138PinDemoGlyph`, never matching static labels): shipper / consignee / notify stacks, PLMAAJEA BL, DATOS `null`, routing values, cargo row + STC / FREIGHT PREPAID / ALL DESTINATION lines, the whole `Consol Number: CEXP190150` run, TYPE FCL, mid-left FREIGHT PREPAID, the FRESA DEMO DUBAI Delivery Agent stack, bottom acceptance value. Live values stamp only when the record is bound. DATOS DEL TRANPORTISTA stays blank (only an explicit `carrierName` would stamp; `carrier` / `vesselFlight` hold vessel+voyage and are never used; the literal `null` is never stamped). Consol line restamps `Consol Number: {consol|job|ref}` only when a value exists. AGENTE DESPACHANTE stays value-empty.

Org identity: letterhead under the logo = branding slots (company @359,650 size 9 — below AGENTE DESPACHANTE label @662.5 so it does not overprint; hub / TEL / EMAIL @359 on 639 / 628 / 617 size 8; wipe left >= 301, bottom >= 600, above routing H 593.5). The bottom DELIVERY AGENT block (@23 on 87.5 / 76.7 / 66) is stamped in bound chrome only, with the same org company / hub / `TEL: ... EMAIL: ...` (never Fresa). issuer / signatureBy / barcode / footer null; no Printed By. Generate fixes: right-column blanket skip exempted for 138 (CARTA PORTE / AGENTE / DATOS labels), `shouldSkipSampleBrandingGlyph` keeps those three labels, parties stamped in bound chrome (generic stamp + face party bands skipped), logo wipe + company-restamp guard include 138, branding wipes skipped on page 2.

Verification: `npx vitest run src/features/reports/templates/official/hblDraftFormat138Generate.test.ts` -> 1 file passed, 3/3 tests passed (face + normalized chrome + demo/label predicates; LIVE Zayan generate with 2 pages / rules / labels / live values / org under logo AND in Delivery Agent / DATOS blank / page 2 blank; unbound preview leak check). Regression: Format 135 / 136 / 137 generate + brandingChrome tests, 72/72 pass. Writes `GENERATED.pdf` to the QA folder. No pixel diff against the pin and no six-layer harness run, so the code is **not accepted**.

Known gaps: Place of Receipt / Place of Delivery (top) are empty on the pin yet populate from the upstream pol / pod fallbacks; labels render regular weight; bottom Delivery Agent lines are clipped to one line each; container / seal lines under the marks are added from live data (not on the pin); vessel / voyage has no cell on this pin and is not printed; the pin Fresa image is replaced, not reused; `tsc --noEmit` not run (only vitest).

## Decisions: Format-139 pin fidelity - Not accepted

Pin: `rpm_ref_1324` / `fg_hbl_format139_rpm_ref_1324.pdf` (`reports/qa/fresa-multi-format/hbl-format139-1324/`, 595x842x1, vector, black 0.5pt rules (30 lines), no form_background underlay). Logo IMAGE @300x715.86 50x24.14 sits under the BL / Ref chips, left of the Fresa letterhead glyphs (company @398.8,742.4; MUMBAI--1111; INDIA; Phone; support@). The MTO number @662.4 and "FMC Reg No. : null" @649.4 are Fresa identity / literal null: both runs are dropped by position and only the "FMC Reg No. :" label is restamped (value blank). HBL_DRAFT_REPORT_FORMAT_139 (MULTI- MODAL TRANSPORT DOCUMENT) now has its own module (`hblDraftFormat139/`: types, Chrome, BoundChrome, Legal, index) plus `normalizeHblDraftFormat139BrandingSlots` (logo 300,716 50x24; company @360,742; hub / TEL / EMAIL @360 on 730 / 718 / 706; signatureBy `For {org}` @352,66.5; issuer / barcode / footer null; wired after Format 138 in `ensureReportBrandingChrome` and the flat `getReportBrandingSlots` lookup; excluded from `defaultFresaFooterSlots`) and measured-PDF hooks cloned from every Format-136/138 site in `generateOfficialMeasuredPdf.ts` (vector wiring, NOT an underlay): blanket right-column skip exemption, chip-label keep, letterhead filter (y >= 690, wipe left >= 301, bottom max(690, ...)), `isFormat139PinDemoGlyph` face skip (legal / To Obtain Delivery Contact / labels kept), generic party stamp + referenceNo fieldSlot skipped, logo wipe, company-restamp guard, signatureBy For-prefix (bold), stroke grid + BL/Ref restamp after branding. To Obtain Delivery Contact is never stamped.

Test: `hblDraftFormat139Generate.test.ts` 3/3 pass (face + normalized chrome + demo/label predicates; LIVE Zayan generate with 1 page / rules (H 799 chip, H 716.5, H 632.5, V 299.5) / labels / live values / org right of logo / FMC label blank / no null / no Fresa / For Zayan once; unbound preview leak check). Regression: Format 136 / 138 generate tests, 6/6 pass. Writes `GENERATED.pdf` to the QA folder. No pixel diff against the pin and no six-layer harness run, so the code is **not accepted**.

Known gaps: labels render regular weight; the pin Fresa image is replaced, not reused; container seal / marks lines under the container are added from live data (not on the pin); place of acceptance / delivery depend on upstream fields; `tsc --noEmit` did not complete (process crashed), only vitest.
## Decisions: Format-140 pin fidelity - Not accepted

Pin: `rpm_ref_1326` / `fg_hbl_format140_rpm_ref_1326.pdf` (`reports/qa/fresa-multi-format/hbl-format140-1326/`, 595x842x1, vector, 20 black 0.5pt rules + 3 rects (grey CREATED chip + PARTICULARS header + subtitle), no form_background underlay). Logo IMAGE @333x683 209.21x101 mid-right under the BL / CREATED chip; the Fresa letterhead glyphs (MUMBAI--1111 @406,672.4; INDIA; Phone; support@) sit BELOW the logo and above the EMPTY Agent at Destination band (label @605.5 / H 615.5). HBL_DRAFT_REPORT_FORMAT_140 (Combined Transport or Port to Port BILL OF LADING) now has its own module (`hblDraftFormat140/`: types, Chrome (20 pin lines + stroke grid), BoundChrome, Legal, index) plus `normalizeHblDraftFormat140BrandingSlots` (logo 333,683 209x101; company @340,672 size 9; hub / TEL / EMAIL @340 on 660 / 648 / 636; signatureBy null; issuer / barcode / footer null; wired after Format 139 in `ensureReportBrandingChrome` and the flat `getReportBrandingSlots` lookup; excluded from `defaultFresaFooterSlots`) and measured-PDF hooks cloned from every Format-129/139 site in `generateOfficialMeasuredPdf.ts` (vector wiring, NOT an underlay): blanket right-column skip exemption, BL / CREATED chip keep (y >= 785, x >= 300), letterhead filter (y >= 620, wipe left >= 301, bottom max(620, ...)), `isFormat140PinDemoGlyph` face skip (labels, CREATED, particulars header, legal, JURISDICTION, By :, Authorise Signatory kept), generic party stamp + fieldSlot (shipper / consignee / notify / hblNo / referenceNo) skipped, logo wipe, company-restamp guard (company below logo), stroke grid + BL restamp after branding.

Org identity: letterhead under the logo = branding slots (company / hub / TEL / EMAIL). The org under "By :" is bare (no For prefix), stamped in bound chrome @26,62.5 bold after the pin FRESA DEMO glyph is dropped (signatureBy null avoids the generic For-prefix path). Agent at Destination and Notify are never invented (Notify only from explicit notifyLines). No Printed By.

Test: `hblDraftFormat140Generate.test.ts` 3/3 pass (face + normalized chrome + demo/label predicates; LIVE Zayan generate with 1 page / rules (H 804.5, H 721.5, H 640.5, V 298.5 ...) / labels / CREATED / legal / live values / org under logo AND at By / Agent band empty / no Fresa-demo leak; unbound preview leak check). Regression: Format 129 / 136 / 139 generate + brandingChrome tests, 72/72 pass (with 140). Writes `GENERATED.pdf` to the QA folder. Compared by eye with the pin PNG only; no pixel diff and no six-layer harness run, so the code is **not accepted**.

Known gaps: labels render regular weight (pin is bold); the grey CREATED chip text renders dark (pin is white on grey); letterhead is left-aligned at x 340 (pin letterhead is centred under the logo); the pin Fresa image is replaced, not reused; container type is stamped as `1 X {type}` and description as `{pieces} PACKAGES OF {commodity}` from live fields (pin demo layout); seal / marks lines under the container are added from live data; place of issue value stamped at y 109.5 (pin cell is empty); Freight Payable at only from an explicit field; `tsc --noEmit` not run (only vitest + ReadLints).


## Decisions: Format-141 pin fidelity - Not accepted

Pin: `rpm_ref_1327` / `fg_hbl_format141_rpm_ref_1327.pdf` (`reports/qa/fresa-multi-format/hbl-format141-1327/`, 595x842x1, vector, 36 black 0.5pt rules, no form_background underlay). The pin has ONE large logo IMAGE @301x656.21 273x131.79 (Consignee-right cell, under the BL / CREATED chip down to H 651.5); "FRESA DEMO" is baked into that image only, so there are NO letterhead glyphs under the logo. HBL_DRAFT_REPORT_FORMAT_141 now has its own module (`hblDraftFormat141/`: types, Chrome (36 pin lines + stroke grid + logo box), BoundChrome (`isFormat141PinDemoGlyph` + stamps), Legal (dense size-3.6 legal, x >= 298 / y 45-170 kept), index) plus `normalizeHblDraftFormat141BrandingSlots` (logo 301,656 273x132; company null; addressLines []; companyWipes []; headerBand / issuer / signatureBy / barcode / footer null; wired after Format 140 in `ensureReportBrandingChrome` and the flat `getReportBrandingSlots` lookup; excluded from `defaultFresaFooterSlots`). Raw measured-slot defects fixed by the normalizer: logo null, company @353,812 parked on the TITLE band (landed over "Combined Transport"), addressLines on the BL chip labels, invented Printed By.

Measured-PDF hooks cloned from every Format-140 site in `generateOfficialMeasuredPdf.ts` (vector wiring, NOT an underlay): chip / title-band keep (y >= 795), blanket right-column skip exemption, `skipHblPartySamples` exemption, `isFormat141PinDemoGlyph` face skip (BL value, exporter / consignee / notify values, routing rows, cargo row, total, place of issue, For / By FRESA DEMO dropped; labels, CREATED, titles, Agent at Destination, legal, Signed on behalf, (as agents only), Shipped on Board Date and By Authorise Signatory kept), generic party stamp + fieldSlot (shipper / consignee / notify / hblNo / referenceNo) skipped, generic ocean-HBL "By" label drop exempted for x < 298 / y < 160, logo wipe, company-restamp guard, stroke grid + BL restamp after branding. Letterhead address / wipe branches (Format-140 y >= 620 filters) are not cloned: with company null and addressLines [] they never run. Bound chrome stamps BL @372,798.7, exporter / consignee / notify lines (notify only from explicit lines), routing rows, cargo, `ONE(1X{type}) CONTAINER ONLY`, place of issue, originals as `3(THREE)`, and the org bold after "For" @44,110.8 and "By" @37,58.2. Agent at Destination is never stamped.

Test: `hblDraftFormat141Generate.test.ts` 3/3 pass (face + normalized chrome + demo / label / legal predicates; LIVE Zayan generate with 1 page / rules (H 809.5, H 793.5, H 724.5, H 651.5, V 299.5 ...) / labels / CREATED / dense legal / live values / logo paints once / org only at For + By and none on the title band / nothing under the logo / no Fresa-demo leak; unbound preview leak check). Regression: Format 140 generate + brandingChrome tests, 66/66 pass. Writes `GENERATED.pdf` to the QA folder. No pixel diff and no six-layer harness run, so the code is **not accepted**.

Known gaps: labels render regular weight; the pin Fresa image is replaced by the org logo (nothing is drawn when the org has no logo); the measured face carries an invisible stray "By" run @149,121.7 that is not on the pin raster, dropped by position; container type stamped as `1 X {type}` and description as `{pieces} PACKAGES OF {commodity}` from live fields; seal / marks lines under the container number are added from live data; freight terms / payable at / pre-carriage come only from explicit fields; `tsc --noEmit` not run (only vitest).


## Decisions: Format-142 pin fidelity - Not accepted

Pin: `rpm_ref_1339` / `fg_hbl_format142_rpm_ref_1339.pdf` (`reports/qa/fresa-multi-format/hbl-format142-1339/`, 595x842x2, vector page 1 with 27 black 0.5pt rules + logo IMAGE @331x663 207.14x100; page 2 = terms back, outer box 4 rules + form_background IMG @24x35.32 546x771.68, no text). The Fresa letterhead glyphs (FRESA DEMO @360.9,650.2 size 11; MUMBAI @406.5,636.4; INDIA @425.5,624.3; Phone @353.4,612.3; Email @372.9,600.2) sit UNDER the logo and the "MTO REGISTRATION NUMBER: MTO/DGS..." row @314.6,588.1 (Fresa identity) sits under them. HBL_DRAFT_REPORT_FORMAT_142 now has its own module (`hblDraftFormat142/`: types, Chrome (27 + 4 pin lines, `strokeHblDraftFormat142SectionGrid(page, pageIndex)`, logo box, `paintHblDraftFormat142Page2Underlay`), BoundChrome (`isFormat142PinDemoGlyph` + stamps), Legal (Take-in-Charge clip y 130-170, x >= 23, size 7), index) plus `normalizeHblDraftFormat142BrandingSlots` (logo 331,663 207x100; company 340,650 size 11; hub / TEL / EMAIL @340 on 636 / 624 / 612 size 9; companyWipes = company + address lines; signatureBy 304,76.5 size 8; issuer / barcode / footer null; wired after Format 141 in `ensureReportBrandingChrome` and the flat `getReportBrandingSlots` lookup; excluded from `defaultFresaFooterSlots`).

Measured-PDF hooks cloned from the Format-139 / 140 / 141 sites in `generateOfficialMeasuredPdf.ts` (vector wiring, NOT a page-1 underlay): chip / title keep (x >= 300, y >= 765), blanket right-column skip exemption, `skipHblPartySamples` exemption, `isFormat142PinDemoGlyph` face skip (letterhead x >= 300 y 595-655 size >= 9; MTO row y ~588; BL / shipper / consignee / notify / routing / cargo / freight-prepaid / SOB date / freight-row values; For FRESA), hub / TEL / EMAIL letterhead lines (x >= 301, wipe bottom >= 595), `For {org}` via signatureBy (isFmt142Sig), generic party stamp exemption, field-slot skip (hblNo / referenceNo / shipper / consignee / notify), bound chrome, logo wipe, company-restamp skip (company sits below the logo), post-branding `strokeHblDraftFormat142SectionGrid` + `stampHblDraftFormat142BlValue`. Page 2: branding wipes / chrome skipped; pin page-2 PNG (`src/features/reports/qa/fresa-references/png/fg_hbl_format142_rpm_ref_1339-2.png`, copied from the QA dump) painted full-bleed UNDER the face, outer box restroked on top. The face stores each Take-in-Charge run cut at 120 glyphs, so the 4 legal lines are skipped in the face loop and restamped verbatim from the pin (same approach as Format 137).

Test: `hblDraftFormat142Generate.test.ts` 3/3 pass (face 595x842x2 + normalized chrome + demo / label / legal predicates; LIVE Zayan generate with 2 pages, page-1 rules, titles / labels / full legal, live BL / Ref / parties / routing / cargo / issue, Zayan letterhead under the logo + `For Zayan Logistics`, MTO band empty, no Fresa / 4G / AL NASER / PLMAAJEA / MTO/DGS / Printed By, page 2 has 0 text + 1 painted raster + outer box; unbound preview leak check). Regression: Format 136 / 138 / 139 / 140 / 141 generate tests still pass (15/15). Output: `reports/qa/fresa-multi-format/hbl-format142-1339/GENERATED.pdf` (+ `GENERATED-1.png` / `GENERATED-2.png`).

Known gaps: not accepted, no sign-off, no raster diff run; labels render regular weight (pin letterhead is centred under the logo, ours is left-aligned at x 340); the pin Fresa image is replaced by the org logo (nothing painted when the org has none); page 2 is the pin raster at 150 dpi (~2.5 MB PNG, makes generated PDFs ~2.3 MB) rather than the original embedded image; Freight Payable at (pin CHENNAI), Freight Amount, Pre-Carriage / Place + Date of Receipt / Date of Delivery, Net Weight, Shipped On Board Date and the "ALL DESTINATION CHARGES..." note are stamped only when the record carries those fields (the record / `OfficialFaceData` has no freight-payable-at, net-weight or SOB-date field today, so those cells stay blank - Phase 5 data-model gap, same as 136 / 139 / 141); the freight-prepaid block @194,397.4 and mid @23,199.5 both print from the single explicit incoterm / prepaid mark; `tsc --noEmit` reports pre-existing errors elsewhere in the repo but none in the Format-142 files.


## Decisions: Format-149 pin fidelity - Not accepted

Pin: `rpm_ref_1365` / `fg_hbl_format149_rpm_ref_1365.pdf` (`reports/qa/fresa-multi-format/hbl-format149-1365/`, 595x842x2, vector page 1 with 19 black 0.5pt rules + outer box + logo IMAGE @301x638 272x131; page 2 empty stub). BILL OF LADING FOR MULTIMODAL TRANSPORTATION/COMBINED TRANSPORTATION + DRAFT; BL / MTD No. chip; logo-only mid-right (no under-logo letterhead); Shipper / Consignee / Notify; Place of Receipt/Delivery + Modes/Route empty on pin; POL / Vessel / POD / Final Place; PARTICULARS header; cargo; Destination Agent filled; For {org} + Authorised Signatory; Taken-in-charge mid-right legal + footnotes. Raw slots: logo null, company on TITLE, invented Printed By. Module `hblDraftFormat149/` + `normalizeHblDraftFormat149BrandingSlots` (logo only). Org in Destination Agent + For {org} only. Place of receipt/delivery/final mirror POL/POD like the pin. Modes/Route never invented. `hblDemoLeftover` SAID TO CONTAIN keep for PARTICULARS header + Taken-in-charge opener. Optional `freightTermsNote` wired through catalogue face data.

Test: `hblDraftFormat149Generate.test.ts` 3/3 pass (face 595x842x2 + logo-only chrome; LIVE Zayan 2 pages, pin rules H 822/771.5/703.5/633.5/507.5/203.5 + V 299.5, titles/DRAFT/labels/PARTICULARS/Taken-in-charge/footnotes kept, live BL/parties/routing/cargo/originals/issue, Zayan once in Destination Agent + For Zayan, no 4G/AL NASER/PLMAAJEA/FRESA/Printed By; unbound leak check). Output: `GENERATED.pdf`. Known gaps: not accepted; Arial vs Helvetica; destination-charges note only when explicit; page 2 empty stub. Not accepted.

## Decisions: Format-148 pin fidelity - Not accepted

Pin: `rpm_ref_1361` / `fg_hbl_format148_rpm_ref_1361.pdf` (`reports/qa/fresa-multi-format/hbl-format148-1361/`, 595x842x1, vector 23 black 0.5pt rules + logo IMAGE @381x737 112x54). Combined Transport or Port to Port / BILL OF LADING / Not Negotiable; BL No. + DRAFT; letterhead under logo; SHIPPER/CONSIGNEE/NOTIFY; mid-right RECEIVED legal; Agent at Destination (filled); Vessel/Originals/POL/POD/Freight Payable/Status/Type; cargo particulars; totals + issue + SOB; Signed on Behalf + By org + By Authorise Signatory; bottom fine print. Raw slots: company on agent row, messy addressLines, signatureBy on FRESA By, invented Printed By. Module `hblDraftFormat148/` + `normalizeHblDraftFormat148BrandingSlots` (logo + letterhead @340,728 / 717/706/695; signatureBy null). Org under logo AND in Agent at Destination AND under By. RECEIVED legal kept before companyInTopRight skip.

Test: `hblDraftFormat148Generate.test.ts` 3/3 pass (face 595x842x1 + letterhead chrome; LIVE Zayan, pin rules H 804.5/725.5/618.5/520.5/169 + V 298.5, titles/DRAFT/labels/RECEIVED/fine print kept, live BL/parties/routing/cargo/totals/SOB/issue, Zayan under logo + Agent + By, no 4G/AL NASER/PLMAAJEA/FRESA/MUMBAI/Printed By; unbound leak check). Output: `GENERATED.pdf`. Known gaps: not accepted; Arial vs Helvetica; destination-charges note only when explicit. Not accepted.

## Decisions: Format-147 pin fidelity - Not accepted

Pin: `rpm_ref_1359` / `fg_hbl_format147_rpm_ref_1359.pdf` (`reports/qa/fresa-multi-format/hbl-format147-1359/`, 595x842x2, vector page 1 with 33 black 0.5pt rules + logo IMAGE @310x700 253x122; page 2 container annex with 16 rules). OCEAN BILL OF LADING + DRAFT; BOOKING NO. / BILL OF LADING NO. chips; PARTY TO CONTACT FOR CARGO RELEASE (measured company); SHIPPER/CONSIGNEE/NOTIFY; routing INITIAL/PLACE OF RECEIPT/VESSEL/VOY/POL/POD/FINAL DEST/PREPAID AT/PAYABLE AT; cargo particulars; FCL/SOB/FREIGHT PREPAID; freight table; legal + originals + issue + Stamp; declaration boxes; page-2 annex. Raw slots: logo null, company on agent row, invented Printed By. Module `hblDraftFormat147/` + `normalizeHblDraftFormat147BrandingSlots` (logo only). Org in PARTY TO CONTACT only. Place of receipt / Final destination mirror POL/POD like the pin. Page-2 annex restamped in the page loop (branding skipped on page 2; logo-box keep before overlaps so annex GROSS/NET headers survive). Optional `netWeight` / `loadType` / `shippedOnBoardDate` / `freightPayableAt` / `sealNo` wired through catalogue face data.

Test: `hblDraftFormat147Generate.test.ts` 3/3 pass (face 595x842x2 + logo-only chrome; LIVE Zayan 2 pages, pin rules H 821.5/750.5/608.5/523.5/213.5 + V 299.5, DRAFT + labels + legal + NET WEIGHT + Stamp kept, live booking/BL/parties/routing/cargo/SOB/payable/originals/issue, Zayan once in PARTY TO CONTACT, page-2 annex live container/bags/weights + headers, no 4G/AL NASER/PLMAAJEA/FRESA/Printed By; unbound leak check). Output: `GENERATED.pdf`. Known gaps: not accepted; Arial vs Helvetica; destination-charges note only when explicit. Not accepted.

## Decisions: Format-146 pin fidelity - Not accepted

Pin: `rpm_ref_1358` / `fg_hbl_format146_rpm_ref_1358.pdf` (`reports/qa/fresa-multi-format/hbl-format146-1358/`, 595x842x1, vector 24 black 0.5pt rules + logo IMAGE @301x735 274x87). FIATA Multimodal FBL: Consigner / Consigned to order of / Notify address; BL above logo; mid-right agent under H 734.5; Place of receipt/Ocean vessel/POL/POD/Place of delivery filled on pin; cargo Marks|Packages|Description|Gross|Measurement; declaration boxes; FIATA legal; bottom Freight/payable/ISSUE/Insurance/Original FBL's; Stamp and signature empty; For delivery apply-to EMPTY. Raw slots: logo null, company on agent row, invented Printed By. Module `hblDraftFormat146/` + logo-only normalizer. Org mid-right agent only. Test pending. Not accepted.

## Decisions: Format-146 pin fidelity - Not accepted

Pin: `rpm_ref_1358` / `fg_hbl_format146_rpm_ref_1358.pdf` (`reports/qa/fresa-multi-format/hbl-format146-1358/`, 595x842x1, vector 24 black 0.5pt rules + logo IMAGE @301x735 274x87). FIATA Multimodal Transport Bill of Lading: Consigner / Consigned to order of / Notify address; BL number above logo; mid-right agent under H 734.5; routing Place of receipt / Ocean vessel / POL / POD / Place of delivery; cargo Marks|Packages|Description|Gross|Measurement; declaration boxes; FIATA legal; Freight payable / PLACE AND DATE OF ISSUE / Original FBL's; Stamp and signature empty; For delivery apply-to EMPTY. Raw slots: logo null, company on agent row, invented Printed By. Module `hblDraftFormat146/` + logo-only normalizer. Org mid-right only. Test: `hblDraftFormat146Generate.test.ts` 3/3 pass (face 595x842x1 + logo-only chrome; LIVE Zayan, pin rules H 734.5/663.5/513.5/295.5 + V 300.5, labels + FIATA legal + empty For delivery kept, live BL/parties/routing/cargo, Zayan once mid-right, no 4G/AL NASER/PLMAAJEA/FRESA/Printed By; unbound leak check). Output: `GENERATED.pdf`. Known gaps: not accepted; Freight Payable / NET WT only from explicit fields; Place of receipt/delivery mirror POL/POD like the pin sample; Arial vs Helvetica. Not accepted.

## Decisions: Format-145 pin fidelity - Not accepted

Pin: `rpm_ref_1354` / `fg_hbl_format145_rpm_ref_1354.pdf` (`reports/qa/fresa-multi-format/hbl-format145-1354/`, 595x842x1, vector 28 black 0.5pt rules + logo IMAGE @304x657 263x127). BILL OF LADING + DRAFT + NOT NEGOTIABLE; Bill of Lading No.: chip; logo-only above AGENT DETAILS; SHIPPER/CONSIGNEE/NOTIFY PARTY; routing Place Receipt/POL/Payable + Vessel/POD/Place Delivery/No. of BL; cargo Container|Marks|STC|Gross|Measurement; NOTE + LAW AND JURISDICTION left; RECEIVED legal right; Signature on behalf of the carrier + By: (no org). Raw slots: logo null, company on AGENT DETAILS row, invented Printed By. Module `hblDraftFormat145/` + `normalizeHblDraftFormat145BrandingSlots` (logo only). Hooks mirrored from 144. Org in AGENT DETAILS only; By: blank. Place of Receipt/Delivery ignore pol/pod aliases.

Test: `hblDraftFormat145Generate.test.ts` 3/3 pass (face 595x842x1 + logo-only chrome; LIVE Zayan 1 page, pin rules H 822/801.5/786.5/724.5/656.5/560.5/505.5/486.5/184.5 + V 299.5, DRAFT + labels + legal + By: kept, live BL/parties/routing/cargo, Zayan once in AGENT DETAILS, no 4G/AL NASER/PLMAAJEA/FRESA/Printed By; unbound leak check). Output: `GENERATED.pdf`. Known gaps: not accepted; Freight Payable / Place Receipt/Delivery / Excess note stamped only from explicit fields; Arial vs Helvetica. Not accepted.

## Decisions: Format-144 pin fidelity - Not accepted

Pin: `rpm_ref_1353` / `fg_hbl_format144_rpm_ref_1353.pdf` (`reports/qa/fresa-multi-format/hbl-format144-1353/`, 595x842x2, vector page 1 with 20 black 0.5pt rules + logo IMAGE @312x662 246.5x119; page 2 empty stub). Not a minor 143 variant — centered BILL OF LADING title, B/L chip, logo-only (no under-logo letterhead), Delivery Agent's Address cell, 4-col routing (Place Receipt / POL / POD / Place Delivery + Vessel / Terms / Originals / Payable), cargo Marks|Description|Gross|Measurement, right status stack, SHIPPERS LOAD left + right-column legal, Signed As Carrier {ORG} / By: / As Agents. Raw measured slots: logo null, company parked on delivery-agent row, invented Printed By. Module `hblDraftFormat144/` (types, Chrome 20 lines + logo box, BoundChrome demo predicate + stamps, Legal keep, index) + `normalizeHblDraftFormat144BrandingSlots` (logo only; company/address/signatureBy/footer null). Hooks mirrored from 141/143 in `generateOfficialMeasuredPdf.ts` (title/B/L keep, right-column skip exemption, party-sample + party-stamp + field-slot skip, face demo skip, page-2 branding skip, logo wipe, bound chrome, post-branding grid + BL restamp). Org in Delivery Agent cell + `Signed As Carrier {org}` from bound chrome only. Place of Receipt / Delivery ignore pol/pod aliases. No DRAFT on this pin.

Test: `hblDraftFormat144Generate.test.ts` 3/3 pass (face 595x842x2 + normalized logo-only chrome; LIVE Zayan generate 2 pages, pin rules H 797 / 781.5 / 721.5 / 661.5 / 564.5 / 508.5 / 489.5 / 209.5 and V 299.5, labels + legal + By:/As Agents kept, live BL / parties / routing / cargo / originals / issue, Zayan in delivery agent AND Signed As Carrier, no 4G / AL NASER / PLMAAJEA / FRESA / Printed By; unbound preview leak check). Output: `GENERATED.pdf`. Known gaps: not accepted; Terms of Shipment / Freight Payable / SOB / NET WT / SEA stamped only from explicit fields; FCL derived when a container is present; catalogue measurement→CBM; Arial vs Helvetica. Not accepted.

## Decisions: Format-143 pin fidelity - Not accepted

Pin: `rpm_ref_1341` / `fg_hbl_format143_rpm_ref_1341.pdf` (`reports/qa/fresa-multi-format/hbl-format143-1341/`, 595x842x1, vector page 1 with 32 black 0.5pt rules + logo IMAGE @324x692 223.71x108, no form_background). The raw measured slots have `logo: null` (CRITICAL) - the normalizer sets the pin logo box. HBL_DRAFT_REPORT_FORMAT_143 now has its own module (`hblDraftFormat143/`: types, Chrome (32 pin lines, `strokeHblDraftFormat143SectionGrid`, logo box, letterhead baselines/floor), BoundChrome (`isFormat143PinDemoGlyph` + stamps, BL value, delivery-agent org stack, org under For and on behalf of, DRAFT keep/restore), Legal (RECEIVED left clip, predicate only - face runs are < 120 glyphs so the legal stays a pin glyph), index) plus `normalizeHblDraftFormat143BrandingSlots` (logo 324,692 224x108; company 340,679 size 11; hub / TEL / EMAIL @340 on 664 / 652 / 640; wipes x >= 301, bottom >= 585; `signatureBy` null because the pin org under "For and on behalf of" is a bare name and is stamped in bound chrome @304,66.9; issuer / barcode / footer null; no Printed By). Wired after 142 in `getReportBrandingSlots`, `ensureReportBrandingChrome` and the default-footer exemption list.

Measured-PDF hooks cloned from the Format-142 / 140 sites in `generateOfficialMeasuredPdf.ts`: BL label keep (x >= 300, y >= 800), blanket right-column skip exemption, `skipHblPartySamples` exemption, `isFormat143PinDemoGlyph` face skip, hub / TEL / EMAIL letterhead (x >= 301, y >= 585), logo wipe, company-restamp skip, generic party stamp exemption, field-slot skip (hblNo @92,72.6 sits on the RECEIVED legal; shipper / consignee / notify / referenceNo), bound chrome, post-branding `strokeHblDraftFormat143SectionGrid` + `stampHblDraftFormat143BlValue`. The Fresa Dubai delivery-agent stack (@562.5 / @553.1 / @543.8) is dropped by position and the org (company / hub / TEL EMAIL) is stamped in that cell from bound chrome only, so branding wipes never paint into the delivery cell.

Test: `hblDraftFormat143Generate.test.ts` 3/3 pass (face 595x842x1 + normalized chrome incl. logo from null + demo / label / legal predicates; LIVE Zayan generate, 1 page, pin rules H 800.5 / 716.5 / 632.5 / 584.5 / 214.5 and V 299.5 / 150.5 / 298.5, labels + DRAFT + For and on behalf of + As Carrier / As Agent + RECEIVED legal kept, live BL / parties / routing / cargo / issue / originals, Zayan under the logo AND in the delivery agent cell AND as the signature, no 4G / AL NASER / PLMAAJEA / FRESA DEMO / fresatechnologies / Printed By; unbound preview leak check). Regression: Format 140 / 141 / 142 generate tests still pass (9/9). Output: `reports/qa/fresa-multi-format/hbl-format143-1341/GENERATED.pdf` + `GENERATED-1.png`.

Follow-up (pin match): freight-table `Collect` @452,178.2 was eaten by the shared `^COLLECT$` hblDemoLeftover when bound — added `isFormat143FreightCollectHeader` keep (same pattern as 66/128/137). Place of Receipt / Place of Delivery no longer mirror catalogue `pol`/`pod` aliases (pin cells stay empty unless the record carries a distinct value). Vitest asserts Collect + Payble At labels and empty receipt/delivery cells.

Known gaps: not accepted, no sign-off, no raster diff run; letterhead is left-aligned at x 340 and the generic company stamp renders bold (pin letterhead is centred, regular weight); the pin Fresa image is replaced by the org logo (nothing painted when the org has none); SHIPPED ON BOARD date, Net Weight, Freight Payable at, Final Destination, Pre-Carriage / Place of Receipt / Delivery are stamped only when the record carries those fields (the record / `OfficialFaceData` has no SOB-date, net-weight or payable-at field today, so they stay blank - Phase 5 data-model gap, same as 136 / 139 / 141 / 142); "ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT" note, FCL load-type mark and "Total in words" are only stamped from explicit values (`containersInWords` is used; otherwise derived as `ONE(1X<type>) CONTAINER ONLY` from the container list + type); `tsc --noEmit` reports pre-existing errors elsewhere in the repo (and the same `purpose: 'preview'` type error in the new test as the 142 test) but none in the Format-143 module files.