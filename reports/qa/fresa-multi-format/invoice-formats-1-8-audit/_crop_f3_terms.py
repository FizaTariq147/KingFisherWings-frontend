import fitz
doc = fitz.open(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/003-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf")
pix = doc[0].get_pixmap(matrix=fitz.Matrix(2.2, 2.2), clip=fitz.Rect(8, 528, 590, 720))
pix.save(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/section/t-f3-terms.png")
doc.close()
print("ok")
