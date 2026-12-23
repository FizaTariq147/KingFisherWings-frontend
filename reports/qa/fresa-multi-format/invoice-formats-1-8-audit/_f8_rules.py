import fitz
page = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf")[0]
for b in page.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for line in b["lines"]:
        for span in line["spans"]:
            t = span["text"].strip()
            if t.startswith("Ocean") or t == "handling" or t == "12,000.00":
                if 420 < span["bbox"][1] < 470:
                    print(f"{t!r} y={span['bbox'][1]:.1f}-{span['bbox'][3]:.1f} sz={span['size']:.2f}")
seen=set()
for d in page.get_drawings():
    for item in d["items"]:
        if item[0] != "l":
            continue
        p1, p2 = item[1], item[2]
        if abs(p1.y-p2.y)>0.8 or abs(p1.x-p2.x)<80:
            continue
        y=round(p1.y,1)
        if 420 < y < 480 and y not in seen:
            seen.add(y)
            print("H", y)
