import fitz
from pathlib import Path

path = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/LEFTOVER_INVOICE_FORMAT14_JASPER.pdf")
page = fitz.open(path)[0]
print("page", page.rect)
for b in page.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for line in b["lines"]:
        for span in line["spans"]:
            t = span["text"].strip()
            if not t:
                continue
            y0 = span["bbox"][1]
            if 180 < y0 < 520:
                print(
                    f"{y0:6.1f}-{span['bbox'][3]:6.1f} x={span['bbox'][0]:6.1f} "
                    f"sz={span['size']:.1f} {t!r}"
                )
print("--- H ---")
seen = set()
for d in page.get_drawings():
    for item in d["items"]:
        if item[0] != "l":
            continue
        p1, p2 = item[1], item[2]
        if abs(p1.y - p2.y) > 0.8 or abs(p1.x - p2.x) < 80:
            continue
        y = round(p1.y, 1)
        if 250 < y < 500 and y not in seen:
            seen.add(y)
            print(f"y={y} x={min(p1.x,p2.x):.1f}-{max(p1.x,p2.x):.1f}")
