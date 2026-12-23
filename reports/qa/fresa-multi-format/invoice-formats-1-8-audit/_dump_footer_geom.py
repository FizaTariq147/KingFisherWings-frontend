import fitz
from pathlib import Path

ROOT = Path(r"D:\KingFisherWings-frontend")
pairs = [
    ("p5", ROOT / "reports/references/files/invoice-report-format-5-tax-invoice-india.pdf"),
    ("g5", ROOT / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf"),
    ("p12", ROOT / "reports/references/files/invoice-report-format-12-standard-invoice-preprinted.pdf"),
    ("g12", ROOT / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED.pdf"),
]
lines = []
for tag, path in pairs:
    doc = fitz.open(path)
    page = doc[0]
    lines.append(f"\n== {tag} drawings ==")
    for d in page.get_drawings():
        r = d.get("rect")
        if not r:
            continue
        if tag.endswith("5") and r.y0 < 780:
            continue
        if tag.endswith("12") and (r.y1 < 590 or r.y0 > 680):
            continue
        lines.append(
            f"{r.x0:.1f},{r.y0:.1f}-{r.x1:.1f},{r.y1:.1f} fill={d.get('fill')} color={d.get('color')} w={d.get('width')}"
        )
    doc.close()
out = ROOT / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/cmp/footer-geom.txt"
out.write_text("\n".join(lines), encoding="utf-8")
print(out)
