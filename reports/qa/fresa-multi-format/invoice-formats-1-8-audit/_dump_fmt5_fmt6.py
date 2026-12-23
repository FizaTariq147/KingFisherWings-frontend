import fitz

for name in [
    "FIX-LEFTOVER_INVOICE_FORMAT6.pdf",
    "FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf",
    "FIX-SIMPLE_INVOICE_RPM_REF_325.pdf",
]:
    doc = fitz.open(
        "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/" + name
    )
    page = doc[0]
    print("====", name)
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            text = "".join(span["text"] for span in line.get("spans", [])).strip()
            if not text:
                continue
            x0, y0, x1, y1 = line["bbox"]
            if y0 < 90 or "INR" in text or "AED" in text or "Narration" in text or "Reference" in text or "olivia" in text.lower() or "+971" in text:
                print(f"{y0:6.1f} {x0:6.1f} {text[:90]}")
    doc.close()
