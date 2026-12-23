import fitz
from pathlib import Path

src = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
needles = (
    "CASH", "CFR", "LCL", "FCL", "28-Jan", "28-JAN", "05-FEB", "PACKAGES",
    "18,000", "128", "ACCOUNTING", "HDFC", "machines", "Narration", "Voyage",
    "12,000", "FEC128932", "XYZ98630", "24-NOV", "01-NOV", "Volume", "Amount",
    "Tax", "Total", "CUD89304", "FCIU828705", "AED", "INR", "28-Jan-19",
)
for path in sorted(src.glob("FIX-INVOICE_REPORT_FORMAT_*.pdf")):
    doc = fitz.open(path)
    page = doc[0]
    print(f"\n=== {path.name} {page.rect.width:.0f}x{page.rect.height:.0f} rot {page.rotation} ===")
    words = page.get_text("words")
    words.sort(key=lambda w: (round(w[1], 1), w[0]))
    for w in words:
        text = w[4]
        if any(n.lower() in text.lower() for n in needles) or w[1] > page.rect.height - 90:
            print(f"  {w[1]:6.1f} {w[0]:6.1f} {text}")
