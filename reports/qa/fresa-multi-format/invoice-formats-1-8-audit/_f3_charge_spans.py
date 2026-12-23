import fitz

page = fitz.open(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf"
)[0]
print("page", page.rect)
for b in page.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for line in b["lines"]:
        for s in line["spans"]:
            text = s["text"].strip()
            if not text:
                continue
            if 300 <= s["bbox"][1] <= 430:
                bb = s["bbox"]
                print(
                    f"x0={bb[0]:7.2f} x1={bb[2]:7.2f} top={bb[1]:7.2f} sz={s['size']:4.1f} {text}"
                )
