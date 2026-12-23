import fitz
from pathlib import Path
root = Path(r"D:\KingFisherWings-frontend\reports\references\files")
for name, ylo, yhi in [
    ("invoice-report-format-8-standard-invoice-arabic.pdf", 500, 842),
    ("invoice-report-format-12-standard-invoice-preprinted.pdf", 620, 793),
    ("invoice-report-format-15-invoice-fcy.pdf", 760, 842),
    ("invoice-report-format-18-land-freight-transportation-invoice.pdf", 260, 300),
    ("invoice-report-format-20-tax-invoice-india.pdf", 480, 520),
]:
    page = fitz.open(root / name)[0]
    print("====", name, page.rect)
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for line in b["lines"]:
            for s in line["spans"]:
                t = (s.get("text") or "").strip()
                if not t:
                    continue
                x0, y0, x1, y1 = s["bbox"]
                if ylo <= y0 <= yhi:
                    print(f"  y={y0:.1f} x={x0:.1f}-{x1:.1f} sz={s['size']:.1f} {t}")
