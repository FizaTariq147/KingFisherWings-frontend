import fitz
from pathlib import Path
src = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
out = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\crops-now\uncertain")
out.mkdir(parents=True, exist_ok=True)
jobs = [
    ("f4-bank", "FIX-INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE.pdf", (10, 400, 590, 500)),
    ("f4-party", "FIX-INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE.pdf", (10, 110, 590, 270)),
    ("f21-head", "FIX-INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE.pdf", (10, 300, 590, 360)),
    ("f21-party", "FIX-INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE.pdf", (10, 150, 590, 220)),
    ("f7-tax", "FIX-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE.pdf", (10, 300, 590, 430)),
    ("f7-bank", "FIX-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE.pdf", (10, 410, 590, 530)),
    ("f11-terms", "FIX-INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND.pdf", (10, 500, 590, 680)),
    ("f11-cargo", "FIX-INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND.pdf", (10, 300, 590, 380)),
    ("f13-meta", "FIX-INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA.pdf", (10, 90, 590, 220)),
    ("f13-chip", "FIX-INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA.pdf", (0, 760, 594, 842)),
    ("f20-meta", "FIX-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf", (10, 140, 590, 280)),
    ("f10-terms", "FIX-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE.pdf", (10, 410, 590, 560)),
    ("f16-bank", "FIX-INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED.pdf", (10, 430, 590, 560)),
    ("f1-meta", "FIX-INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf", (10, 140, 590, 280)),
]
for name, pdf, clip in jobs:
    page = fitz.open(src / pdf)[0]
    page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=fitz.Rect(*clip), alpha=False).save(out / f"{name}.png")
print("ok")
