import fitz
from pathlib import Path

pins = {
    "15": Path(r"D:\KingFisherWings-frontend\reports\references\files\invoice-report-format-15-invoice-fcy.pdf"),
    "17": Path(r"D:\KingFisherWings-frontend\reports\references\files\invoice-report-format-17-invoice-jasper.pdf"),
    "14": Path(r"D:\KingFisherWings-frontend\reports\references\files\invoice-report-format-14-invoice.pdf"),
    "18": Path(r"D:\KingFisherWings-frontend\reports\references\files\invoice-report-format-18-land-freight-transportation-invoice.pdf"),
    "20": Path(r"D:\KingFisherWings-frontend\reports\references\files\invoice-report-format-20-tax-invoice-india.pdf"),
}
out = []
for tag, path in pins.items():
    page = fitz.open(path)[0]
    out.append("=" * 60)
    out.append(f"PIN {tag} {page.rect}")
    rows = []
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for line in b["lines"]:
            for s in line["spans"]:
                t = (s.get("text") or "").strip()
                if not t:
                    continue
                x0, y0, x1, y1 = s["bbox"]
                if 250 <= y0 <= 520 or tag in ("18", "20") and 250 <= y0 <= 450:
                    rows.append((round(y0, 1), round(x0, 1), round(x1, 1), round(s["size"], 1), t))
    for row in sorted(rows):
        out.append(f"  y={row[0]:6.1f} x={row[1]:6.1f}-{row[2]:6.1f} sz={row[3]:4.1f} {row[4]}")
Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\_dump_cargo_pins.txt").write_text(
    "\n".join(out), encoding="utf-8"
)
print("ok", len(out))
