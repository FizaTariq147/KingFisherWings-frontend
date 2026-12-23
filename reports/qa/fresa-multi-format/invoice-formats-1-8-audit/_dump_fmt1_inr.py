import fitz

doc = fitz.open("reports/references/files/invoice-report-format-1-tax-invoice-india.pdf")
page = doc[0]
for block in page.get_text("dict")["blocks"]:
    if block.get("type") != 0:
        continue
    for line in block.get("lines", []):
        text = "".join(span["text"] for span in line.get("spans", [])).strip()
        if "INR" in text or text in {"Tax", "Amount (INR)", "(INR)"}:
            x0, y0, x1, y1 = line["bbox"]
            print(f"pdfy={page.rect.height-y1:6.1f} x={x0:6.1f} {text}")
