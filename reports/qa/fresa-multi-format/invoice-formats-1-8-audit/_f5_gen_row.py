import fitz

path = r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\shared-fix\INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf"
page = fitz.open(path)[0]
print("rules")
seen = set()
for d in page.get_drawings():
    for item in d.get("items", []):
        if item[0] != "l":
            continue
        p1, p2 = item[1], item[2]
        if abs(p1.y - p2.y) < 0.8 and abs(p1.x - p2.x) > 80:
            y = round(p1.y, 1)
            if 300 < y < 380:
                seen.add(y)
print(sorted(seen))
print("text")
for b in page.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for line in b.get("lines", []):
        for s in line.get("spans", []):
            t = s["text"].strip()
            if t and 300 < s["bbox"][1] < 370 and s["bbox"][0] < 140:
                print(round(s["bbox"][1], 1), round(s["size"], 1), t)
