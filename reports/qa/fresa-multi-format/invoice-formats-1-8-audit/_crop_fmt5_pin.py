import fitz
from pathlib import Path

out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now")
doc = fitz.open("reports/references/files/invoice-report-format-5-tax-invoice-india.pdf")
page = doc[0]
page.get_pixmap(matrix=fitz.Matrix(1.5, 1.5), clip=fitz.Rect(0, 140, 595, 360), alpha=False).save(
    out / "pin-fmt5-meta.png"
)
page.get_pixmap(matrix=fitz.Matrix(1.5, 1.5), alpha=False).save(out / "pin-fmt5-full.png")
print("fmt5 pin", page.rect)
