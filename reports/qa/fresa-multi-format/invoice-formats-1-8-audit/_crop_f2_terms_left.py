import fitz
from pathlib import Path
out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/now")
doc = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf")
page = doc[0]
pix = page.get_pixmap(matrix=fitz.Matrix(2.4, 2.4), clip=fitz.Rect(16, 378, 360, 420), alpha=False)
pix.save(out / "f2-terms-left.png")
pix = page.get_pixmap(matrix=fitz.Matrix(2.4, 2.4), clip=fitz.Rect(300, 378, 842, 420), alpha=False)
pix.save(out / "f2-terms-right.png")
doc.close()
print("ok")
