import fitz

pin = fitz.open("reports/references/files/invoice-report-format-5-tax-invoice-india.pdf")[0]
gen = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf")[0]

def dump(label, page, y0, y1):
    print("====", label, "page", page.rect)
    print("-- words")
    for w in page.get_text("words"):
        if y0 <= w[1] <= y1:
            print(f"  {w[0]:7.2f} {w[1]:7.2f} {w[2]:7.2f} {w[3]:7.2f} {w[4]}")
    print("-- drawings hlines/vlines")
    hs, vs = [], []
    for d in page.get_drawings():
        for item in d.get("items", []):
            if item[0] == "l":
                p1, p2 = item[1], item[2]
                if abs(p1.y - p2.y) < 0.6 and y0 - 8 <= p1.y <= y1 + 8:
                    hs.append((round(min(p1.x, p2.x), 2), round(max(p1.x, p2.x), 2), round(p1.y, 2)))
                if abs(p1.x - p2.x) < 0.6 and min(p1.y, p2.y) <= y1 + 8 and max(p1.y, p2.y) >= y0 - 8:
                    vs.append((round(p1.x, 2), round(min(p1.y, p2.y), 2), round(max(p1.y, p2.y), 2)))
            elif item[0] == "re":
                r = item[1]
                if r.y1 >= y0 - 8 and r.y0 <= y1 + 8 and r.height < 40:
                    print(f"  re {r.x0:.2f} {r.y0:.2f} {r.x1:.2f} {r.y1:.2f}")
    print("  h", sorted(set(hs), key=lambda t: t[2]))
    print("  v", sorted(set(vs)))

dump("PIN", pin, 470, 560)
dump("GEN", gen, 470, 560)

# also dump span font sizes in charge band
print("==== PIN spans")
for b in pin.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for l in b["lines"]:
        for s in l["spans"]:
            if 470 <= s["bbox"][1] <= 560:
                print(f"  {s['bbox'][0]:7.2f} {s['bbox'][1]:7.2f} {s['size']:5.2f} {s['font']} {s['text']}")
print("==== GEN spans")
for b in gen.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for l in b["lines"]:
        for s in l["spans"]:
            if 470 <= s["bbox"][1] <= 560:
                print(f"  {s['bbox'][0]:7.2f} {s['bbox'][1]:7.2f} {s['size']:5.2f} {s['font']} {s['text']}")
