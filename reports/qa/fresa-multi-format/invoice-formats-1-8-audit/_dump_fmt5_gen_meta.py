import fitz

doc = fitz.open(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf"
)
page = doc[0]
print("page", page.rect)
# Prefer visual-ish: only runs whose bbox top is in the meta band.
for block in page.get_text("dict")["blocks"]:
    if block.get("type") != 0:
        continue
    for line in block.get("lines", []):
        text = "".join(span["text"] for span in line.get("spans", [])).strip()
        x0, y0, x1, y1 = line["bbox"]
        if text and 200 <= y0 <= 320 and x0 < 300:
            print(f"top={y0:6.1f} pdfy={page.rect.height - y1:6.1f} x={x0:6.1f}-{x1:6.1f} {text[:90]}")
