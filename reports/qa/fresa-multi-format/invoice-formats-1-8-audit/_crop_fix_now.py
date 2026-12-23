import os
import fitz

OUT = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/fixnow"
os.makedirs(OUT, exist_ok=True)
SRC = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now"
codes = [
    "INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA",
    "INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE",
    "INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE",
    "INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE",
    "INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED",
    "INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA",
    "INVOICE_REPORT_FORMAT_14_INVOICE",
    "INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED",
    "INVOICE_REPORT_FORMAT_17_INVOICE_JASPER",
    "INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA",
    "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA",
    "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA",
]
for code in codes:
    path = os.path.join(SRC, f"FIX-{code}.pdf")
    doc = fitz.open(path)
    page = doc[0]
    pix = page.get_pixmap(matrix=fitz.Matrix(1.35, 1.35), alpha=False)
    short = code.split("_FORMAT_")[1][:2] if "_FORMAT_" in code else code[:6]
    pix.save(os.path.join(OUT, f"{code}.png"))
    print(code, page.rotation, page.rect, pix.width, pix.height)

# Format-2 detail crops in visual space
page = fitz.open(os.path.join(SRC, "FIX-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf"))[0]
# visual page after rotation is 842 x 595
for name, clip in {
    "f2-terms": fitz.Rect(20, 370, 820, 430),
    "f2-charge": fitz.Rect(20, 200, 820, 340),
    "f2-meta": fitz.Rect(20, 70, 820, 210),
}.items():
    pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=clip, alpha=False)
    pix.save(os.path.join(OUT, f"{name}.png"))
    print("crop", name)
