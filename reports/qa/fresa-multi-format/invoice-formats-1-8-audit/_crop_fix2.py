import fitz
from pathlib import Path

root = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now")
out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/fix2")
out.mkdir(parents=True, exist_ok=True)

jobs = [
    ("FIX-INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf", "f1", [(0, 0.18, 1, 0.42), (0, 0.38, 1, 0.62)]),
    ("FIX-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf", "f2", [(0, 0, 1, 1)]),
    ("FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf", "f5", [(0, 0.22, 1, 0.42), (0, 0.34, 1, 0.62)]),
    ("FIX-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA.pdf", "f6", [(0, 0, 1, 0.22), (0, 0.26, 1, 0.52)]),
    ("FIX-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE.pdf", "f7", [(0, 0.38, 1, 0.58), (0, 0.62, 1, 0.82)]),
    ("FIX-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf", "f8", [(0, 0.42, 1, 0.68)]),
    ("FIX-INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA.pdf", "f9", [(0, 0.28, 1, 0.52), (0, 0.62, 1, 0.82)]),
    ("FIX-INVOICE_REPORT_FORMAT_14_INVOICE.pdf", "f14", [(0, 0.18, 1, 0.55)]),
]

for name, tag, clips in jobs:
    doc = fitz.open(root / name)
    page = doc[0]
    rect = page.rect
    for index, (x0, y0, x1, y1) in enumerate(clips):
        clip = fitz.Rect(rect.width * x0, rect.height * y0, rect.width * x1, rect.height * y1)
        pix = page.get_pixmap(matrix=fitz.Matrix(1.7, 1.7), clip=clip, alpha=False)
        pix.save(out / f"{tag}-{index}.png")
        print(tag, index)
    doc.close()
