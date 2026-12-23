import fitz
from pathlib import Path

out = Path(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/section")
jobs = [
    ("fix-purch", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/022-PURCHASE_INVOICE_REPORT_FORMAT_1.pdf", fitz.Rect(10, 100, 590, 280)),
    ("fix-prof", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/116-PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT.pdf", fitz.Rect(10, 150, 590, 570)),
    ("fix-tax", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/098-LEFTOVER_TAX_INVOICE_INDIA.pdf", fitz.Rect(10, 240, 590, 510)),
    ("fix-f10", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/010-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE.pdf", fitz.Rect(10, 180, 590, 280)),
    ("fix-f10t", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/010-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE.pdf", fitz.Rect(10, 490, 590, 560)),
    ("fix-f3", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/003-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf", fitz.Rect(10, 580, 590, 840)),
    ("fix-f6", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/006-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA.pdf", fitz.Rect(10, 540, 590, 840)),
    ("fix-f7", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/007-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE.pdf", fitz.Rect(10, 760, 590, 840)),
]
for tag, path, clip in jobs:
    doc = fitz.open(path)
    pix = doc[0].get_pixmap(matrix=fitz.Matrix(2, 2), clip=clip)
    pix.save(out / f"{tag}.png")
    doc.close()
print("ok")
