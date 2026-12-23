import fitz
base = r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now"
for code, y0, y1 in [
    ("INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED", 660, 750),
    ("INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA", 140, 250),
    ("INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA", 470, 520),
    ("INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA", 190, 230),
    ("INVOICE_REPORT_FORMAT_14_INVOICE", 195, 220),
]:
    page = fitz.open(f"{base}\\FIX-{code}.pdf")[0]
    print("\n", code, y0, y1)
    for w in sorted(page.get_text("words"), key=lambda w: (w[1], w[0])):
        if y0 <= w[1] <= y1:
            print(f"  {w[1]:6.1f} {w[0]:6.1f} {w[4]}")
