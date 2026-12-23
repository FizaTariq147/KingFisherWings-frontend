import fitz

pdf = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE.pdf"
doc = fitz.open(pdf)
page = doc[0]
print("size", page.rect)
for block in page.get_text("dict")["blocks"]:
    if block.get("type") != 0:
        continue
    for line in block.get("lines", []):
        for span in line.get("spans", []):
            text = span["text"].strip()
            if not text:
                continue
            x0, y0, x1, y1 = span["bbox"]
            if y0 < 300 or y0 > 480:
                continue
            print(f"{text!r:50} ({x0:.1f},{y0:.1f},{x1:.1f},{y1:.1f})")

pin = fitz.open(r"reports/references/files/invoice-report-format-7-simple-invoice.pdf")[0]
print("--- pin tax band ---")
for block in pin.get_text("dict")["blocks"]:
    if block.get("type") != 0:
        continue
    for line in block.get("lines", []):
        for span in line.get("spans", []):
            text = span["text"].strip()
            if not text:
                continue
            x0, y0, x1, y1 = span["bbox"]
            if 300 < y0 < 460:
                print(f"{text!r:50} ({x0:.1f},{y0:.1f})")
