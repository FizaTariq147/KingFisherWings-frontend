import fitz

jobs = {
    "f5": "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf",
    "f6": "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA.pdf",
    "f8": "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf",
}
for name, path in jobs.items():
    doc = fitz.open(path)
    page = doc[0]
    print("==", name)
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            text = "".join(span["text"] for span in line.get("spans", [])).strip()
            if not text:
                continue
            x0, y0, x1, y1 = line["bbox"]
            interesting = any(
                key in text
                for key in [
                    "Narration",
                    "Reference",
                    "INR",
                    "AED",
                    "Ocean",
                    "FREIGHT",
                    "Total Amount",
                    "Volume",
                    "12,000",
                    "100.00",
                    "15,800",
                    "TAX INVOICE",
                    "olivia",
                ]
            )
            if interesting:
                print(f"  top={y0:6.1f} pdfy={page.rect.height-y1:6.1f} x={x0:6.1f} {text[:80]}")
