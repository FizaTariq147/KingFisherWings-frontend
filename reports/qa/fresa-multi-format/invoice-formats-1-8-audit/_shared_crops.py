import fitz
from pathlib import Path

out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix")
crops = {
    "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA": fitz.Rect(10, 320, 585, 460),
    "INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE": fitz.Rect(10, 300, 585, 430),
    "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA": fitz.Rect(10, 300, 585, 430),
    "INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC": fitz.Rect(10, 400, 585, 520),
    "LEFTOVER_INVOICE_FORMAT14_JASPER": fitz.Rect(10, 240, 585, 430),
}
for code, rect in crops.items():
    page = fitz.open(out / f"{code}.pdf")[0]
    pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=rect, alpha=False)
    pix.save(out / f"{code}-after.png")
    page_pix = page.get_pixmap(matrix=fitz.Matrix(1.3, 1.3), alpha=False)
    page_pix.save(out / f"{code}-page-after.png")
    print(code, "ok")
