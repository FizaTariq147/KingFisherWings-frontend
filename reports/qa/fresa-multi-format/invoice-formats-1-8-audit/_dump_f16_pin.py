import fitz
doc = fitz.open(r"D:\KingFisherWings-frontend\reports\references\files\invoice-report-format-16-standard-tax-invoice-preprinted.pdf")
page = doc[0]
print(page.rect)
words = page.get_text("words")
words.sort(key=lambda w: (round(w[1], 1), w[0]))
for w in words:
    if 280 <= w[1] <= 390:
        print(f"  {w[1]:6.1f}-{w[3]:6.1f} {w[0]:6.1f} {w[4]}")
