import fitz
page = fitz.open(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now\FIX-INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED.pdf")[0]
print("page", page.rect)
for w in sorted(page.get_text("words"), key=lambda w: (w[1], w[0])):
    if w[1] > 640:
        print(f"  {w[1]:6.1f} {w[0]:6.1f} {w[4]}")
