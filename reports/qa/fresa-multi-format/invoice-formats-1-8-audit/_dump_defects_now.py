import fitz
from pathlib import Path

src = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")

def dump(code, y0, y1):
    path = src / f"FIX-{code}.pdf"
    page = fitz.open(path)[0]
    print(f"\n=== {code} {page.rect.height:.1f} ===")
    words = page.get_text("words")
    words.sort(key=lambda w: (round(w[1], 1), w[0]))
    for w in words:
        if y0 <= w[1] <= y1:
            print(f"  {w[1]:6.1f} {w[0]:6.1f}-{w[2]:6.1f} {w[4]}")

dump("INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA", 300, 380)
dump("INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA", 200, 280)
dump("INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA", 160, 280)
dump("INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED", 680, 793)
dump("INVOICE_REPORT_FORMAT_14_INVOICE", 150, 230)
dump("INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE", 520, 640)
dump("INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM", 140, 280)
dump("INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE", 760, 842)
