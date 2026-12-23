import fitz
from pathlib import Path

src = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
out = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\crops-now\follow")
out.mkdir(parents=True, exist_ok=True)
jobs = [
    ("f8-footer", "FIX-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf", (0, 780, 595, 842)),
    ("f8-bank", "FIX-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf", (10, 560, 595, 720)),
    ("f20-meta", "FIX-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf", (10, 140, 590, 300)),
    ("f12-bank", "FIX-INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED.pdf", (10, 640, 615, 793)),
    ("f16-footer", "FIX-INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED.pdf", (0, 730, 595, 842)),
    ("f15-footer", "FIX-INVOICE_REPORT_FORMAT_15_INVOICE_FCY.pdf", (0, 790, 595, 842)),
]
for name, pdf, clip in jobs:
    page = fitz.open(src / pdf)[0]
    page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=fitz.Rect(*clip), alpha=False).save(out / f"{name}.png")
print("ok")
