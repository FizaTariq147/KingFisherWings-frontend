import fitz

doc = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf")
page = doc[0]
# visual terms band
band = fitz.Rect(300, 384, 820, 412)
print("drawings overlapping terms gap")
for i, d in enumerate(page.get_drawings()):
    r = d.get("rect")
    if not r or not r.intersects(band):
        continue
    fill = d.get("fill")
    color = d.get("color")
    if r.width < 2 and r.height < 2:
        continue
    print(f"{i} {tuple(round(v,1) for v in r)} fill={fill} color={color} w={r.width:.1f} h={r.height:.1f}")
doc.close()
