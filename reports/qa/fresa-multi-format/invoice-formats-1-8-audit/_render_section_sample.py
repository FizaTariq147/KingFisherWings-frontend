import fitz
from pathlib import Path

ROOT = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
OUT = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\crops-now\section")
OUT.mkdir(parents=True, exist_ok=True)
names = [
    "002-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf",
    "003-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf",
    "006-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA.pdf",
    "007-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE.pdf",
    "010-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE.pdf",
    "014-INVOICE_REPORT_FORMAT_14_INVOICE.pdf",
    "015-INVOICE_REPORT_FORMAT_15_INVOICE_FCY.pdf",
    "017-INVOICE_REPORT_FORMAT_17_INVOICE_JASPER.pdf",
    "022-PURCHASE_INVOICE_REPORT_FORMAT_1.pdf",
    "024-OUTSTANDING_LETTER_REPORT_FORMAT_5_OUTSTANDING_LETTER_WITH_INVOICES.pdf",
    "026-PROFORMA_INVOICE_REPORT_FORMAT_2_PROFORMA_INVOICE_ALL_CHARGES.pdf",
    "098-LEFTOVER_TAX_INVOICE_INDIA.pdf",
    "113-LEFTOVER_VIETNAM_INVOICE.pdf",
    "116-PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT.pdf",
]
for name in names:
    path = ROOT / name
    if not path.exists():
        print("MISSING", name)
        continue
    doc = fitz.open(path)
    page = doc[0]
    pix = page.get_pixmap(matrix=fitz.Matrix(1.15, 1.15), alpha=False)
    pix.save(OUT / (name.replace(".pdf", ".png")))
    print(name, f"{page.rect.width:.1f}x{page.rect.height:.1f}", "pages", doc.page_count)
    doc.close()
