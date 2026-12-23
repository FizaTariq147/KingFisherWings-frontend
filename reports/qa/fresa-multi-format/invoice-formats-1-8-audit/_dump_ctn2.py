import fitz
doc = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf")
page = doc[0]
for block in page.get_text("dict")["blocks"]:
    if block.get("type") != 0:
        continue
    for line in block.get("lines", []):
        text = "".join(span["text"] for span in line["spans"]).strip()
        if any(k in text for k in ("CUD", "FCIU", "0.66", "Volume", "Payment", "discrepancy", "official")):
            print(f"{line['bbox']} dir={line.get('dir')} {text}")
doc.close()
