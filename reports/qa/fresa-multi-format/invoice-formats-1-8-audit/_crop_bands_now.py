import fitz
from pathlib import Path

src = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
pins = Path(r"D:\KingFisherWings-frontend\reports\references\files")
out = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\crops-now\bands")
out.mkdir(parents=True, exist_ok=True)

jobs = [
    ("f12-footer", src / "FIX-INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED.pdf", (0, 620, 615, 793)),
    ("f12-party", src / "FIX-INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED.pdf", (0, 90, 300, 240)),
    ("f14-charge", src / "FIX-INVOICE_REPORT_FORMAT_14_INVOICE.pdf", (10, 400, 595, 460)),
    ("f14-footer", src / "FIX-INVOICE_REPORT_FORMAT_14_INVOICE.pdf", (0, 780, 595, 842)),
    ("f15-cargo", src / "FIX-INVOICE_REPORT_FORMAT_15_INVOICE_FCY.pdf", (10, 280, 595, 450)),
    ("f17-cargo", src / "FIX-INVOICE_REPORT_FORMAT_17_INVOICE_JASPER.pdf", (10, 270, 595, 450)),
    ("f16-client", src / "FIX-INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED.pdf", (10, 110, 595, 220)),
    ("f16-bank", src / "FIX-INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED.pdf", (10, 430, 595, 580)),
    ("f18-charge", src / "FIX-INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE.pdf", (10, 250, 590, 380)),
    ("f18-footer", src / "FIX-INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE.pdf", (0, 790, 594, 842)),
    ("f20-words", src / "FIX-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf", (10, 430, 594, 520)),
    ("f20-footer", src / "FIX-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf", (0, 790, 594, 842)),
    ("f3-party", src / "FIX-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf", (10, 120, 590, 280)),
    ("f3-footer", src / "FIX-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf", (0, 790, 594, 842)),
    ("pin15-cargo", pins / "invoice-report-format-15-invoice-fcy.pdf", (10, 280, 595, 450)),
    ("pin17-cargo", pins / "invoice-report-format-17-invoice-jasper.pdf", (10, 270, 595, 450)),
    ("pin12-footer", pins / "invoice-report-format-12-standard-invoice-preprinted.pdf", (0, 620, 615, 793)),
    ("pin18-charge", pins / "invoice-report-format-18-land-freight-transportation-invoice.pdf", (10, 250, 594, 380)),
    ("pin14-charge", pins / "invoice-report-format-14-invoice.pdf", (10, 400, 595, 460)),
    ("pin20-words", pins / "invoice-report-format-20-tax-invoice-india.pdf", (10, 430, 594, 520)),
]
for name, path, clip in jobs:
    if not path.exists():
        print("missing", path)
        continue
    page = fitz.open(path)[0]
    page.get_pixmap(matrix=fitz.Matrix(2.0, 2.0), clip=fitz.Rect(*clip), alpha=False).save(out / f"{name}.png")
print("ok", out)
