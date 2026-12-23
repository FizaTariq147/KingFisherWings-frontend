import fitz
from pathlib import Path
from datetime import datetime

pdf = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf")
print("mtime", datetime.fromtimestamp(pdf.stat().st_mtime))
out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/now")
doc = fitz.open(pdf)
page = doc[0]
for name, clip in {
    "terms": fitz.Rect(0, 370, 842, 450),
    "charge2": fitz.Rect(0, 210, 842, 300),
    "cargo2": fitz.Rect(0, 330, 842, 380),
}.items():
    pix = page.get_pixmap(matrix=fitz.Matrix(2.0, 2.0), clip=clip, alpha=False)
    pix.save(out / f"f2-{name}.png")
doc.close()
print("ok")
