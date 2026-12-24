# Accounts reports: audit and status

Air Freight and Sea Freight are not covered here and were not changed.

| | Codes |
|---|---|
| Accounts report codes | 306 |
| Repaired (new Accounts renderer) | 219 |
| Pending: has a Fresa reference PDF | 1 |
| Connected to the KingFisher layout (no Fresa reference PDF) | 10 |
| Pending: no Fresa reference PDF | 76 |

The first audit counted 298 codes from the report registry. Eight more invoices are listed only by the dashboard's invoice section; seven of them are now repaired and `SUMMARY_INVOICE_RPM_REF_202` is not.

The Accounts Formats section lists 29 formats, all with a Fresa reference. Another 62 finance variants and Credit Note formats 2 to 10 are no longer listed. Details: [ACCOUNTS_FORMATS_91_AUDIT.md](ACCOUNTS_FORMATS_91_AUDIT.md).

## How it works

- `tools/reports/accounts/build-faces.mjs` then `build-finance-faces.mjs` read the Fresa PDFs and write one layout file per design into `src/features/reports/accounts/faces/`. Run them in that order: the first rewrites the route list and the second adds the finance codes.
- `accountsFaceRoutes.json` lists the codes that use the new renderer. Every other code keeps its earlier renderer. Remove a code from the list to put it back on the old one.
- Checks: `src/features/reports/accounts/__tests__/`, eleven data cases per design.
- `tools/reports/accounts/invoice-specs.mjs` holds the per-design instructions for the invoices the general reading rules cannot handle alone.

## Known gaps

- Tanzania invoice: the receipt verification code, date, link and QR print blank. Only the tax authority can issue them, and the app does not store them.
- QR and IRN codes on the Indian and Saudi invoices are not printed: the app has no such data.
- Customer ID, credit terms, shipment number, district, city and postal code stay blank where the record does not hold them as separate fields.
- Saudi invoice: the discount line has no live value, and the address prints on one line under Street Name.
- Three formats list the customer's other unpaid invoices (Simple Invoice India with O/S, Simple Invoice with O/S, Simple Invoice VAT). They load these when the report is generated, and show an error if that fails.
- Arabic text prints in regular weight: the project has no bold Arabic font.

## Final invoice migration

All tests here use made-up records. "Normal" and "Stress" mean the automatic checks passed (every value printed, no overlap, nothing outside its cell or the page, totals agree); the pictures were also looked at. Pictures, Fresa on the left: `docs/reports/accounts-evidence/`.

| Format | Code | Reference | Renderer | Visual | Data | Normal | Stress | Multi-page | Status |
|---|---|---|---|---|---|---|---|---|---|
| Land Freight Transportation Invoice | `LAND_FREIGHT_TRANSPORTATION_INVOICE_RPM_REF_525` | yes | Accounts | matches, see notes | pass | pass | pass | pass, 3 pages | PASS |
| Simple Invoice | `SIMPLE_INVOICE_RPM_REF_325` | yes | Accounts | matches, see notes | pass | pass | pass | pass, 3 pages | PASS |
| Standard Invoice | `STANDARD_INVOICE_RPM_REF_79` | yes | Accounts | matches, see notes | pass | pass | pass | pass, 3 pages | PASS |
| Standard Invoice FCY | `STANDARD_INVOICE_FCY_RPM_REF_486` | yes | Accounts | matches, see notes | pass | pass | pass | pass, 3 pages | PASS |
| Standard Invoice Kampala | `STANDARD_INVOICE_KAMPALA_RPM_REF_879` | yes | Accounts | matches, see notes | pass | pass | pass | pass, 3 pages | PASS |
| Standard Invoice USA | `STANDARD_INVOICEUSA_RPM_REF_412` | yes | Accounts | matches, see notes | pass | pass | pass | pass, 2 pages | PASS |
| Warehouse Invoice | `WAREHOUSE_INVOICE_RPM_REF_201` | yes | Accounts | matches, see notes | pass | pass | pass | pass, 3 pages | PASS |
| Warehouse Invoice India | `LEFTOVER_WAREHOUSE_INVOICE_INDIA_FORMAT` | yes | Accounts | matches, see notes | pass | pass | pass | pass, 7 pages | PASS |

Notes:

- Column widths and the space between blocks move with the content, so they are not identical to the sample.
- Land Freight: Unit Type, DN-REF and Agreed Terms/Days stay blank because the record does not hold them. The total row shows the tax and grand totals but not the sum of the unit rates.
- Standard Invoice 79: the first sheet of the sample is blank and the invoice is on the second. The rubber stamp on the sample is not printed.
- Standard Invoice FCY prints the tax as a bold last charge line, as the sample does.
- Warehouse Invoice India uses the same Fresa design as `WAREHOUSE_INVOICE_INDIA_FORMAT_RPM_REF_1109`.
- "AWB / HBL / CONTR NO" now prints the house bill and container. It printed the master bill before, which also affected `INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA`.

### Commercial Extras

`CREDIT_NOTE_REPORT_FORMAT_1` to `_10`. Fresa publishes no credit note sample, so there is no visual comparison to pass. On 2026-12-23 the KingFisher credit note layout, the one the Credit Note page uses, was chosen for all ten, and they are connected to it. All ten print the same page.

| Codes | Reference | Renderer | Visual | Data | Normal | Stress | Multi-page | Status |
|---|---|---|---|---|---|---|---|---|
| `CREDIT_NOTE_REPORT_FORMAT_1` to `_10` | none | KingFisher credit note | no Fresa sample; reviewed by eye | pass | pass (all ten) | pass (one code) | pass (one code) | CONNECTED: KingFisher layout |

- `generateCreditNoteReportFormatPdf.ts` draws the note. `loadCreditNoteReportRecord.ts` loads it with its customer, job and company.
- The Generate panel lists credit notes to choose from and will not generate until one is chosen. The list follows the open job or customer.
- Line amounts now print before tax, so they add up to the subtotal. This also applies to the Credit Note page's PDF.
- Long names, addresses, descriptions and remarks now print in full. The layout is shared, so this also applies to debit notes.
- The pictures of the old output are in `accounts-evidence/credit-notes/`.

## Families

| Family | Repaired | Pending, has reference | Pending, no reference |
|---|---|---|---|
| commercial: credit note | 10 (KingFisher layout) | 0 | 0 |
| commercial: debit note | 2 | 0 | 10 |
| commercial: invoice | 166 | 1 | 1 |
| commercial: other | 0 | 0 | 2 |
| commercial: proforma | 19 | 0 | 0 |
| commercial: purchase inv | 2 | 0 | 0 |
| finance: aging | 3 | 0 | 0 |
| finance: invoice | 0 | 0 | 1 |
| finance: ledger | 3 | 0 | 0 |
| finance: other | 1 (workbook reference) | 0 | 0 |
| finance: payment | 4 | 0 | 7 |
| finance: pnl | 3 | 0 | 12 |
| finance: receipt | 2 | 0 | 0 |
| finance: statement/outstanding | 6 | 0 | 23 |
| finance: trial | 6 | 0 | 10 |
| finance: voucher | 2 | 0 | 10 |

## Every code

"Earlier renderer" is the path the code used before this work, and still uses while pending.

| Code | Family | Earlier renderer | Reference PDF | Status |
|---|---|---|---|---|
| CREDIT_NOTE_REPORT_FORMAT_1 | credit note | KingFisher (was json-html-screenshot) | - | Connected: KingFisher layout |
| CREDIT_NOTE_REPORT_FORMAT_10 | credit note | KingFisher (was json-html-screenshot) | - | Connected: KingFisher layout |
| CREDIT_NOTE_REPORT_FORMAT_2 | credit note | KingFisher (was json-html-screenshot) | - | Connected: KingFisher layout |
| CREDIT_NOTE_REPORT_FORMAT_3 | credit note | KingFisher (was json-html-screenshot) | - | Connected: KingFisher layout |
| CREDIT_NOTE_REPORT_FORMAT_4 | credit note | KingFisher (was json-html-screenshot) | - | Connected: KingFisher layout |
| CREDIT_NOTE_REPORT_FORMAT_5 | credit note | KingFisher (was json-html-screenshot) | - | Connected: KingFisher layout |
| CREDIT_NOTE_REPORT_FORMAT_6 | credit note | KingFisher (was json-html-screenshot) | - | Connected: KingFisher layout |
| CREDIT_NOTE_REPORT_FORMAT_7 | credit note | KingFisher (was json-html-screenshot) | - | Connected: KingFisher layout |
| CREDIT_NOTE_REPORT_FORMAT_8 | credit note | KingFisher (was json-html-screenshot) | - | Connected: KingFisher layout |
| CREDIT_NOTE_REPORT_FORMAT_9 | credit note | KingFisher (was json-html-screenshot) | - | Connected: KingFisher layout |
| DEBIT_NOTE_REPORT_FORMAT_1 | debit note | dedicated | - | Repaired: KingFisher layout, prints the chosen debit note (no Fresa reference PDF) |
| DEBIT_NOTE_REPORT_FORMAT_10 | debit note | dedicated | - | Pending: no Fresa reference PDF |
| DEBIT_NOTE_REPORT_FORMAT_2 | debit note | dedicated | - | Pending: no Fresa reference PDF |
| DEBIT_NOTE_REPORT_FORMAT_3 | debit note | dedicated | - | Pending: no Fresa reference PDF |
| DEBIT_NOTE_REPORT_FORMAT_4 | debit note | dedicated | - | Pending: no Fresa reference PDF |
| DEBIT_NOTE_REPORT_FORMAT_5 | debit note | dedicated | - | Pending: no Fresa reference PDF |
| DEBIT_NOTE_REPORT_FORMAT_6 | debit note | dedicated | - | Pending: no Fresa reference PDF |
| DEBIT_NOTE_REPORT_FORMAT_7 | debit note | dedicated | - | Pending: no Fresa reference PDF |
| DEBIT_NOTE_REPORT_FORMAT_8 | debit note | dedicated | - | Pending: no Fresa reference PDF |
| DEBIT_NOTE_REPORT_FORMAT_9 | debit note | dedicated | - | Pending: no Fresa reference PDF |
| INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM | debit note | measured | invoice-report-format-19-debit-note-vietnam.pdf | Repaired |
| LEFTOVER_OVERSEAS_DEBIT_NOTE_EXPORT_INVOICE_JASPER_FORMAT2 | debit note | measured | fg_overseas_debit_note_format2_rpm_ref_1343.pdf | Repaired |
| INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE | invoice | measured | invoice-report-format-10-standard-invoice.pdf | Repaired |
| INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND | invoice | measured | invoice-report-format-11-standard-invoice-land.pdf | Repaired |
| INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED | invoice | measured | invoice-report-format-12-standard-invoice-preprinted.pdf | Repaired |
| INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA | invoice | measured | invoice-report-format-13-standard-invoice-usa.pdf | Repaired |
| INVOICE_REPORT_FORMAT_14_INVOICE | invoice | measured | invoice-report-format-14-invoice.pdf | Repaired |
| INVOICE_REPORT_FORMAT_15_INVOICE_FCY | invoice | measured | invoice-report-format-15-invoice-fcy.pdf | Repaired |
| INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED | invoice | measured | invoice-report-format-16-standard-tax-invoice-preprinted.pdf | Repaired |
| INVOICE_REPORT_FORMAT_17_INVOICE_JASPER | invoice | measured | invoice-report-format-17-invoice-jasper.pdf | Repaired |
| INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE | invoice | measured | invoice-report-format-18-land-freight-transportation-invoice.pdf | Repaired |
| INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA | invoice | reference-form | invoice-report-format-1-tax-invoice-india.pdf | Repaired |
| INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA | invoice | measured | invoice-report-format-20-tax-invoice-india.pdf | Repaired |
| INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE | invoice | measured | invoice-report-format-21-warehouse-invoice.pdf | Repaired |
| INVOICE_REPORT_FORMAT_22 | invoice | measured | fg_standard_tax_invoice_format22_rpm_ref_1425.pdf | Repaired |
| INVOICE_REPORT_FORMAT_23 | invoice | measured | purchase-invoice-report-format-1.pdf | Repaired |
| INVOICE_REPORT_FORMAT_24 | invoice | measured | fg_simple_invoice_rpm_ref_861.pdf | Repaired |
| INVOICE_REPORT_FORMAT_25 | invoice | measured | fg_simple_invoice_india_rpm_ref_862.pdf | Repaired |
| INVOICE_REPORT_FORMAT_26 | invoice | measured | fg_simple_invoice_rpm_ref_861.pdf | Repaired |
| INVOICE_REPORT_FORMAT_27 | invoice | measured | fg_standard_invoice_tanzania_rpm_ref_1431.pdf | Repaired |
| INVOICE_REPORT_FORMAT_28 | invoice | measured | fg_invoice_singapore_rpm_ref_1069.pdf | Repaired |
| INVOICE_REPORT_FORMAT_29 | invoice | measured | invoice-report-format-18-land-freight-transportation-invoice.pdf | Repaired |
| INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA | invoice | measured | invoice-report-format-2-tax-invoice-india.pdf | Repaired |
| INVOICE_REPORT_FORMAT_30 | invoice | measured | fg_overseas_debit_note_format2_rpm_ref_1343.pdf | Repaired |
| INVOICE_REPORT_FORMAT_34 | invoice | measured | fg_standard_invoice_arabic_rpm_ref_464.pdf | Repaired |
| INVOICE_REPORT_FORMAT_35 | invoice | measured | fg_standard_invoice_arabic_format1_rpm_ref_939.pdf | Repaired |
| INVOICE_REPORT_FORMAT_36 | invoice | measured | fg_standard_invoice_arabic_format1_rpm_ref_941.pdf | Repaired |
| INVOICE_REPORT_FORMAT_37 | invoice | measured | fg_standard_invoice_arabic_oman_rpm_ref_747.pdf | Repaired |
| INVOICE_REPORT_FORMAT_38 | invoice | measured | fg_standard_invoice_arabic_format2_rpm_ref_1171.pdf | Repaired |
| INVOICE_REPORT_FORMAT_39 | invoice | measured | fg_standard_invoice_arabic_format3_rpm_ref_1183.pdf | Repaired |
| INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE | invoice | measured | invoice-report-format-3-summary-invoice.pdf | Repaired |
| INVOICE_REPORT_FORMAT_40 | invoice | measured | fg_standard_invoice_arabic_format4_rpm_ref_1215.pdf | Repaired |
| INVOICE_REPORT_FORMAT_41 | invoice | measured | fg_standard_invoice_arabic_format5_rpm_ref_1385.pdf | Repaired |
| INVOICE_REPORT_FORMAT_42 | invoice | measured | fg_standard_invoice_arabic_format7_rpm_ref_1400.pdf | Repaired |
| INVOICE_REPORT_FORMAT_43 | invoice | measured | fg_standard_courier_invoice_rpm_ref_773.pdf | Repaired |
| INVOICE_REPORT_FORMAT_44 | invoice | measured | fg_standard_invoice_fcy_rpm_ref_1029.pdf | Repaired |
| INVOICE_REPORT_FORMAT_45 | invoice | measured | invoice-report-format-15-invoice-fcy.pdf | Repaired |
| INVOICE_REPORT_FORMAT_46 | invoice | measured | fg_standard_invoice_fcy_rpm_ref_1029.pdf | Repaired |
| INVOICE_REPORT_FORMAT_47 | invoice | measured | fg_standard_invoice_rpm_ref_217.pdf | Repaired |
| INVOICE_REPORT_FORMAT_48 | invoice | measured | invoice-report-format-9-standard-invoice-usa.pdf | Repaired |
| INVOICE_REPORT_FORMAT_49 | invoice | measured | fg_standard_tax_invoice_format16_cum_an_rpm_ref_1186.pdf | Repaired |
| INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE | invoice | measured | invoice-report-format-4-standard-tax-invoice.pdf | Repaired |
| INVOICE_REPORT_FORMAT_50 | invoice | measured | fg_tax_invoice_malaysia_rpm_ref_736.pdf | Repaired |
| INVOICE_REPORT_FORMAT_51 | invoice | measured | fg_simple_invoice_usa_rpm_ref_1274.pdf | Repaired |
| INVOICE_REPORT_FORMAT_52 | invoice | measured | invoice-report-format-4-standard-tax-invoice.pdf | Repaired |
| INVOICE_REPORT_FORMAT_53 | invoice | measured | invoice-report-format-3-summary-invoice.pdf | Repaired |
| INVOICE_REPORT_FORMAT_54 | invoice | measured | invoice-report-format-1-tax-invoice-india.pdf | Repaired |
| INVOICE_REPORT_FORMAT_55 | invoice | measured | fg_tax_invoice_india_format1_rpm_ref_796.pdf | Repaired |
| INVOICE_REPORT_FORMAT_56 | invoice | measured | fg_tax_invoice_india_rpm_ref_237.pdf | Repaired |
| INVOICE_REPORT_FORMAT_57 | invoice | measured | fg_tax_invoice_india_format1_rpm_ref_796.pdf | Repaired |
| INVOICE_REPORT_FORMAT_58 | invoice | measured | fg_tax_invoice_india_format1_rpm_ref_796.pdf | Repaired |
| INVOICE_REPORT_FORMAT_59 | invoice | measured | fg_tax_invoice_india_format2_rpm_ref_911.pdf | Repaired |
| INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA | invoice | measured | invoice-report-format-5-tax-invoice-india.pdf | Repaired |
| INVOICE_REPORT_FORMAT_60 | invoice | measured | fg_tax_invoice_india_format2_rpm_ref_911.pdf | Repaired |
| INVOICE_REPORT_FORMAT_61 | invoice | measured | fg_tax_invoice_india_format6_rpm_ref_1059.pdf | Repaired |
| INVOICE_REPORT_FORMAT_62 | invoice | measured | fg_tax_invoice_india_format7_rpm_ref_1067.pdf | Repaired |
| INVOICE_REPORT_FORMAT_63 | invoice | measured | fg_tax_invoice_india_format8_rpm_ref_1159.pdf | Repaired |
| INVOICE_REPORT_FORMAT_64 | invoice | measured | fg_tax_invoice_india_format3_rpm_ref_977.pdf | Repaired |
| INVOICE_REPORT_FORMAT_65 | invoice | measured | fg_tax_invoice_india_format4_rpm_ref_1007.pdf | Repaired |
| INVOICE_REPORT_FORMAT_66 | invoice | measured | fg_tax_invoice_india_format5_rpm_ref_1009.pdf | Repaired |
| INVOICE_REPORT_FORMAT_67 | invoice | measured | fg_tax_invoice_malaysia_rpm_ref_736.pdf | Repaired |
| INVOICE_REPORT_FORMAT_68 | invoice | measured | fg_tax_invoice_singapore_rpm_ref_737.pdf | Repaired |
| INVOICE_REPORT_FORMAT_69 | invoice | measured | invoice-report-format-21-warehouse-invoice.pdf | Repaired |
| INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA | invoice | measured | invoice-report-format-6-simple-invoice-(india).pdf | Repaired |
| INVOICE_REPORT_FORMAT_70 | invoice | measured | invoice-report-format-21-warehouse-invoice.pdf | Repaired |
| INVOICE_REPORT_FORMAT_71 | invoice | measured | proforma-invoice-report-format-1-proforma-invoice-all-charges.pdf | Repaired |
| INVOICE_REPORT_FORMAT_72 | invoice | measured | fg_standard_tax_invoice_format13_rpm_ref_882.pdf | Repaired |
| INVOICE_REPORT_FORMAT_73 | invoice | measured | fg_standard_tax_invoice_format14_rpm_ref_921.pdf | Repaired |
| INVOICE_REPORT_FORMAT_74 | invoice | measured | fg_standard_tax_invoice_format15_rpm_ref_997.pdf | Repaired |
| INVOICE_REPORT_FORMAT_75 | invoice | measured | fg_standard_tax_invoice_format16_rpm_ref_1170.pdf | Repaired |
| INVOICE_REPORT_FORMAT_76 | invoice | measured | fg_standard_tax_invoice_format17_rpm_ref_1309.pdf | Repaired |
| INVOICE_REPORT_FORMAT_77 | invoice | measured | fg_standard_tax_invoice_format18_rpm_ref_1319.pdf | Repaired |
| INVOICE_REPORT_FORMAT_78 | invoice | measured | fg_standard_tax_invoice_format19_rpm_ref_1344.pdf | Repaired |
| INVOICE_REPORT_FORMAT_79 | invoice | measured | fg_standard_tax_invoice_format20_rpm_ref_1345.pdf | Repaired |
| INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE | invoice | measured | invoice-report-format-7-simple-invoice.pdf | Repaired |
| INVOICE_REPORT_FORMAT_80 | invoice | measured | fg_standard_tax_invoice_format21_rpm_ref_1407.pdf | Repaired |
| INVOICE_REPORT_FORMAT_81 | invoice | measured | fg_standard_tax_invoice_format22_rpm_ref_1425.pdf | Repaired |
| INVOICE_REPORT_FORMAT_82 | invoice | measured | fg_standard_tax_invoice_format5_rpm_ref_699.pdf | Repaired |
| INVOICE_REPORT_FORMAT_83 | invoice | measured | fg_standard_tax_invoice_format6_rpm_ref_751.pdf | Repaired |
| INVOICE_REPORT_FORMAT_84 | invoice | measured | fg_standard_tax_invoice_format9_rpm_ref_799.pdf | Repaired |
| INVOICE_REPORT_FORMAT_85 | invoice | measured | fg_standard_invoice_format2_rpm_ref_778.pdf | Repaired |
| INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC | invoice | measured | invoice-report-format-8-standard-invoice-arabic.pdf | Repaired |
| INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA | invoice | measured | invoice-report-format-9-standard-invoice-usa.pdf | Repaired |
| LEFTOVER_INVOICE_FORMAT12_JASPER | invoice | measured | fg_invoice_format12_rpm_ref_1199.pdf | Repaired |
| LEFTOVER_INVOICE_FORMAT14_JASPER | invoice | measured | fg_invoice_format14_rpm_ref_1325.pdf | Repaired |
| LEFTOVER_INVOICE_FORMAT15_JASPER_PREPRINTED | invoice | measured | fg_invoice_format15_rpm_ref_1384.pdf | Repaired |
| LEFTOVER_INVOICE_FORMAT15_JASPER_STANDARD | invoice | measured | fg_invoice_format15_standard_rpm_ref_1394.pdf | Repaired |
| LEFTOVER_INVOICE_FORMAT1_JASPER | invoice | measured | fg_invoice_format1_rpm_ref_443.pdf | Repaired |
| LEFTOVER_INVOICE_FORMAT2_FCY_JASPER | invoice | measured | fg_invoice_format2_fcy_rpm_ref_490.pdf | Repaired |
| LEFTOVER_INVOICE_FORMAT3_FCY_WITH_QRIRN_JASPER | invoice | measured | fg_invoice_format3_fcy_rpm_ref_1012.pdf | Repaired |
| LEFTOVER_INVOICE_FORMAT3_JASPER | invoice | measured | fg_invoice_format3_rpm_ref_478.pdf | Repaired |
| LEFTOVER_INVOICE_FORMAT4_FCY_JASPER | invoice | measured | fg_invoice_format4_fcy_rpm_ref_1433.pdf | Repaired |
| LEFTOVER_INVOICE_FORMAT5_JASPER | invoice | measured | fg_invoice_format5_rpm_ref_672.pdf | Repaired |
| LEFTOVER_INVOICE_FORMAT6 | invoice | measured | fg_invoice_format6_rpm_ref_691.pdf | Repaired |
| LEFTOVER_INVOICE_FORMAT7_JASPER_INDIA | invoice | measured | fg_invoice_format7_inr_rpm_ref_897.pdf | Repaired |
| LEFTOVER_INVOICE_FORMAT7_JASPER_USA | invoice | measured | fg_invoice_format7_rpm_ref_894.pdf | Repaired |
| LEFTOVER_INVOICE_FORMAT8_WITH_QRIRN_JASPER | invoice | measured | fg_invoice_format8_rpm_ref_1011.pdf | Repaired |
| LEFTOVER_INVOICE_FORMAT9_WITH_QRIRN_JASPER | invoice | measured | fg_invoice_format9_rpm_ref_1055.pdf | Repaired |
| LEFTOVER_INVOICE_SINGAPORE_JASPER | invoice | measured | fg_invoice_singapore_rpm_ref_1069.pdf | Repaired |
| LEFTOVER_LAND_FREIGHT_TRANSPORTATION_INVOICE_FORMAT_1 | invoice | measured | land_freight_transportation_invoiceformat1_rpm_ref_1485.pdf | Repaired |
| LEFTOVER_SAUDI_TAX_INVOICE_ARABIC_JASPER | invoice | measured | fg_ksa_invoice_arabic_rpm_ref_1161.pdf | Repaired |
| LEFTOVER_SIMPLE_INVOICEVAT | invoice | measured | simple_invoicevat_rpm_ref_673.pdf | Repaired |
| LEFTOVER_SIMPLE_INVOICE_INDIA | invoice | measured | simple_invoice_india_rpm_ref_575.pdf | Repaired |
| LEFTOVER_SIMPLE_INVOICE_INDIA_JASPER | invoice | measured | fg_simple_invoice_india_rpm_ref_862.pdf | Repaired |
| LEFTOVER_SIMPLE_INVOICE_INDIA_WITH_OS | invoice | measured | simple_invoice_india_with_os_rpm_ref_767.pdf | Repaired |
| LEFTOVER_SIMPLE_INVOICE_JASPER | invoice | measured | fg_simple_invoice_rpm_ref_861.pdf | Repaired |
| LEFTOVER_SIMPLE_INVOICE_US_JASPER | invoice | measured | fg_simple_invoice_usa_rpm_ref_1274.pdf | Repaired |
| LEFTOVER_SIMPLE_INVOICE_WITH_OS | invoice | measured | simple_invoice_with_os_rpm_ref_76.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_3_DECIMAL | invoice | measured | fg_standard_invoice_format2_rpm_ref_778.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_ARABIC_JASPER | invoice | measured | fg_standard_invoice_arabic_rpm_ref_464.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_ARABIC_JASPER_FORMAT1 | invoice | measured | fg_standard_invoice_arabic_format1_rpm_ref_939.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_ARABIC_JASPER_FORMAT1_WITH_LETTER_HEAD | invoice | measured | fg_standard_invoice_arabic_format1_rpm_ref_941.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_ARABIC_OMAN_JASPER | invoice | measured | fg_standard_invoice_arabic_oman_rpm_ref_747.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_ARABIC_WITH_QR_CODE_JASPER_FORMAT2 | invoice | measured | fg_standard_invoice_arabic_format2_rpm_ref_1171.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_ARABIC_WITH_QR_CODE_JASPER_FORMAT3 | invoice | measured | fg_standard_invoice_arabic_format3_rpm_ref_1183.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_ARABIC_WITH_QR_CODE_JASPER_FORMAT4 | invoice | measured | fg_standard_invoice_arabic_format4_rpm_ref_1215.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_ARABIC_WITH_QR_CODE_JASPER_FORMAT5 | invoice | measured | fg_standard_invoice_arabic_format5_rpm_ref_1385.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_ARABIC_WITH_QR_CODE_JASPER_FORMAT7 | invoice | measured | fg_standard_invoice_arabic_format7_rpm_ref_1400.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_COURIER_JASPER | invoice | measured | fg_standard_courier_invoice_rpm_ref_773.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_CUM_ARRIVAL_NOTICE_JASPER_FORMAT16 | invoice | measured | fg_standard_tax_invoice_format16_cum_an_rpm_ref_1186.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_FCY_FORMAT2 | invoice | measured | standard_invoice_fcy_format2_rpm_ref_850.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_FCY_WITH_QRIRN_JASPER | invoice | measured | fg_standard_invoice_fcy_rpm_ref_1029.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER | invoice | measured | fg_standard_invoice_rpm_ref_217.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT10 | invoice | measured | fg_standard_tax_invoice_format10_rpm_ref_801.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT12_LETTERHEAD | invoice | measured | fg_standard_tax_invoice_format12_letterhead_rpm_ref_869.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT13 | invoice | measured | fg_standard_tax_invoice_format13_rpm_ref_882.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT14_QR_CODE | invoice | measured | fg_standard_tax_invoice_format14_rpm_ref_921.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT15 | invoice | measured | fg_standard_tax_invoice_format15_rpm_ref_997.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT16 | invoice | measured | fg_standard_tax_invoice_format16_rpm_ref_1170.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT17_WITH_HOLDING_TAX | invoice | measured | fg_standard_tax_invoice_format17_rpm_ref_1309.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT18 | invoice | measured | fg_standard_tax_invoice_format18_rpm_ref_1319.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT19 | invoice | measured | fg_standard_tax_invoice_format19_rpm_ref_1344.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT20_UAE_LOCAL_CURRENCY | invoice | measured | fg_standard_tax_invoice_format20_rpm_ref_1345.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT21_WITH_HOLDING_TAX | invoice | measured | fg_standard_tax_invoice_format21_rpm_ref_1407.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT22 | invoice | measured | fg_standard_tax_invoice_format22_rpm_ref_1425.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT3 | invoice | measured | fg_standard_tax_invoice_format3_rpm_ref_687.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT4 | invoice | measured | fg_standard_invoice_format4_rpm_ref_1419.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT5 | invoice | measured | fg_standard_tax_invoice_format5_rpm_ref_699.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT6 | invoice | measured | fg_standard_tax_invoice_format6_rpm_ref_751.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_FORMAT9 | invoice | measured | fg_standard_tax_invoice_format9_rpm_ref_799.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_JASPER_TANZANIA | invoice | measured | fg_standard_invoice_tanzania_rpm_ref_1431.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_LAND | invoice | measured | standard_invoiceland_rpm_ref_419.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_MALAYSIA | invoice | measured | standard_invoicemalaysia_rpm_ref_611.pdf | Repaired |
| LEFTOVER_STANDARD_INVOICE_USA_FORMAT_2 | invoice | measured | standard_invoiceusa_format_2_rpm_ref_698.pdf | Repaired |
| LEFTOVER_STANDARD_TAX_INVOICE_JASPER | invoice | measured | fg_standard_tax_invoice_rpm_ref_385.pdf | Repaired |
| LEFTOVER_TAX_INVOICE_INDIA | invoice | measured | tax_invoice_india_rpm_ref_351.pdf | Repaired |
| LEFTOVER_TAX_INVOICE_INDIA_FORMAT1 | invoice | measured | tax_invoice_india_format1_rpm_ref_458.pdf | Repaired |
| LEFTOVER_TAX_INVOICE_INDIA_FORMAT2 | invoice | measured | tax_invoice_india_format2_rpm_ref_449.pdf | Repaired |
| LEFTOVER_TAX_INVOICE_INDIA_FORMAT2_JASPER | invoice | measured | fg_tax_invoice_india_format2_rpm_ref_911.pdf | Repaired |
| LEFTOVER_TAX_INVOICE_INDIA_FORMAT6_JASPER | invoice | measured | fg_tax_invoice_india_format6_rpm_ref_1059.pdf | Repaired |
| LEFTOVER_TAX_INVOICE_INDIA_FORMAT7_JASPER | invoice | measured | fg_tax_invoice_india_format7_rpm_ref_1067.pdf | Repaired |
| LEFTOVER_TAX_INVOICE_INDIA_FORMAT8_JASPER | invoice | measured | fg_tax_invoice_india_format8_rpm_ref_1159.pdf | Repaired |
| LEFTOVER_TAX_INVOICE_INDIA_JASPER | invoice | measured | fg_tax_invoice_india_rpm_ref_237.pdf | Repaired |
| LEFTOVER_TAX_INVOICE_INDIA_JASPER_FORMAT1 | invoice | measured | fg_tax_invoice_india_format1_rpm_ref_796.pdf | Repaired |
| LEFTOVER_TAX_INVOICE_INDIA_REIMBURSEMENT_BILL | invoice | measured | tax_invoice_india_(reimbursement_bill)_rpm_ref_713.pdf | Repaired |
| LEFTOVER_TAX_INVOICE_MALAYSIA_JASPER | invoice | measured | fg_tax_invoice_malaysia_rpm_ref_736.pdf | Repaired |
| LEFTOVER_TAX_INVOICE_SINGAPORE_JASPER | invoice | measured | fg_tax_invoice_singapore_rpm_ref_737.pdf | Repaired |
| LEFTOVER_TAX_INVOICE_WITH_QRIRN_INDIA_FORMAT4_JASPER | invoice | measured | fg_tax_invoice_india_format4_rpm_ref_1007.pdf | Repaired |
| LEFTOVER_TAX_INVOICE_WITH_QRIRN_INDIA_FORMAT5_JASPER | invoice | measured | fg_tax_invoice_india_format5_rpm_ref_1009.pdf | Repaired |
| LEFTOVER_TAX_INVOICE_WITH_QR_INDIA_FORMAT3_JASPER | invoice | measured | fg_tax_invoice_india_format3_rpm_ref_977.pdf | Repaired |
| LEFTOVER_VIETNAM_INVOICE | invoice | dedicated | - | Pending: no Fresa reference PDF |
| LEFTOVER_WAREHOUSE_INVOICE_INDIA_FORMAT | invoice | measured | warehouse_invoice_india_format_rpm_ref_1109.pdf | Repaired |
| LEFTOVER_HBL_DRAFT_JASPER | other | json-html-screenshot | - | Pending: no Fresa reference PDF |
| LEFTOVER_HBL_DRAFT_JASPER_FORMAT_1 | other | json-html-screenshot | - | Pending: no Fresa reference PDF |
| LEFTOVER_PROFORMA_INVOICE_FORMAT_1 | proforma | measured | proforma_invoice_format_1_rpm_ref_815.pdf | Repaired |
| PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT | proforma | measured | proforma-invoice-all-charges-report-format.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_10 | proforma | measured | proforma_invoice_format_1_rpm_ref_815.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_11 | proforma | measured | proforma_invoice_format_1_rpm_ref_815.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_12 | proforma | measured | proforma_invoice_format_1_rpm_ref_815.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_13 | proforma | measured | proforma_invoice_format_1_rpm_ref_815.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_14 | proforma | measured | proforma_invoice_format_1_rpm_ref_815.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_15 | proforma | measured | proforma_invoice_format_1_rpm_ref_815.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_16 | proforma | measured | proforma_invoice_format_1_rpm_ref_815.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_17 | proforma | measured | proforma_invoice_format_1_rpm_ref_815.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES | proforma | measured | proforma-invoice-report-format-1-proforma-invoice-all-charges.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_2_PROFORMA_INVOICE_ALL_CHARGES | proforma | measured | proforma-invoice-report-format-2-proforma-invoice-all-charges.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_3 | proforma | measured | proforma_invoice_format_1_rpm_ref_815.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_4 | proforma | measured | proforma_invoice_format_1_rpm_ref_815.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_5 | proforma | measured | proforma_invoice_format_1_rpm_ref_815.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_6 | proforma | measured | proforma_invoice_format_1_rpm_ref_815.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_7 | proforma | measured | proforma_invoice_format_1_rpm_ref_815.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_8 | proforma | measured | proforma_invoice_format_1_rpm_ref_815.pdf | Repaired |
| PROFORMA_INVOICE_REPORT_FORMAT_9 | proforma | measured | proforma_invoice_format_1_rpm_ref_815.pdf | Repaired |
| PURCHASE_INVOICE_REPORT_FORMAT_1 | purchase inv | measured | purchase-invoice-report-format-1.pdf | Repaired |
| PURCHASE_INVOICE_REPORT_FORMAT_2 | purchase inv | measured | purchase-invoice-report-format-2.pdf | Repaired |
| AP_AGING_SUMMARY_REPORT_FORMAT | aging | measured | ap-aging-summary-report-format.pdf | Repaired |
| AR_AGING_SUMMARY_REPORT_FORMAT | aging | measured | ar-aging-summary-report-format.pdf | Repaired |
| OUTSTANDING_LETTER_REPORT_FORMAT_3_OUTSTANDING_LETTER_WITH_AGING | aging | measured | outstanding-letter-report-format-3-outstanding-letter-with-aging.pdf | Repaired |
| AR_JOB_NOT_INVOICE_REPORT_FORMAT | invoice | json-html-screenshot | ar-job-not-invoice-report-format.xlsx | Review: new layout built, not connected (see ADDITIONAL_FORMATS_AUDIT.md) |
| GL_LISTING_SORT_BY_CUSTOMER_CODE_VOUCHER_REPORT_FORMAT | ledger | measured | gl-listing-sort-by-customer-code-voucher-report-format.pdf | Repaired |
| GL_REPORT_CURRENCY_WISE_VOUCHER_REPORT_FORMAT | ledger | measured | gl-report-currency-wise-voucher-report-format.pdf | Repaired |
| GL_REPORT_VOUCHER_REPORT_FORMAT | ledger | measured | gl-report-voucher-report-format.pdf | Repaired |
| BANK_CASH_BOOK_SUMMARY_LIST_REPORT_FORMAT | other | json-html-screenshot | bank-cash-book-summary-list-report-format.xlsx | Repaired |
| PAYMENT_VOUCHER_REPORT_FORMAT_1 | payment | measured | payment-voucher-report-format-1.pdf | Repaired |
| PAYMENT_VOUCHER_REPORT_FORMAT_10 | payment | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PAYMENT_VOUCHER_REPORT_FORMAT_2 | payment | measured | payment-voucher-report-format-2.pdf | Repaired |
| PAYMENT_VOUCHER_REPORT_FORMAT_3 | payment | measured | payment-voucher-report-format-3.pdf | Repaired |
| PAYMENT_VOUCHER_REPORT_FORMAT_4 | payment | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PAYMENT_VOUCHER_REPORT_FORMAT_4_VIETNAM | payment | measured | payment-voucher-report-format-4-vietnam.pdf | Repaired |
| PAYMENT_VOUCHER_REPORT_FORMAT_5 | payment | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PAYMENT_VOUCHER_REPORT_FORMAT_6 | payment | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PAYMENT_VOUCHER_REPORT_FORMAT_7 | payment | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PAYMENT_VOUCHER_REPORT_FORMAT_8 | payment | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PAYMENT_VOUCHER_REPORT_FORMAT_9 | payment | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PROFIT_AND_LOSS_REPORT_FORMAT_10 | pnl | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PROFIT_AND_LOSS_REPORT_FORMAT_11 | pnl | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PROFIT_AND_LOSS_REPORT_FORMAT_12 | pnl | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PROFIT_AND_LOSS_REPORT_FORMAT_13 | pnl | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PROFIT_AND_LOSS_REPORT_FORMAT_14 | pnl | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PROFIT_AND_LOSS_REPORT_FORMAT_15 | pnl | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PROFIT_AND_LOSS_REPORT_FORMAT_1_LANDSCAPE | pnl | measured | profit-and-loss-report-format-1-landscape.pdf | Repaired |
| PROFIT_AND_LOSS_REPORT_FORMAT_2_JASPER | pnl | measured | profit-and-loss-report-format-2-jasper.pdf | Repaired |
| PROFIT_AND_LOSS_REPORT_FORMAT_3_SUMMARY_PERIODWISE | pnl | measured | profit-and-loss-report-format-3-summary-periodwise.pdf | Repaired |
| PROFIT_AND_LOSS_REPORT_FORMAT_4 | pnl | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PROFIT_AND_LOSS_REPORT_FORMAT_5 | pnl | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PROFIT_AND_LOSS_REPORT_FORMAT_6 | pnl | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PROFIT_AND_LOSS_REPORT_FORMAT_7 | pnl | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PROFIT_AND_LOSS_REPORT_FORMAT_8 | pnl | json-html-screenshot | - | Pending: no Fresa reference PDF |
| PROFIT_AND_LOSS_REPORT_FORMAT_9 | pnl | json-html-screenshot | - | Pending: no Fresa reference PDF |
| RECEIPT_VOUCHER_REPORT_FORMAT_1 | receipt | measured | receipt-voucher-report-format-1.pdf | Repaired |
| RECEIPT_VOUCHER_REPORT_FORMAT_2 | receipt | measured | receipt-voucher-report-forat-2.pdf | Repaired |
| AP_OUTSTANDING_STATEMENT_REPORT_FORMAT | statement/outstanding | measured | ap-outstanding-statement-report-format.pdf | Repaired |
| OUTSTANDING_LETTER_REPORT_FORMAT_10 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| OUTSTANDING_LETTER_REPORT_FORMAT_11 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| OUTSTANDING_LETTER_REPORT_FORMAT_12 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| OUTSTANDING_LETTER_REPORT_FORMAT_13 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| OUTSTANDING_LETTER_REPORT_FORMAT_14 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| OUTSTANDING_LETTER_REPORT_FORMAT_15 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| OUTSTANDING_LETTER_REPORT_FORMAT_16 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| OUTSTANDING_LETTER_REPORT_FORMAT_17 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| OUTSTANDING_LETTER_REPORT_FORMAT_18 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| OUTSTANDING_LETTER_REPORT_FORMAT_19 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| OUTSTANDING_LETTER_REPORT_FORMAT_1_OUTSTANDING_LETTER | statement/outstanding | measured | outstanding-letter-report-format-1-outstanding-letter.pdf | Repaired |
| OUTSTANDING_LETTER_REPORT_FORMAT_20 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| OUTSTANDING_LETTER_REPORT_FORMAT_2_OUTSTANDING_LETTER_JASPER | statement/outstanding | measured | outstanding-letter-report-format-2-outstanding-letter-jasper.pdf | Repaired |
| OUTSTANDING_LETTER_REPORT_FORMAT_4_OUTSTANDING_LETTER_WITH_BL_DETAILS | statement/outstanding | measured | outstanding-letter-report-format-4-outstanding-letter-with-bl-details.pdf | Repaired |
| OUTSTANDING_LETTER_REPORT_FORMAT_5_OUTSTANDING_LETTER_WITH_INVOICES | statement/outstanding | measured | outstanding-letter-report-format-5-outstanding-letter-with-invoices.pdf | Repaired |
| OUTSTANDING_LETTER_REPORT_FORMAT_6 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| OUTSTANDING_LETTER_REPORT_FORMAT_7 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| OUTSTANDING_LETTER_REPORT_FORMAT_8 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| OUTSTANDING_LETTER_REPORT_FORMAT_9 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT | statement/outstanding | measured | statement-of-accounts-report-format.pdf | Repaired |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT_2 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT_3 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT_4 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT_5 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT_6 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT_7 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT_8 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| STATEMENT_OF_ACCOUNTS_REPORT_FORMAT_9 | statement/outstanding | json-html-screenshot | - | Pending: no Fresa reference PDF |
| TRIAL_BALANCE_REPORT_FORMAT_10 | trial | json-html-screenshot | - | Pending: no Fresa reference PDF |
| TRIAL_BALANCE_REPORT_FORMAT_11 | trial | json-html-screenshot | - | Pending: no Fresa reference PDF |
| TRIAL_BALANCE_REPORT_FORMAT_12 | trial | json-html-screenshot | - | Pending: no Fresa reference PDF |
| TRIAL_BALANCE_REPORT_FORMAT_13 | trial | json-html-screenshot | - | Pending: no Fresa reference PDF |
| TRIAL_BALANCE_REPORT_FORMAT_14 | trial | json-html-screenshot | - | Pending: no Fresa reference PDF |
| TRIAL_BALANCE_REPORT_FORMAT_15 | trial | json-html-screenshot | - | Pending: no Fresa reference PDF |
| TRIAL_BALANCE_REPORT_FORMAT_16 | trial | json-html-screenshot | - | Pending: no Fresa reference PDF |
| TRIAL_BALANCE_REPORT_FORMAT_1_TRIAL_BALANCE_SUMMARY | trial | measured | trial-balance-report-format-1-trial-balance-summary.pdf | Repaired |
| TRIAL_BALANCE_REPORT_FORMAT_2_TRIAL_BALANCE_SUMMARY | trial | measured | trial-balance-report-format-2-trial-balance-summary.pdf | Repaired |
| TRIAL_BALANCE_REPORT_FORMAT_3_TRIAL_BALANCE_SUMMARY_BRANCHWISE | trial | measured | trial-balance-report-format-3-trial-balance-summary-branchwise.pdf | Repaired |
| TRIAL_BALANCE_REPORT_FORMAT_4_TRIAL_BALANCE_SUMMARY_EXTENDED | trial | measured | trial-balance-report-format-4-trial-balance-summary-extended.pdf | Repaired |
| TRIAL_BALANCE_REPORT_FORMAT_5_TRIAL_BALANCE_SUMMARY_EXTENDED | trial | measured | trial-balance-report-format-5-trial-balance-summary-extended.pdf | Repaired |
| TRIAL_BALANCE_REPORT_FORMAT_6_TRIAL_BALANCE_SUMMARY_EXTENDED_BRANCHWISE | trial | measured | trial-balance-report-format-6-trial-balance-summary-extended-branchwise.pdf | Repaired |
| TRIAL_BALANCE_REPORT_FORMAT_7 | trial | json-html-screenshot | - | Pending: no Fresa reference PDF |
| TRIAL_BALANCE_REPORT_FORMAT_8 | trial | json-html-screenshot | - | Pending: no Fresa reference PDF |
| TRIAL_BALANCE_REPORT_FORMAT_9 | trial | json-html-screenshot | - | Pending: no Fresa reference PDF |
| JOURNAL_VOUCHER_REPORT_FORMAT_1 | voucher | measured | journal-voucher-report-format-1.pdf | Repaired |
| JOURNAL_VOUCHER_REPORT_FORMAT_10 | voucher | json-html-screenshot | - | Pending: no Fresa reference PDF |
| JOURNAL_VOUCHER_REPORT_FORMAT_11 | voucher | json-html-screenshot | - | Pending: no Fresa reference PDF |
| JOURNAL_VOUCHER_REPORT_FORMAT_12 | voucher | json-html-screenshot | - | Pending: no Fresa reference PDF |
| JOURNAL_VOUCHER_REPORT_FORMAT_2 | voucher | measured | journal-voucher-report-format-2.pdf | Repaired |
| JOURNAL_VOUCHER_REPORT_FORMAT_3 | voucher | json-html-screenshot | - | Pending: no Fresa reference PDF |
| JOURNAL_VOUCHER_REPORT_FORMAT_4 | voucher | json-html-screenshot | - | Pending: no Fresa reference PDF |
| JOURNAL_VOUCHER_REPORT_FORMAT_5 | voucher | json-html-screenshot | - | Pending: no Fresa reference PDF |
| JOURNAL_VOUCHER_REPORT_FORMAT_6 | voucher | json-html-screenshot | - | Pending: no Fresa reference PDF |
| JOURNAL_VOUCHER_REPORT_FORMAT_7 | voucher | json-html-screenshot | - | Pending: no Fresa reference PDF |
| JOURNAL_VOUCHER_REPORT_FORMAT_8 | voucher | json-html-screenshot | - | Pending: no Fresa reference PDF |
| JOURNAL_VOUCHER_REPORT_FORMAT_9 | voucher | json-html-screenshot | - | Pending: no Fresa reference PDF |
| LAND_FREIGHT_TRANSPORTATION_INVOICE_RPM_REF_525 | invoice | measured | land_freight_transportation_invoice_rpm_ref_525.pdf | Repaired |
| SIMPLE_INVOICE_RPM_REF_325 | invoice | measured | simple_invoice_rpm_ref_325.pdf | Repaired |
| STANDARD_INVOICE_RPM_REF_79 | invoice | measured | standard_invoice_rpm_ref_79.pdf | Repaired |
| STANDARD_INVOICE_FCY_RPM_REF_486 | invoice | measured | standard_invoice_fcy_rpm_ref_486.pdf | Repaired |
| STANDARD_INVOICE_KAMPALA_RPM_REF_879 | invoice | measured | standard_invoice_kampala_rpm_ref_879.pdf | Repaired |
| STANDARD_INVOICEUSA_RPM_REF_412 | invoice | measured | standard_invoiceusa_rpm_ref_412.pdf | Repaired |
| WAREHOUSE_INVOICE_RPM_REF_201 | invoice | measured | warehouse_invoice_rpm_ref_201.pdf | Repaired |
| SUMMARY_INVOICE_RPM_REF_202 | invoice | measured | summary_invoice_rpm_ref_202.pdf | Pending: not migrated |
