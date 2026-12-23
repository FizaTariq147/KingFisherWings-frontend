import fitz
base = r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now"
for code in ["INVOICE_REPORT_FORMAT_15_INVOICE_FCY", "INVOICE_REPORT_FORMAT_17_INVOICE_JASPER"]:
    page = fitz.open(f"{base}\\FIX-{code}.pdf")[0]
    print("\n", code)
    for w in sorted(page.get_text("words"), key=lambda w: (w[1], w[0])):
        if 270 <= w[1] <= 450:
            print(f"  {w[1]:6.1f} {w[0]:6.1f} {w[4]}")
