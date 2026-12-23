import fitz

for name in [
    "invoice-report-format-12-standard-invoice-preprinted.pdf",
    "invoice-report-format-16-standard-tax-invoice-preprinted.pdf",
]:
    page = fitz.open(rf"reports/references/files/{name}")[0]
    print("====", name, page.rect)
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            for span in line.get("spans", []):
                text = span["text"].strip()
                if not text:
                    continue
                x0, y0, x1, y1 = span["bbox"]
                if y0 > 360 and y0 < 700 and "12" in name:
                    continue
                print(f"  {text!r:40} ({x0:.1f},{y0:.1f})")
