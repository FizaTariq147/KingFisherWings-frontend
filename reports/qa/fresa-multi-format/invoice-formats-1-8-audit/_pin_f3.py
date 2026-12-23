import fitz

doc = fitz.open(r"reports/references/files/invoice-report-format-3-summary-invoice.pdf")
page = doc[0]
h = page.rect.height
print("page", page.rect)
want = (
    "Tax",
    "Amount (AED)",
    "VAT-05",
    "Container No",
    "Remarks",
    "Terms and conditions",
    "Charges",
    "Currency",
    "Volume Weight",
    "Dirham",
)
for item in page.get_text("dict")["blocks"]:
    if item.get("type") != 0:
        continue
    for line in item.get("lines", []):
        for span in line.get("spans", []):
            text = span["text"].strip()
            if not text:
                continue
            if any(text.startswith(w) or w in text for w in want) or text.replace(",", "").replace(".", "").isdigit():
                x0, y0, x1, y1 = span["bbox"]
                pdf_y = h - y1
                print(f"{text!r:50} x={x0:6.1f} fitz_y={y0:6.1f} pdf_base~={h - span['origin'][1]:6.1f} size={span['size']:.1f}")

print("--- drawings tax/cargo ---")
for d in page.get_drawings():
    r = d.get("rect")
    if not r:
        continue
    if r.y0 > 300 and r.y0 < 520 and r.width > 40:
        print(f"rect x={r.x0:.1f}-{r.x1:.1f} fitz_y={r.y0:.1f}-{r.y1:.1f} pdf_y={h-r.y1:.1f}-{h-r.y0:.1f} fill={d.get('fill')} color={d.get('color')}")
