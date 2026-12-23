import fitz
doc = fitz.open("reports/references/files/standard_invoice_rpm_ref_79.pdf")
for i, page in enumerate(doc):
    pix = page.get_pixmap(matrix=fitz.Matrix(0.4, 0.4), alpha=False)
    dark = 0
    total = pix.width * pix.height
    # sample grid
    for y in range(0, pix.height, 4):
        for x in range(0, pix.width, 4):
            r, g, b = pix.pixel(x, y)
            if r < 250 or g < 250 or b < 250:
                dark += 1
    print(i, pix.width, pix.height, "dark samples", dark, "images", len(page.get_images()))
pix = doc[0].get_pixmap(matrix=fitz.Matrix(1.2, 1.2), alpha=False)
pix.save("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/batch-spots/056-pin.png")
