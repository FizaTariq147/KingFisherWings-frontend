import fitz

pin = fitz.open("reports/references/files/invoice-report-format-5-tax-invoice-india.pdf")[0]
gen = fitz.open(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf"
)[0]


def spans(page, y0, y1):
    rows = []
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for l in b["lines"]:
            for s in l["spans"]:
                text = s["text"].strip()
                if not text:
                    continue
                top = s["bbox"][1]
                if y0 <= top <= y1:
                    rows.append(s)
    rows.sort(key=lambda s: (round(s["bbox"][1], 1), s["bbox"][0]))
    return rows


def rules(page, y0, y1):
    hs = []
    vs = []
    for d in page.get_drawings():
        for item in d.get("items", []):
            if item[0] == "l":
                p1, p2 = item[1], item[2]
                if abs(p1.y - p2.y) < 0.6 and y0 <= p1.y <= y1 and abs(p2.x - p1.x) > 40:
                    hs.append((round(p1.y, 2), round(min(p1.x, p2.x), 1), round(max(p1.x, p2.x), 1)))
                if abs(p1.x - p2.x) < 0.6 and min(p1.y, p2.y) <= y1 and max(p1.y, p2.y) >= y0:
                    vs.append((round(p1.x, 2), round(min(p1.y, p2.y), 2), round(max(p1.y, p2.y), 2)))
            elif item[0] == "re":
                r = item[1]
                if r.height < 2.2 and r.width > 40 and y0 <= r.y0 <= y1:
                    hs.append((round(r.y0, 2), round(r.x0, 1), round(r.x1, 1)))
                if r.width < 2.2 and r.height > 6 and r.y1 >= y0 and r.y0 <= y1:
                    vs.append((round(r.x0, 2), round(r.y0, 2), round(r.y1, 2)))
    return sorted(set(hs)), sorted(set(vs))


def report(label, page, y0, y1):
    print("====", label, "page", page.rect)
    for s in spans(page, y0, y1):
        b = s["bbox"]
        print(
            f"  x0={b[0]:7.2f} x1={b[2]:7.2f} top={b[1]:7.2f} bot={b[3]:7.2f} "
            f"sz={s['size']:5.2f} font={s['font'][:18]:18} {s['text']}"
        )
    hs, vs = rules(page, y0 - 8, y1 + 40)
    print("-- horizontal")
    for item in hs:
        print(" ", item)
    print("-- vertical count", len(vs))
    xs = sorted({v[0] for v in vs})
    print("  xs", xs)
    # longest verticals in band
    for v in vs:
        if v[2] - v[1] > 18:
            print("  v", v)


report("PIN", pin, 300, 400)
report("GEN", gen, 310, 430)

print("==== GEN cargo")
for s in spans(gen, 460, 530):
    b = s["bbox"]
    print(f"  x0={b[0]:7.2f} top={b[1]:7.2f} sz={s['size']:5.2f} {s['text']}")

out = "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix"
# High-res charge rows for visual compare. Pin two-line row is the second data row.
pin.get_pixmap(matrix=fitz.Matrix(3.2, 3.2), clip=fitz.Rect(12, 332, 582, 362)).save(
    f"{out}/F5-pin-row-hi.png"
)
gen.get_pixmap(matrix=fitz.Matrix(3.2, 3.2), clip=fitz.Rect(12, 328, 582, 362)).save(
    f"{out}/F5-gen-row-hi.png"
)
pin.get_pixmap(matrix=fitz.Matrix(2.6, 2.6), clip=fitz.Rect(12, 300, 582, 430)).save(
    f"{out}/F5-pin-table-hi.png"
)
gen.get_pixmap(matrix=fitz.Matrix(2.6, 2.6), clip=fitz.Rect(12, 310, 582, 450)).save(
    f"{out}/F5-gen-table-hi.png"
)
print("wrote crops")
