import fitz
from pathlib import Path

out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/now")
for tag, path in (
    ("f2m", "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf"),
    ("f2p", "reports/references/files/invoice-report-format-2-tax-invoice-india.pdf"),
):
    doc = fitz.open(path)
    page = doc[0]
    # visual bands: letterhead, meta, charge header+row, terms
    clips = {
        "head": fitz.Rect(0, 0, 842, 110),
        "meta": fitz.Rect(0, 100, 842, 220),
        "charge": fitz.Rect(0, 200, 842, 310),
        "foot": fitz.Rect(0, 360, 842, 520),
    }
    for name, clip in clips.items():
        pix = page.get_pixmap(matrix=fitz.Matrix(1.8, 1.8), clip=clip, alpha=False)
        pix.save(out / f"{tag}-{name}.png")
    doc.close()
print("ok")
