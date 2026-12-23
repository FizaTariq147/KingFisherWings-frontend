import fitz

for label, path in [
    ("f8pin", "reports/references/files/invoice-report-format-8-standard-invoice-arabic.pdf"),
    ("f14pin", "reports/references/files/invoice-report-format-14-invoice.pdf"),
    ("f6gen", "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/006-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA.pdf"),
]:
    doc = fitz.open(path)
    page = doc[0]
    print("==", label)
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            text = "".join(span["text"] for span in line.get("spans", [])).strip()
            x0, y0, x1, y1 = line["bbox"]
            if not text:
                continue
            if label.startswith("f8") and 400 <= y0 <= 470:
                print(f"  top={y0:6.1f} pdfy={page.rect.height-y1:6.1f} x={x0:6.1f} {text[:70]}")
            if label.startswith("f14") and 250 <= y0 <= 430:
                print(f"  top={y0:6.1f} pdfy={page.rect.height-y1:6.1f} x={x0:6.1f} {text[:70]}")
            if label.startswith("f6") and y0 < 90:
                print(f"  top={y0:6.1f} pdfy={page.rect.height-y1:6.1f} x={x0:6.1f} {text[:70]}")
