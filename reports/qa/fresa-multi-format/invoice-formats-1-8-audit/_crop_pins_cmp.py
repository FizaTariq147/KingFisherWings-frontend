import fitz
from pathlib import Path

out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/defects")
pins = {
    "pin7": "reports/references/files/invoice-report-format-7-simple-invoice.pdf",
    "pin1": "reports/references/files/invoice-report-format-1-tax-invoice-india.pdf",
    "pin2": "reports/references/files/invoice-report-format-2-tax-invoice-india.pdf",
    "pin14": "reports/references/files/invoice-report-format-14-invoice.pdf",
    "pin8": "reports/references/files/invoice-report-format-8-standard-invoice-arabic.pdf",
    "pin9": "reports/references/files/invoice-report-format-9-standard-invoice-usa.pdf",
}
for name, path in pins.items():
    p = Path(path)
    if not p.exists():
        print("missing", path)
        continue
    doc = fitz.open(p)
    page = doc[0]
    pix = page.get_pixmap(matrix=fitz.Matrix(1.05, 1.05), alpha=False)
    pix.save(out / f"{name}-full.png")
    print(name, page.rotation, page.rect, "pages", doc.page_count)
    doc.close()
