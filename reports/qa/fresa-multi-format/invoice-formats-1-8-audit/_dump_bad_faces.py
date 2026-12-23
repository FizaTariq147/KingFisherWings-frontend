import fitz
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
for name in [
    "022-PURCHASE_INVOICE_REPORT_FORMAT_1.pdf",
    "116-PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT.pdf",
    "098-LEFTOVER_TAX_INVOICE_INDIA.pdf",
    "010-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE.pdf",
    "003-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf",
]:
    doc = fitz.open(root / name)
    print("\n====", name)
    print(doc[0].get_text())
    doc.close()
