import fitz

pin = fitz.open("reports/references/files/invoice-report-format-5-tax-invoice-india.pdf")[0]
gen = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf")[0]

def dump(label, page, y0, y1):
    print("====", label)
    print("-- spans")
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for l in b["lines"]:
            for s in l["spans"]:
                top = s["bbox"][1]
                if y0 <= top <= y1 and s["text"].strip():
                    print(
                        f"  x={s['bbox'][0]:7.2f} y={s['bbox'][1]:7.2f} "
                        f"bot={s['bbox'][3]:7.2f} sz={s['size']:5.2f} {s['text']}"
                    )
    hs = []
    vs = []
    for d in page.get_drawings():
        for item in d.get("items", []):
            if item[0] == "l":
                p1, p2 = item[1], item[2]
                if abs(p1.y - p2.y) < 0.8 and y0 - 20 <= p1.y <= y1 + 20:
                    hs.append(round(p1.y, 2))
                if abs(p1.x - p2.x) < 0.8 and min(p1.y, p2.y) < y1 + 10 and max(p1.y, p2.y) > y0 - 10:
                    vs.append((round(p1.x, 2), round(min(p1.y, p2.y), 2), round(max(p1.y, p2.y), 2)))
            elif item[0] == "re":
                r = item[1]
                if r.height < 3 and r.width > 20 and y0 - 20 <= r.y0 <= y1 + 20:
                    hs.append(round(r.y0, 2))
                if r.width < 3 and r.height > 8 and r.y1 >= y0 - 10 and r.y0 <= y1 + 10:
                    vs.append((round(r.x0, 2), round(r.y0, 2), round(r.y1, 2)))
    print("-- h", sorted(set(hs)))
    print("-- v", sorted(set(vs))[:40])

dump("PIN charge", pin, 280, 380)
dump("GEN charge", gen, 280, 400)

pin.get_pixmap(matrix=fitz.Matrix(2.2, 2.2), clip=fitz.Rect(10, 290, 585, 380)).save(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/F5-pin-charge-now.png"
)
gen.get_pixmap(matrix=fitz.Matrix(2.2, 2.2), clip=fitz.Rect(10, 290, 585, 390)).save(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/F5-gen-charge-now.png"
)
