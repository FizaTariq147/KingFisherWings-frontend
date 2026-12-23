import fitz
page = fitz.open(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now\FIX-INVOICE_REPORT_FORMAT_14_INVOICE.pdf")[0]
print("GEN")
for w in sorted(page.get_text("words"), key=lambda w: (w[1], w[0])):
    if 180 <= w[1] <= 230 and w[0] > 280:
        print(f"  {w[1]:6.1f} {w[0]:6.1f} {w[4]}")
pin = fitz.open(r"D:\KingFisherWings-frontend\reports\references\files\invoice-report-format-14-invoice.pdf")[0]
print("PIN drawings meta")
for d in pin.get_drawings():
    r = d.get("rect")
    if r and 160 <= r.y0 <= 230 and r.x0 > 280:
        print(f"  {r.x0:.1f},{r.y0:.1f}-{r.x1:.1f},{r.y1:.1f}")
