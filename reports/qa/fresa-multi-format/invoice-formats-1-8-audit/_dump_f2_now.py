import fitz

pdf = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf"
doc = fitz.open(pdf)
page = doc[0]
print("rot", page.rotation, "rect", page.rect)
print("--- spans ---")
for block in page.get_text("dict")["blocks"]:
    if block.get("type") != 0:
        continue
    for line in block.get("lines", []):
        for span in line.get("spans", []):
            text = span["text"].strip()
            if not text:
                continue
            x0, y0, x1, y1 = span["bbox"]
            print(f"{text!r:48} ({x0:.1f},{y0:.1f},{x1:.1f},{y1:.1f}) dir={line.get('dir')}")

print("--- drawings after 370 ---")
draws = page.get_drawings()
print("count", len(draws))
for i, drawing in enumerate(draws):
    if i < 370:
        continue
    rect = drawing.get("rect")
    print(i, tuple(round(v, 1) for v in rect), drawing.get("fill"), drawing.get("color"))
