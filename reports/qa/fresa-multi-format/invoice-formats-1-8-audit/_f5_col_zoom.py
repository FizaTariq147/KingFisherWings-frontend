import fitz

out = "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix"
gen = fitz.open(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf"
)[0]
pin = fitz.open("reports/references/files/invoice-report-format-5-tax-invoice-india.pdf")[0]

# Pin two-line row and generated wrapped row.
pin.get_pixmap(matrix=fitz.Matrix(4, 4), clip=fitz.Rect(200, 334, 410, 360)).save(f"{out}/F5-pin-cols-hi.png")
gen.get_pixmap(matrix=fitz.Matrix(4, 4), clip=fitz.Rect(200, 332, 410, 358)).save(f"{out}/F5-gen-cols-hi.png")
pin.get_pixmap(matrix=fitz.Matrix(4, 4), clip=fitz.Rect(14, 334, 190, 360)).save(f"{out}/F5-pin-desc-hi.png")
gen.get_pixmap(matrix=fitz.Matrix(4, 4), clip=fitz.Rect(14, 332, 190, 358)).save(f"{out}/F5-gen-desc-hi.png")
pin.get_pixmap(matrix=fitz.Matrix(4, 4), clip=fitz.Rect(520, 334, 582, 360)).save(f"{out}/F5-pin-total-hi.png")
gen.get_pixmap(matrix=fitz.Matrix(4, 4), clip=fitz.Rect(520, 332, 582, 358)).save(f"{out}/F5-gen-total-hi.png")
# Header junction and row rules.
gen.get_pixmap(matrix=fitz.Matrix(3.5, 3.5), clip=fitz.Rect(14, 300, 582, 340)).save(f"{out}/F5-gen-header-hi.png")
pin.get_pixmap(matrix=fitz.Matrix(3.5, 3.5), clip=fitz.Rect(14, 278, 582, 340)).save(f"{out}/F5-pin-header-hi.png")
gen.get_pixmap(matrix=fitz.Matrix(3.2, 3.2), clip=fitz.Rect(14, 348, 582, 430)).save(f"{out}/F5-gen-below-hi.png")
print("ok")
