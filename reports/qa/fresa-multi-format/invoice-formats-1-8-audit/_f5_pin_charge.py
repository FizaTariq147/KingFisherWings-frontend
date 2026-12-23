import fitz

path = r"D:\KingFisherWings-frontend\reports\references\files\invoice-report-format-5-tax-invoice-india.pdf"
doc = fitz.open(path)
page = doc[0]
print("page", page.rect)
print("--- charge text ---")
for b in page.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for line in b.get("lines", []):
        for s in line.get("spans", []):
            t = s["text"].strip()
            if not t:
                continue
            y = s["bbox"][1]
            if 280 < y < 430 and s["bbox"][0] < 230:
                print(f"y {s['bbox'][1]:.1f}-{s['bbox'][3]:.1f} x {s['bbox'][0]:.1f}-{s['bbox'][2]:.1f} size {s['size']:.1f} {t}")
print("--- H rules ---")
hs = []
for d in page.get_drawings():
    for item in d.get("items", []):
        if item[0] != "l":
            continue
        p1, p2 = item[1], item[2]
        if abs(p1.y - p2.y) < 0.8 and abs(p1.x - p2.x) > 40:
            y = p1.y
            if 280 < y < 430:
                hs.append((round(y, 1), round(min(p1.x, p2.x), 1), round(max(p1.x, p2.x), 1)))
for h in sorted(set(hs)):
    print(h)
page.get_pixmap(matrix=fitz.Matrix(2.2, 2.2), clip=fitz.Rect(12, 285, 582, 420), alpha=False).save(
    r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\shared-fix\f5-pin-charges.png"
)
doc.close()
