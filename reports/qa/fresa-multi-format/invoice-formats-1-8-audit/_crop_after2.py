import fitz
out = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/section"
jobs = [
    ("a-f9", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/009-INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA.pdf", fitz.Rect(10, 440, 590, 500)),
    ("a-f11", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/011-INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND.pdf", fitz.Rect(10, 690, 594, 842)),
    ("a-f13", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/013-INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA.pdf", fitz.Rect(10, 160, 400, 200)),
    ("a-f15", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/015-INVOICE_REPORT_FORMAT_15_INVOICE_FCY.pdf", fitz.Rect(10, 740, 595, 842)),
    ("a-f20", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/020-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf", fitz.Rect(10, 205, 320, 255)),
    ("a-f20v", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/020-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf", fitz.Rect(300, 295, 590, 340)),
    ("a-f20f", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/020-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf", fitz.Rect(10, 770, 594, 842)),
    ("a-f3f", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/003-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf", fitz.Rect(10, 770, 594, 842)),
]
for tag, path, clip in jobs:
    doc = fitz.open(path)
    pix = doc[0].get_pixmap(matrix=fitz.Matrix(2.1, 2.1), clip=clip)
    pix.save(f"{out}/{tag}.png")
    doc.close()
print("ok")
