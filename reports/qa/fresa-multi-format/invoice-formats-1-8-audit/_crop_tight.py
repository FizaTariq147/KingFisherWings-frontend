import fitz
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend")
out = root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/closer"
jobs = [
    (root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE.pdf", fitz.Rect(70, 158, 520, 190), "tight-21.png"),
    (root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED.pdf", fitz.Rect(16, 455, 400, 510), "tight-16.png"),
    (root / "reports/references/files/invoice-report-format-16-standard-tax-invoice-preprinted.pdf", fitz.Rect(16, 455, 400, 510), "tight-p16.png"),
]
for path, clip, name in jobs:
    doc = fitz.open(path)
    pix = doc[0].get_pixmap(matrix=fitz.Matrix(3, 3), clip=clip, alpha=False)
    pix.save(out / name)
    doc.close()
print("ok")
