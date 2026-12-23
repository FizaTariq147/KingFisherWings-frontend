import fitz
page = fitz.open(r"D:\KingFisherWings-frontend\reports\references\files\invoice-report-format-19-debit-note-vietnam.pdf")[0]
print(page.rect)
for w in sorted(page.get_text("words"), key=lambda w: (w[1], w[0])):
    if w[1] < 190:
        print(f"  {w[1]:6.1f}-{w[3]:6.1f} {w[0]:6.1f} {w[4]}")
gen = fitz.open(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now\FIX-INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM.pdf")[0]
print("GEN")
for w in sorted(gen.get_text("words"), key=lambda w: (w[1], w[0])):
    if w[1] < 200:
        print(f"  {w[1]:6.1f} {w[0]:6.1f} {w[4]}")
