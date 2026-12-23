import fitz
page = fitz.open(r"D:\KingFisherWings-frontend\reports\references\files\invoice-report-format-21-warehouse-invoice.pdf")[0]
for b in page.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for line in b["lines"]:
        for s in line["spans"]:
            t = (s.get("text") or "").strip()
            if not t:
                continue
            x0, y0, x1, y1 = s["bbox"]
            if 300 <= y0 <= 420 or y0 > 760:
                print(f"y={y0:.1f} x={x0:.1f}-{x1:.1f} {t}")
