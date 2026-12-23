import fitz
import os

out = "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now"
os.makedirs(out, exist_ok=True)
for key, path in [
    ("pin-simple325", "reports/references/files/simple_invoice_rpm_ref_325.pdf"),
    ("pin-tax351", "reports/references/files/tax_invoice_india_rpm_ref_351.pdf"),
    ("pin-land419", "reports/references/files/standard_invoiceland_rpm_ref_419.pdf"),
    ("pin-summary202", "reports/references/files/summary_invoice_rpm_ref_202.pdf"),
]:
    doc = fitz.open(path)
    page = doc[0]
    pix = page.get_pixmap(matrix=fitz.Matrix(1.5, 1.5), alpha=False)
    pix.save(os.path.join(out, f"{key}.png"))
    pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=fitz.Rect(0, 140, 595, 340), alpha=False)
    pix.save(os.path.join(out, f"{key}-meta.png"))
print("ok")
