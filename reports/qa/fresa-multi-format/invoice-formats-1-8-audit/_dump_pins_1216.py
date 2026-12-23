import fitz

for name in [
    r"D:\KingFisherWings-frontend\reports\references\files\invoice-report-format-12-standard-invoice-preprinted.pdf",
    r"D:\KingFisherWings-frontend\reports\references\files\invoice-report-format-16-standard-tax-invoice-preprinted.pdf",
]:
    doc = fitz.open(name)
    page = doc[0]
    print(f"\n=== {name.split(chr(92))[-1]} page {page.rect.width:.1f}x{page.rect.height:.1f} rot {page.rotation} ===")
    words = page.get_text("words")
    words.sort(key=lambda w: (round(w[1], 1), w[0]))
    for w in words:
        print(f"  {w[1]:6.1f}-{w[3]:6.1f} {w[0]:6.1f} {w[4]}")
    print("DRAWINGS")
    for d in page.get_drawings():
        r = d.get("rect")
        if not r:
            continue
        if r.height < 2 or r.width > 40:
            print(f"  rect {r.x0:.1f},{r.y0:.1f}-{r.x1:.1f},{r.y1:.1f} w {r.width:.1f} h {r.height:.1f}")
