import fitz
page = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf")[0]
# handling bbox y 467.8-475.6, x 22-49
clip = fitz.Rect(18, 455, 160, 485)
pix = page.get_pixmap(matrix=fitz.Matrix(3, 3), clip=clip, alpha=False)
pix.save("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/f8-handling.png")
# find dark horizontal runs
w, h = pix.width, pix.height
samples = pix.samples
def dark(x, y):
    i = (y * w + x) * 3
    return samples[i] < 80 and samples[i+1] < 80 and samples[i+2] < 80
print("handling crop", w, h)
for y in range(h):
    run = 0
    best = 0
    for x in range(w):
        if dark(x, y):
            run += 1
            best = max(best, run)
        else:
            run = 0
    if best > 40:
        print("dark row", y, "pdf_y", round(455 + y / 3, 1), "run", best)

page5 = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf")[0]
pix5 = page5.get_pixmap(matrix=fitz.Matrix(4, 4), clip=fitz.Rect(210, 330, 295, 360), alpha=False)
pix5.save("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/f5-qty.png")
