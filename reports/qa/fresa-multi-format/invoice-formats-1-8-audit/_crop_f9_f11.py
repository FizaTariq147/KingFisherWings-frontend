import fitz
out = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/section"
jobs = [
    ("t-f9chg", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/009-INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA.pdf", fitz.Rect(10, 360, 590, 520)),
    ("t-f11ft", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/011-INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND.pdf", fitz.Rect(10, 660, 590, 842)),
    ("t-f13", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/013-INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA.pdf", fitz.Rect(10, 140, 590, 280)),
    ("t-f18", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/018-INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE.pdf", fitz.Rect(10, 250, 590, 380)),
    ("t-f20", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/020-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf", fitz.Rect(10, 230, 590, 370)),
    ("t-f20ft", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/020-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf", fitz.Rect(10, 760, 594, 842)),
    ("t-f15bot", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/015-INVOICE_REPORT_FORMAT_15_INVOICE_FCY.pdf", fitz.Rect(10, 680, 595, 842)),
]
for tag, path, clip in jobs:
    doc = fitz.open(path)
    pix = doc[0].get_pixmap(matrix=fitz.Matrix(2, 2), clip=clip)
    pix.save(f"{out}/{tag}.png")
    doc.close()
print("ok")
