import fitz
from pathlib import Path

src = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
out = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\crops-now\fixpass2")
out.mkdir(parents=True, exist_ok=True)

jobs = [
    ("INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA", "cargo", (10, 250, 590, 340)),
    ("INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA", "meta", (10, 140, 590, 290)),
    ("INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA", "tax", (300, 430, 594, 560)),
    ("INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA", "meta", (10, 140, 594, 290)),
    ("INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED", "bank", (10, 620, 610, 793)),
    ("INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE", "foot", (0, 740, 595, 842)),
    ("INVOICE_REPORT_FORMAT_14_INVOICE", "job", (280, 150, 595, 230)),
    ("INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE", "chg", (10, 300, 590, 380)),
    ("INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED", "meta", (10, 140, 595, 330)),
    ("INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM", "meta", (10, 90, 594, 220)),
]
for code, name, clip in jobs:
    page = fitz.open(src / f"FIX-{code}.pdf")[0]
    pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=fitz.Rect(*clip), alpha=False)
    pix.save(out / f"{name}-{code[-18:]}.png")
    print("saved", name, code)

page = fitz.open(src / "FIX-INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED.pdf")[0]
print("F12 footer words")
for w in sorted(page.get_text("words"), key=lambda w: (w[1], w[0])):
    if w[1] > 700:
        print(f"  {w[1]:6.1f} {w[0]:6.1f} {w[4]}")

page = fitz.open(src / "FIX-INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf")[0]
print("F1 containers")
for w in page.get_text("words"):
    if "CUD" in w[4] or "FCIU" in w[4] or "Container" in w[4]:
        print(f"  {w[1]:6.1f} {w[0]:6.1f} {w[4]}")
