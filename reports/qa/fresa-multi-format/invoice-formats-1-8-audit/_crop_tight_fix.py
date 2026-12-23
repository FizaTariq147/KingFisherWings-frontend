import os
import fitz

OUT = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/fixnow"
base = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now"
jobs = {
    "f3-meta": ("FIX-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf", fitz.Rect(20, 115, 580, 340)),
    "f14-cargo": ("FIX-INVOICE_REPORT_FORMAT_14_INVOICE.pdf", fitz.Rect(15, 250, 580, 450)),
    "f20-mid": ("FIX-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf", fitz.Rect(10, 190, 585, 470)),
    "f12-meta": ("FIX-INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED.pdf", fitz.Rect(10, 90, 600, 250)),
    "f12-foot": ("FIX-INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED.pdf", fitz.Rect(10, 700, 600, 790)),
    "f10-narr": ("FIX-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE.pdf", fitz.Rect(280, 280, 590, 330)),
    "f7-tax": ("FIX-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE.pdf", fitz.Rect(230, 330, 585, 430)),
    "f16-charge": ("FIX-INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED.pdf", fitz.Rect(10, 300, 585, 430)),
}
for name, (pdf, clip) in jobs.items():
    page = fitz.open(os.path.join(base, pdf))[0]
    pix = page.get_pixmap(matrix=fitz.Matrix(2.1, 2.1), clip=clip, alpha=False)
    pix.save(os.path.join(OUT, f"{name}.png"))
    print(name)
