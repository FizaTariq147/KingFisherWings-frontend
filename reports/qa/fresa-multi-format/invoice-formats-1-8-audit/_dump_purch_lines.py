import fitz
doc = fitz.open(r"reports/references/files/purchase-invoice-report-format-1.pdf")
page = doc[0]
print("lines")
for d in page.get_drawings():
    r = d.get("rect")
    if not r:
        continue
    if r.y1 < 165 or r.y0 > 280:
        continue
    if r.width < 2 and r.height < 2:
        continue
    print(f"{r.x0:.1f},{r.y0:.1f}-{r.x1:.1f},{r.y1:.1f} w={r.width:.1f} h={r.height:.1f}")
doc.close()
