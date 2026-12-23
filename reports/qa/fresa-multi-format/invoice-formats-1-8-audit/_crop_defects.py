import fitz
from pathlib import Path

out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/defects")
out.mkdir(parents=True, exist_ok=True)
jobs = [
    ("f2", "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/002-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf", fitz.Rect(0, 180, 842, 430)),
    ("f6", "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/006-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA.pdf", fitz.Rect(0, 0, 595, 420)),
    ("f6pin", "reports/references/files/invoice-report-format-6-simple-invoice-(india).pdf", fitz.Rect(0, 0, 595, 420)),
    ("f8", "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/008-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf", fitz.Rect(0, 430, 595, 620)),
    ("f9", "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/009-INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA.pdf", fitz.Rect(0, 140, 595, 420)),
    ("f11", "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/011-INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND.pdf", fitz.Rect(0, 300, 595, 560)),
    ("f14", "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/014-INVOICE_REPORT_FORMAT_14_INVOICE.pdf", fitz.Rect(0, 250, 595, 520)),
    ("f1tax", "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/001-INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf", fitz.Rect(300, 430, 595, 620)),
    ("f7", "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/007-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE.pdf", fitz.Rect(0, 70, 595, 180)),
]
for name, path, clip in jobs:
    p = Path(path)
    if not p.exists():
        print("missing", path)
        continue
    doc = fitz.open(p)
    page = doc[0]
    pix = page.get_pixmap(matrix=fitz.Matrix(1.7, 1.7), clip=clip, alpha=False)
    pix.save(out / f"{name}.png")
    print(name, page.rotation, page.rect)
    doc.close()
