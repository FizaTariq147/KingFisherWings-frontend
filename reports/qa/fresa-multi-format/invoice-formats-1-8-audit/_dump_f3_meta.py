import fitz

page = fitz.open(
    r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf"
)[0]
print("size", page.rect)
for block in page.get_text("dict")["blocks"]:
    if block.get("type") != 0:
        continue
    for line in block.get("lines", []):
        for span in line.get("spans", []):
            text = span["text"].strip()
            if not text:
                continue
            x0, y0, x1, y1 = span["bbox"]
            if y0 < 110 or y0 > 320:
                continue
            print(f"{text!r:42} ({x0:.1f},{y0:.1f}) color={span.get('color')} size={span.get('size'):.1f}")

print("--- fills near meta ---")
for drawing in page.get_drawings():
    rect = drawing.get("rect")
    fill = drawing.get("fill")
    if not fill or not rect:
        continue
    if rect.y0 > 520 and rect.y1 < 760 and rect.width > 200:
        print(tuple(round(v, 1) for v in rect), tuple(round(c, 3) for c in fill))
