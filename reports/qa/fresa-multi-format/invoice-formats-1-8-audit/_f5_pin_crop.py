import fitz
pin = fitz.open("reports/references/files/invoice-report-format-5-tax-invoice-india.pdf")[0]
pin.get_pixmap(matrix=fitz.Matrix(3, 3), clip=fitz.Rect(200, 328, 420, 365), alpha=False).save(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/F5-pin-qty-tight.png"
)
print("pin", pin.rect)
