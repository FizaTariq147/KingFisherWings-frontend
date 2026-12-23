import fitz
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend")
gen = root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now"
pins = root / "reports/references/files"
out = root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/focus"
out.mkdir(parents=True, exist_ok=True)

jobs = [
    ("12", "invoice-report-format-12-standard-invoice-preprinted.pdf", [(0, 600, 615, 793), (0, 140, 615, 280)]),
    ("13", "invoice-report-format-13-standard-invoice-usa.pdf", [(0, 100, 594, 280), (0, 400, 594, 470), (0, 760, 594, 842)]),
    ("16", "invoice-report-format-16-standard-tax-invoice-preprinted.pdf", [(0, 430, 595, 560), (0, 90, 595, 280), (0, 300, 595, 450)]),
    ("4", "invoice-report-format-4-standard-tax-invoice.pdf", [(0, 400, 595, 560), (0, 140, 595, 280)]),
    ("8", "invoice-report-format-8-standard-invoice-arabic.pdf", [(0, 520, 595, 680), (0, 230, 595, 360)]),
    ("10", "invoice-report-format-10-standard-invoice.pdf", [(0, 420, 595, 560), (0, 140, 595, 280)]),
    ("11", "invoice-report-format-11-standard-invoice-land.pdf", [(0, 140, 594, 340), (0, 520, 594, 680)]),
    ("20", "invoice-report-format-20-tax-invoice-india.pdf", [(0, 140, 594, 320), (0, 300, 594, 430)]),
    ("21", "invoice-report-format-21-warehouse-invoice.pdf", [(0, 140, 594, 280), (0, 300, 594, 430), (0, 410, 594, 560)]),
    ("3", "invoice-report-format-3-summary-invoice.pdf", [(0, 140, 594, 320), (0, 520, 594, 700)]),
    ("6", "invoice-report-format-6-simple-invoice-(india).pdf", [(0, 90, 594, 250), (0, 680, 594, 780)]),
    ("9", "invoice-report-format-9-standard-invoice-usa.pdf", [(0, 140, 595, 360), (0, 520, 595, 680)]),
    ("1", "invoice-report-format-1-tax-invoice-india.pdf", [(0, 90, 594, 280), (0, 280, 594, 430)]),
    ("5", "invoice-report-format-5-tax-invoice-india.pdf", [(0, 90, 594, 280), (0, 760, 594, 842)]),
    ("7", "invoice-report-format-7-simple-invoice.pdf", [(0, 90, 594, 250), (0, 500, 594, 680)]),
    ("18", "invoice-report-format-18-land-freight-transportation-invoice.pdf", [(0, 90, 594, 280), (0, 250, 594, 400), (0, 760, 594, 842)]),
    ("19", "invoice-report-format-19-debit-note-vietnam.pdf", [(0, 90, 594, 280), (0, 250, 594, 400)]),
    ("14", "invoice-report-format-14-invoice.pdf", [(0, 140, 595, 280), (0, 360, 595, 460)]),
    ("15", "invoice-report-format-15-invoice-fcy.pdf", [(0, 140, 595, 280)]),
    ("17", "invoice-report-format-17-invoice-jasper.pdf", [(0, 140, 595, 280)]),
]

for tag, pin_name, bands in jobs:
    gens = list(gen.glob(f"FIX-INVOICE_REPORT_FORMAT_{tag}_*.pdf"))
    if not gens:
        print("missing", tag)
        continue
    pin_page = fitz.open(pins / pin_name)[0]
    gen_page = fitz.open(gens[0])[0]
    for i, (x0, y0, x1, y1) in enumerate(bands):
        pin_page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=fitz.Rect(x0, y0, min(x1, pin_page.rect.width), min(y1, pin_page.rect.height)), alpha=False).save(out / f"p{tag}-{i}.png")
        gen_page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=fitz.Rect(x0, y0, min(x1, gen_page.rect.width), min(y1, gen_page.rect.height)), alpha=False).save(out / f"g{tag}-{i}.png")
print("ok")
