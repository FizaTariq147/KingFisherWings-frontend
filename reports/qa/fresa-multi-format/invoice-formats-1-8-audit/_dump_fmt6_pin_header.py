import fitz

doc = fitz.open("reports/references/files/invoice-report-format-6-simple-invoice-(india).pdf")
page = doc[0]
print("page", page.rect)
for block in page.get_text("dict")["blocks"]:
    if block.get("type") != 0:
        continue
    for line in block.get("lines", []):
        text = "".join(span["text"] for span in line.get("spans", [])).strip()
        x0, y0, x1, y1 = line["bbox"]
        if text and y0 < 150:
            print(f"top={y0:6.1f} pdfy={page.rect.height-y1:6.1f} x={x0:6.1f} {text[:90]}")
for d in page.get_drawings():
    r = d.get("rect")
    if r and 60 <= r.y0 <= 140:
        print(f"rect y0={r.y0:.1f} y1={r.y1:.1f} fill={d.get('fill')}")
