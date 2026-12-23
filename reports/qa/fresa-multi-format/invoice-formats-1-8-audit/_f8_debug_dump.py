import fitz
page = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/f8-debug.pdf")[0]
print("page", page.rect)
for b in page.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for line in b["lines"]:
        for span in line["spans"]:
            t = span["text"].strip()
            y = span["bbox"][1]
            if not t:
                continue
            if 390 < y < 500 or "Ocean" in t or t == "handling" or "12,000" in t or "Charge" in t:
                print(f"{t!r} x={span['bbox'][0]:.1f} y={y:.1f}-{span['bbox'][3]:.1f} sz={span['size']:.2f}")
seen=set()
for d in page.get_drawings():
    for item in d["items"]:
        if item[0] != "l":
            continue
        p1, p2 = item[1], item[2]
        if abs(p1.y-p2.y)>0.8 or abs(p1.x-p2.x)<80:
            continue
        y=round(p1.y,1)
        if 390 < y < 500 and y not in seen:
            seen.add(y)
            print("H", y, "x", round(min(p1.x,p2.x),1), round(max(p1.x,p2.x),1))
