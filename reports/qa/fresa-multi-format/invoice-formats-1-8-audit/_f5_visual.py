import fitz

gen = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf")[0]
pin = fitz.open("reports/references/files/invoice-report-format-5-tax-invoice-india.pdf")[0]
out = "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix"
gen.get_pixmap(matrix=fitz.Matrix(1.35, 1.35), alpha=False).save(f"{out}/F5-gen-page-now.png")
pin.get_pixmap(matrix=fitz.Matrix(1.35, 1.35), alpha=False).save(f"{out}/F5-pin-page-now.png")
gen.get_pixmap(matrix=fitz.Matrix(2.4, 2.4), clip=fitz.Rect(12, 328, 582, 362)).save(f"{out}/F5-gen-row-tight.png")
pin.get_pixmap(matrix=fitz.Matrix(2.4, 2.4), clip=fitz.Rect(12, 332, 582, 362)).save(f"{out}/F5-pin-row-tight.png")
gen.get_pixmap(matrix=fitz.Matrix(2.2, 2.2), clip=fitz.Rect(12, 468, 582, 530)).save(f"{out}/F5-cargo-row.png")
print("second line bottom check")
for b in gen.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for l in b["lines"]:
        for s in l["spans"]:
            if s["text"].startswith("carriage") or s["text"].startswith("12,000") or s["text"] in {"AED", "1"}:
                if 330 <= s["bbox"][1] <= 360:
                    print(s["bbox"], s["size"], s["text"])
