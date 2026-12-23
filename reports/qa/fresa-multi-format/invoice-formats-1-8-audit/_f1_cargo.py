import fitz
page = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf")[0]
print("page", page.rect)
for w in page.get_text("words"):
    if "CUD" in w[4] or "FCIU" in w[4] or w[4] in {"0.66", "200", "2"}:
        print(f"{w[0]:6.1f} {w[1]:6.1f} {w[4]}")
# cargo is above charges header ~318
page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=fitz.Rect(10, 270, 590, 330)).save(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/batch-spots/F1-cargo.png"
)
pin = fitz.open("reports/references/files/standard_invoice_rpm_ref_79.pdf")
pin[1].get_pixmap(matrix=fitz.Matrix(1.1, 1.1), alpha=False).save(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/batch-spots/056-pin-p2.png"
)
