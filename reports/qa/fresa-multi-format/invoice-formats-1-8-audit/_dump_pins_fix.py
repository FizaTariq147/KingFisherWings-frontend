import fitz
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\references\files")
pins = {
    "12": "invoice-report-format-12-standard-invoice-(preprinted).pdf",
    "14": "invoice-report-format-14-invoice.pdf",
    "16": "invoice-report-format-16-standard-tax-invoice-(preprinted).pdf",
    "20": "invoice-report-format-20-tax-invoice-india.pdf",
    "10": "invoice-report-format-10-standard-invoice.pdf",
    "17": "invoice-report-format-17-invoice-jasper.pdf",
    "3": "invoice-report-format-3-summary-invoice.pdf",
    "15": "invoice-report-format-15-invoice-fcy.pdf",
    "18": "invoice-report-format-18-land-freight-transportation-invoice.pdf",
    "19": "invoice-report-format-19-debit-note-vietnam.pdf",
    "21": "invoice-report-format-21-warehouse-invoice.pdf",
    "4": "invoice-report-format-4-standard-tax-invoice.pdf",
    "11": "invoice-report-format-11-standard-invoice-land.pdf",
}

# resolve actual filenames
files = {p.name.lower(): p for p in root.glob("*.pdf")}
print("pin count", len(files))
for key, name in pins.items():
    path = files.get(name.lower())
    if not path:
        hits = [p for p in files.values() if f"format-{key}" in p.name.lower() or f"format_{key}" in p.name.lower()]
        print("MISSING", key, name, "alts", [h.name for h in hits[:8]])
        continue
    doc = fitz.open(path)
    page = doc[0]
    print(f"\n=== PIN {key} {path.name} page {page.rect.width:.1f}x{page.rect.height:.1f} rot {page.rotation} ===")
    words = page.get_text("words")
    words.sort(key=lambda w: (round(w[1], 1), w[0]))
    for w in words:
        if w[1] < 160 or w[1] > 760:
            continue
        print(f"  {w[1]:6.1f} {w[0]:6.1f} {w[4]}")
