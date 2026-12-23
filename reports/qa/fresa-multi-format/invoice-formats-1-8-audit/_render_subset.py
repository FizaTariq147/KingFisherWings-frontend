import fitz
from pathlib import Path

src = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
out = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\crops-now\subset")
out.mkdir(parents=True, exist_ok=True)
refs = Path(r"D:\KingFisherWings-frontend\reports\references\files")
jobs = {
    "2": ("FIX-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf", "invoice-report-format-2-tax-invoice-india.pdf"),
    "4": ("FIX-INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE.pdf", "invoice-report-format-4-standard-tax-invoice.pdf"),
    "6": ("FIX-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA.pdf", "invoice-report-format-6-simple-invoice-(india).pdf"),
    "7": ("FIX-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE.pdf", "invoice-report-format-7-simple-invoice.pdf"),
    "9": ("FIX-INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA.pdf", "invoice-report-format-9-standard-invoice-usa.pdf"),
    "10": ("FIX-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE.pdf", "invoice-report-format-10-standard-invoice.pdf"),
    "11": ("FIX-INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND.pdf", "invoice-report-format-11-standard-invoice-land.pdf"),
    "13": ("FIX-INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA.pdf", "invoice-report-format-13-standard-invoice-usa.pdf"),
    "19": ("FIX-INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM.pdf", "invoice-report-format-19-debit-note-vietnam.pdf"),
}
for tag, (gen, pin) in jobs.items():
    g = src / gen
    if g.exists():
        page = fitz.open(g)[0]
        page.get_pixmap(matrix=fitz.Matrix(1.35, 1.35), alpha=False).save(out / f"gen-f{tag}.png")
    p = refs / pin
    if p.exists():
        page = fitz.open(p)[0]
        page.get_pixmap(matrix=fitz.Matrix(1.35, 1.35), alpha=False).save(out / f"pin-f{tag}.png")
    else:
        print("missing pin", pin)
page = fitz.open(src / "FIX-INVOICE_REPORT_FORMAT_14_INVOICE.pdf")[0]
page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=fitz.Rect(16, 290, 580, 450), alpha=False).save(out / "f14-cargo.png")
page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=fitz.Rect(16, 150, 580, 250), alpha=False).save(out / "f14-party.png")
print("ok")
