import fitz
page = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/f8-debug.pdf")[0]
rows = []
for d in page.get_drawings():
    for item in d["items"]:
        if item[0] != "l":
            continue
        p1, p2 = item[1], item[2]
        if abs(p1.y - p2.y) > 0.8 or abs(p1.x - p2.x) < 80:
            continue
        y = round((p1.y + p2.y) / 2, 1)
        if 360 < y < 430:
            rows.append((y, round(min(p1.x, p2.x), 1), round(max(p1.x, p2.x), 1), round(d.get("width") or 0, 2), d.get("color")))
for row in sorted(set(rows)):
    print(row)
