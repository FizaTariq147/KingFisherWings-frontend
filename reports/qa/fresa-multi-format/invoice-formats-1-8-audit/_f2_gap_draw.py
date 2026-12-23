import fitz

doc = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf")
page = doc[0]
mat = page.rotation_matrix
band = fitz.Rect(308, 386, 348, 410)
print("gap band", band)
for i, d in enumerate(page.get_drawings()):
    r = d.get("rect")
    if not r:
        continue
    vis = r * mat
    if vis.intersects(band):
        print(
            i,
            "vis",
            tuple(round(v, 1) for v in vis),
            "fill",
            d.get("fill"),
            "color",
            d.get("color"),
            "width",
            d.get("width"),
        )
doc.close()
