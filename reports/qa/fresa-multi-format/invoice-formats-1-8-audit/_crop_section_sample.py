import fitz
from pathlib import Path

src = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now")
out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/section")
out.mkdir(parents=True, exist_ok=True)
codes = [
    "001-INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA",
    "002-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA",
    "003-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE",
    "004-INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE",
    "005-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA",
    "006-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA",
    "007-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE",
    "008-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC",
    "009-INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA",
    "010-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE",
    "011-INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND",
    "012-INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED",
    "014-INVOICE_REPORT_FORMAT_14_INVOICE",
    "018-INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE",
    "019-INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM",
    "020-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA",
    "021-INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE",
    "022-PURCHASE_INVOICE_REPORT_FORMAT_1",
    "024-OUTSTANDING_LETTER_REPORT_FORMAT_5_OUTSTANDING_LETTER_WITH_INVOICES",
    "048-SIMPLE_INVOICE_RPM_REF_325",
    "097-SUMMARY_INVOICE_RPM_REF_202",
    "098-LEFTOVER_TAX_INVOICE_INDIA",
    "116-PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT",
]
for name in codes:
    path = src / f"{name}.pdf"
    if not path.exists():
        print("missing", name)
        continue
    doc = fitz.open(path)
    page = doc[0]
    pix = page.get_pixmap(matrix=fitz.Matrix(1.15, 1.15), alpha=False)
    pix.save(out / f"{name}.png")
    print(name, "pages", doc.page_count, "rot", page.rotation, "size", page.rect)
    doc.close()
