import fitz
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
out = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\crops-now\section")
jobs = [
    ("022-PURCHASE_INVOICE_REPORT_FORMAT_1.pdf", fitz.Rect(0, 140, 595, 420), "bad-022.png"),
    ("116-PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT.pdf", fitz.Rect(0, 140, 594, 520), "bad-116.png"),
    ("098-LEFTOVER_TAX_INVOICE_INDIA.pdf", fitz.Rect(0, 90, 594, 280), "bad-098a.png"),
    ("098-LEFTOVER_TAX_INVOICE_INDIA.pdf", fitz.Rect(0, 300, 594, 520), "bad-098b.png"),
    ("010-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE.pdf", fitz.Rect(0, 140, 595, 280), "bad-010.png"),
    ("010-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE.pdf", fitz.Rect(0, 520, 595, 700), "bad-010b.png"),
]
for name, clip, dest in jobs:
    doc = fitz.open(root / name)
    pix = doc[0].get_pixmap(matrix=fitz.Matrix(2, 2), clip=clip, alpha=False)
    pix.save(out / dest)
    doc.close()
print("ok")
