import fitz

out = "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix"
gen = fitz.open(f"{out}/INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf")[0]
gen.get_pixmap(matrix=fitz.Matrix(5, 5), clip=fitz.Rect(246, 332, 406, 358)).save(f"{out}/F5-gen-amt-clip.png")
print("cargo")
for b in gen.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for l in b["lines"]:
        for s in l["spans"]:
            text = s["text"].strip()
            if text in {"2.000", "200.000", "0.660", "0.66"} or "Volume Weight" in text:
                if 470 <= s["bbox"][1] <= 530:
                    print(f"  {s['bbox'][0]:7.2f} {s['bbox'][1]:7.2f} {s['size']:4.1f} {text}")
print("charge rules")
hs = set()
for d in gen.get_drawings():
    for item in d.get("items", []):
        if item[0] == "l":
            p1, p2 = item[1], item[2]
            if abs(p1.y - p2.y) < 0.4 and 330 <= p1.y <= 362 and abs(p2.x - p1.x) > 200:
                hs.add(round(p1.y, 2))
print(sorted(hs))
