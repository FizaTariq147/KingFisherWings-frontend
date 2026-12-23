import fitz

page = fitz.open(
    r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf"
)[0]
# ETD value visual around x 415, y 208
band = fitz.Rect(400, 200, 480, 230)
print("band", band)
for i, drawing in enumerate(page.get_drawings()):
    rect = drawing.get("rect")
    if not rect or not rect.intersects(band):
        continue
    fill = drawing.get("fill")
    if fill and fill[0] > 0.95:
        print(i, tuple(round(v, 1) for v in rect), "fill", tuple(round(c, 2) for c in fill))
