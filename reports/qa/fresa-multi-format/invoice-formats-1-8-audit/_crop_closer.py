import fitz
from pathlib import Path

ROOT = Path(r"D:\KingFisherWings-frontend")
PIN = ROOT / "reports/references/files"
GEN = ROOT / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now"
OUT = ROOT / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/closer"
OUT.mkdir(parents=True, exist_ok=True)

jobs = [
    ("12", "invoice-report-format-12-standard-invoice-preprinted.pdf", "FIX-INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED.pdf", [(0, 590, 615, 793)]),
    ("13", "invoice-report-format-13-standard-invoice-usa.pdf", "FIX-INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA.pdf", [(0, 100, 594, 470), (0, 780, 594, 842)]),
    ("16", "invoice-report-format-16-standard-tax-invoice-preprinted.pdf", "FIX-INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED.pdf", [(0, 200, 595, 295), (0, 320, 595, 450), (0, 450, 595, 580)]),
    ("21", "invoice-report-format-21-warehouse-invoice.pdf", "FIX-INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE.pdf", [(0, 150, 594, 280), (0, 300, 594, 430), (0, 410, 594, 560)]),
    ("19", "invoice-report-format-19-debit-note-vietnam.pdf", "FIX-INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM.pdf", [(0, 95, 594, 280)]),
    ("4", "invoice-report-format-4-standard-tax-invoice.pdf", "FIX-INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE.pdf", [(0, 180, 595, 290), (0, 400, 595, 560)]),
    ("8", "invoice-report-format-8-standard-invoice-arabic.pdf", "FIX-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf", [(0, 185, 595, 340), (0, 500, 595, 680)]),
    ("9", "invoice-report-format-9-standard-invoice-usa.pdf", "FIX-INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA.pdf", [(0, 140, 595, 250), (0, 520, 595, 680)]),
    ("11", "invoice-report-format-11-standard-invoice-land.pdf", "FIX-INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND.pdf", [(0, 180, 594, 330), (0, 520, 594, 680)]),
    ("3", "invoice-report-format-3-summary-invoice.pdf", "FIX-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf", [(0, 450, 594, 640)]),
    ("10", "invoice-report-format-10-standard-invoice.pdf", "FIX-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE.pdf", [(0, 420, 595, 580)]),
    ("18", "invoice-report-format-18-land-freight-transportation-invoice.pdf", "FIX-INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE.pdf", [(0, 780, 594, 842)]),
    ("20", "invoice-report-format-20-tax-invoice-india.pdf", "FIX-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf", [(0, 145, 594, 270)]),
    ("1", "invoice-report-format-1-tax-invoice-india.pdf", "FIX-INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf", [(0, 145, 320, 290)]),
    ("5", "invoice-report-format-5-tax-invoice-india.pdf", "FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf", [(0, 780, 594, 842)]),
]

for tag, pin_name, gen_name, bands in jobs:
    for kind, folder, name in (("p", PIN, pin_name), ("g", GEN, gen_name)):
        doc = fitz.open(folder / name)
        page = doc[0]
        for i, (x0, y0, x1, y1) in enumerate(bands):
            clip = fitz.Rect(x0, y0, x1, y1)
            pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=clip, alpha=False)
            pix.save(OUT / f"{kind}{tag}-{i}.png")
        doc.close()
print("ok", OUT)
