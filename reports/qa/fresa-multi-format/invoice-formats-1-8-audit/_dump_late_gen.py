import fitz

files = [
    ("purch", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/022-PURCHASE_INVOICE_REPORT_FORMAT_1.pdf", 120, 320),
    ("prof", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/116-PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT.pdf", 140, 560),
    ("tax", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/098-LEFTOVER_TAX_INVOICE_INDIA.pdf", 240, 430),
    ("f10", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/010-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE.pdf", 180, 280),
]
for tag, path, y0, y1 in files:
    doc = fitz.open(path)
    page = doc[0]
    print("\n==", tag, page.rect)
    rows = []
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            for s in l.get("spans", []):
                if s["bbox"][3] < y0 or s["bbox"][1] > y1:
                    continue
                t = s["text"].strip()
                if t:
                    rows.append((s["bbox"][1], s["bbox"][0], s["bbox"][3], t))
    for y, x, yb, t in sorted(rows):
        print(f"{y:.1f}-{yb:.1f} x={x:.1f} {t}")
    doc.close()
