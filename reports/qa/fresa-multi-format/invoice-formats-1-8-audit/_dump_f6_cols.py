import fitz

def dump(path, keys):
    doc = fitz.open(path)
    page = doc[0]
    print("==", path, page.rect)
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            text = "".join(span["text"] for span in line["spans"]).strip()
            if not text:
                continue
            x0, y0, x1, y1 = line["bbox"]
            if any(k.lower() in text.lower() for k in keys) or (230 < y0 < 280 and x0 > 10):
                print(f"  {x0:6.1f},{y0:6.1f}-{x1:6.1f},{y1:6.1f} {text[:80]}")
    # vertical rules near charge header
    print("  drawings vlines:")
    xs = []
    for d in page.get_drawings():
        r = d.get("rect")
        if not r:
            continue
        if r.height > 20 and r.width < 2 and 220 < r.y0 < 280:
            xs.append(round(r.x0, 1))
    print(" ", sorted(set(xs)))
    doc.close()

keys = ("Charges", "SAC", "Qty", "Amount", "Currency", "Ex", "FCY", "Taxable", "Total", "Quick", "Recipient", "olivia", "971", "Zoyan", "TAX INVOICE", "Sub Total", "12,000", "15,800")
dump("reports/references/files/invoice-report-format-6-simple-invoice-(india).pdf", keys)
dump("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA.pdf", keys)
