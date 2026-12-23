import fitz

doc = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA.pdf")
page = doc[0]
clip = fitz.Rect(280, 20, 590, 110)
pix = page.get_pixmap(matrix=fitz.Matrix(2.4, 2.4), clip=clip, alpha=False)
pix.save("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/fix2/f6-head-tight.png")
doc.close()

doc = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf")
page = doc[0]
clip = fitz.Rect(400, 470, 590, 530)
pix = page.get_pixmap(matrix=fitz.Matrix(2.4, 2.4), clip=clip, alpha=False)
pix.save("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/fix2/f5-cargo-tight.png")
doc.close()

doc = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf")
page = doc[0]
print("f2 totals")
for block in page.get_text("dict")["blocks"]:
    if block.get("type") != 0:
        continue
    for line in block.get("lines", []):
        text = "".join(span["text"] for span in line["spans"]).strip()
        if "Total Amount" in text or text in {"(INR)", "(AED)"}:
            print(line["bbox"], text)
doc.close()

pin = fitz.open("reports/references/files/invoice-report-format-2-tax-invoice-india.pdf")
page = pin[0]
print("pin drawings", len(page.get_drawings()))
verts = []
for drawing in page.get_drawings():
    for item in drawing["items"]:
        if item[0] != "l":
            continue
        p1, p2 = item[1], item[2]
        if abs(p1.x - p2.x) < 0.4 and abs(p1.y - p2.y) > 20:
            verts.append((round(p1.x, 1), round(min(p1.y, p2.y), 1), round(max(p1.y, p2.y), 1)))
print("pin verticals", sorted(set(verts))[:40])
pin.close()
