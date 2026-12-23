import fitz
from pathlib import Path
refs = Path(r"D:\KingFisherWings-frontend\reports\references\files")
for path in sorted(refs.glob("invoice-report-format-*.pdf")):
    page = fitz.open(path)[0]
    h = page.rect.height
    print("====", path.name, f"{page.rect.width:.0f}x{h:.1f}")
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for line in b["lines"]:
            for s in line["spans"]:
                t = (s.get("text") or "").strip()
                if not t:
                    continue
                x0, y0, x1, y1 = s["bbox"]
                if y0 > h - 55:
                    print(f"  y={y0:.1f} x={x0:.1f}-{x1:.1f} sz={s['size']:.1f} {t}")
