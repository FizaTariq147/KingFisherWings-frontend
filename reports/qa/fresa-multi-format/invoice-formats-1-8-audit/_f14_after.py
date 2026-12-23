import fitz
page = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/LEFTOVER_INVOICE_FORMAT14_JASPER.pdf")[0]
for b in page.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for line in b["lines"]:
        for span in line["spans"]:
            t = span["text"].strip()
            if not t:
                continue
            y = span["bbox"][1]
            if 230 < y < 370 or "676876" in t or "Pieces" in t or t in {"2", "200"}:
                print(f"{y:6.1f} x={span['bbox'][0]:6.1f} sz={span['size']:.1f} {t!r}")
print("--- rules ---")
seen=set()
for d in page.get_drawings():
    for item in d["items"]:
        if item[0] != "l":
            continue
        p1, p2 = item[1], item[2]
        if abs(p1.y-p2.y)>0.8 or abs(p1.x-p2.x)<80:
            continue
        y=round(p1.y,1)
        if 320 < y < 380 and y not in seen:
            seen.add(y)
            print("H", y)
