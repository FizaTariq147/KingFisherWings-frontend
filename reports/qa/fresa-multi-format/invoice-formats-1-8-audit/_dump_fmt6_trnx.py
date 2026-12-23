import fitz

doc = fitz.open(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-LEFTOVER_INVOICE_FORMAT6.pdf"
)
page = doc[0]
for block in page.get_text("dict")["blocks"]:
    if block.get("type") != 0:
        continue
    for line in block.get("lines", []):
        text = "".join(span["text"] for span in line.get("spans", [])).strip()
        x0, y0, x1, y1 = line["bbox"]
        if re_hit := ("Trnx" in text or "AED" in text or "INR" in text or "POSTED" in text or "Invoice No" in text):
            print(f"top={y0:6.1f} pdfy={page.rect.height-y1:6.1f} x={x0:6.1f} {text}")
