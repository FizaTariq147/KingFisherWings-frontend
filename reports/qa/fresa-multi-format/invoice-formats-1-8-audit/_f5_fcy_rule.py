import fitz
gen = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf")[0]
xs = set()
for d in gen.get_drawings():
    for item in d.get("items", []):
        if item[0] == "l":
            p1, p2 = item[1], item[2]
            if abs(p1.x - p2.x) < 0.6 and min(p1.y, p2.y) < 350 and max(p1.y, p2.y) > 340:
                if 350 <= p1.x <= 420:
                    xs.add(round(p1.x, 2))
        elif item[0] == "re":
            r = item[1]
            if r.width < 2 and r.y0 < 350 and r.y1 > 340 and 350 <= r.x0 <= 420:
                xs.add(round(r.x0, 2))
print("rules", sorted(xs))
for b in gen.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for l in b["lines"]:
        for s in l["spans"]:
            if 338 <= s["bbox"][1] <= 352 and s["bbox"][0] > 350:
                print(round(s["bbox"][0], 2), round(s["bbox"][2], 2), s["size"], repr(s["text"]))
