import fitz
page = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf")[0]
print("page", page.rect)
for b in page.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for line in b["lines"]:
        for span in line["spans"]:
            t = span["text"].strip()
            if t.startswith("Ocean") or t == "handling" or t == "Charge Description":
                print(t, "top", round(span["bbox"][1], 1), "pdfY", round(page.rect.height - span["bbox"][3], 1))
