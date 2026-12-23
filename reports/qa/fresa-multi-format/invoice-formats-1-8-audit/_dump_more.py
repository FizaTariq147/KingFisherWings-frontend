import fitz

def texts(path, pred):
    doc = fitz.open(path)
    page = doc[0]
    print("==", path)
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            text = "".join(span["text"] for span in line["spans"]).strip()
            if text and pred(text, line["bbox"]):
                x0, y0, x1, y1 = line["bbox"]
                print(f"  {x0:6.1f},{y0:6.1f}-{x1:6.1f},{y1:6.1f} {text[:90]}")
    doc.close()

texts(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf",
    lambda t, b: "CUD" in t or "FCIU" in t or "Container" in t,
)
texts(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE.pdf",
    lambda t, b: "12,000" in t or t.strip() in {"1", "AE"} or "Office" in t or "Dubai" in t or "Sub Total" in t,
)
texts(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf",
    lambda t, b: "CUD" in t or "FCIU" in t or t.strip() == "1" or "Reference" in t or "IGM" in t or "GSTIN" in t or "Phone" in t,
)
texts(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf",
    lambda t, b: "Volume" in t or "Container" in t or "0.66" in t or "Terms" in t,
)
