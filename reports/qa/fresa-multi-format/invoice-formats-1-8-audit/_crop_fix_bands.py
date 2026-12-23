import fitz
from pathlib import Path

out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/fix")
jobs = [
    ("f5-table", "FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf", fitz.Rect(0, 280, 595, 520)),
    ("f5-meta", "FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf", fitz.Rect(0, 190, 595, 300)),
    ("f6-head", "FIX-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA.pdf", fitz.Rect(0, 0, 595, 120)),
    ("f6-table", "FIX-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA.pdf", fitz.Rect(0, 220, 595, 480)),
    ("f8-table", "FIX-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf", fitz.Rect(0, 400, 595, 560)),
    ("f2-right", "FIX-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf", fitz.Rect(520, 0, 842, 595)),
]
src = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now")
for name, pdf, clip in jobs:
    doc = fitz.open(src / pdf)
    pix = doc[0].get_pixmap(matrix=fitz.Matrix(1.8, 1.8), clip=clip, alpha=False)
    pix.save(out / f"{name}.png")
    doc.close()
    print(name)
