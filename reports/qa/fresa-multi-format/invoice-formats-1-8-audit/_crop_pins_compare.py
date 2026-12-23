import fitz
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend")
pins = root / "reports/references/files"
gen = root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now"
out = root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/compare"
out.mkdir(parents=True, exist_ok=True)

pairs = [
    ("f12", "INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED", "invoice-report-format-12-standard-invoice-preprinted.pdf"),
    ("f14", "INVOICE_REPORT_FORMAT_14_INVOICE", "invoice-report-format-14-invoice.pdf"),
    ("f15", "INVOICE_REPORT_FORMAT_15_INVOICE_FCY", "invoice-report-format-15-invoice-fcy.pdf"),
    ("f16", "INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED", "invoice-report-format-16-standard-tax-invoice-preprinted.pdf"),
    ("f17", "INVOICE_REPORT_FORMAT_17_INVOICE_JASPER", "invoice-report-format-17-invoice-jasper.pdf"),
    ("f18", "INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE", "invoice-report-format-18-land-freight-transportation-invoice.pdf"),
    ("f20", "INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA", "invoice-report-format-20-tax-invoice-india.pdf"),
    ("f1", "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA", "invoice-report-format-1-tax-invoice-india.pdf"),
    ("f3", "INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE", "invoice-report-format-3-summary-invoice.pdf"),
    ("f5", "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA", "invoice-report-format-5-tax-invoice-india.pdf"),
    ("f8", "INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC", "invoice-report-format-8-standard-invoice-arabic.pdf"),
    ("f21", "INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE", "invoice-report-format-21-warehouse-invoice.pdf"),
]
for name, code, pin_name in pairs:
    pin = pins / pin_name
    if pin.exists():
        page = fitz.open(pin)[0]
        page.get_pixmap(matrix=fitz.Matrix(1.2, 1.2), alpha=False).save(out / f"pin-{name}.png")
    g = gen / f"FIX-{code}.pdf"
    if g.exists():
        page = fitz.open(g)[0]
        page.get_pixmap(matrix=fitz.Matrix(1.2, 1.2), alpha=False).save(out / f"gen-{name}.png")
print("ok", out)
