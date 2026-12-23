import fitz
from pathlib import Path

root = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit")
batch = root / "batch-now"
out = root / "batch-spots"
refs = Path("reports/references/files")

def render(pdf, dest, page=0):
    doc = fitz.open(pdf)
    doc[page].get_pixmap(matrix=fitz.Matrix(1.15, 1.15), alpha=False).save(dest)
    doc.close()

for serial, name in [
    (14, "invoice-report-format-14-invoice.pdf"),
    (22, "purchase-invoice-report-format-1.pdf"),
    (9, "invoice-report-format-9-standard-invoice-usa.pdf"),
]:
    render(refs / name, out / f"{serial:03d}-pin.jpg")

for serial in (20, 23, 24, 27, 94):
    pdf = next(batch.glob(f"{serial:03d}-*.pdf"))
    render(pdf, out / f"{serial:03d}-gen.jpg")
    print("===", serial, pdf.name)
    doc = fitz.open(pdf)
    text = doc[0].get_text()
    for needle in ("12,000.00", "2,191.80", "13,335.00", "HDFC", "Ocean Freight", "FREIGHT CHARGE", "4,200.00", "22,700"):
        if needle in text:
            print("  has", needle)
    print("  pages", doc.page_count)
    doc.close()
