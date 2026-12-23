import fitz
page = fitz.open(r"D:\KingFisherWings-frontend\reports\references\files\invoice-report-format-18-land-freight-transportation-invoice.pdf")[0]
print("page", page.rect)
print("HLINES")
for d in page.get_drawings():
    r = d.get("rect")
    if not r:
        continue
    if r.y0 > 250 and r.y0 < 360 and (r.width > 40 or r.height > 20):
        print(f"  {r.x0:.1f},{r.y0:.1f} {r.x1:.1f},{r.y1:.1f} w={r.width:.1f} h={r.height:.1f}")
