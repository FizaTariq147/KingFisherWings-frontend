import fitz

def dump(path, pred):
    page = fitz.open(path)[0]
    print("====", path.split("FIX-")[-1], "rot", page.rotation)
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            for span in line.get("spans", []):
                text = span["text"].strip()
                if not text:
                    continue
                x0, y0, x1, y1 = span["bbox"]
                if pred(text, x0, y0):
                    print(f"  {text!r:42} ({x0:.1f},{y0:.1f},{x1:.1f})")

base = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/"
dump(base + "FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf", lambda t, x, y: "ETA" in t or t in {"5", "01-NOV-2026"} or "Volume" in t)
dump(base + "FIX-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf", lambda t, x, y: y < 340)
dump(base + "FIX-INVOICE_REPORT_FORMAT_14_INVOICE.pdf", lambda t, x, y: 180 < y < 450)
dump(base + "FIX-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf", lambda t, x, y: 190 < y < 500)
dump(base + "FIX-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE.pdf", lambda t, x, y: "Narr" in t or "FEC" in t or "128" in t or y > 500)
dump(base + "FIX-INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED.pdf", lambda t, x, y: True)
