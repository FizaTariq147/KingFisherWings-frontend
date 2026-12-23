import fitz

doc = fitz.open("reports/references/files/invoice-report-format-5-tax-invoice-india.pdf")
page = doc[0]
print("page", page.rect, "rot", page.rotation)
for block in page.get_text("dict")["blocks"]:
    if block.get("type") != 0:
        continue
    for line in block.get("lines", []):
        text = "".join(span["text"] for span in line.get("spans", [])).strip()
        x0, y0, x1, y1 = line["bbox"]
        if text and 150 <= y0 <= 360:
            size = line["spans"][0]["size"] if line.get("spans") else 0
            print(f"pdfy={page.rect.height - y1:6.1f} top={y0:6.1f} x={x0:6.1f} sz={size:4.1f} {text[:100]}")
