import os
import fitz

path = r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\shared-fix\INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf"
out = r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\shared-fix"
doc = fitz.open(path)
page = doc[0]
# cargo header ~471 pymupdf y; value ~505
page.get_pixmap(matrix=fitz.Matrix(3, 3), clip=fitz.Rect(10, 460, 584, 530), alpha=False).save(
    os.path.join(out, "f5-cargo.png")
)
page.get_pixmap(matrix=fitz.Matrix(3, 3), clip=fitz.Rect(10, 300, 250, 370), alpha=False).save(
    os.path.join(out, "f5-charge-desc.png")
)
print("drawings covering cargo value band")
for d in page.get_drawings():
    r = d.get("rect")
    if not r:
        continue
    if r.y1 < 490 or r.y0 > 525:
        continue
    fill = d.get("fill")
    if fill and r.width > 30 and r.height > 4:
        print("fill", round(r.x0,1), round(r.y0,1), round(r.x1,1), round(r.y1,1), fill)
doc.close()
