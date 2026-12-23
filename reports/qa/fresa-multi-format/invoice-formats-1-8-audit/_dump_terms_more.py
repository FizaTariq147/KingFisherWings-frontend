import fitz

files = [
    ("f10", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/010-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE.pdf", 480, 760),
    ("f3", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/003-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf", 620, 842),
    ("f6", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/006-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA.pdf", 700, 842),
    ("f7", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/007-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE.pdf", 700, 842),
    ("prof-terms", r"reports/references/files/proforma-invoice-all-charges-report-format.pdf", 490, 620),
    ("purch-top", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/022-PURCHASE_INVOICE_REPORT_FORMAT_1.pdf", 90, 180),
]
for tag, path, y0, y1 in files:
    doc = fitz.open(path)
    page = doc[0]
    print("\n==", tag)
    rows = []
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            for s in l.get("spans", []):
                if s["bbox"][3] < y0 or s["bbox"][1] > y1:
                    continue
                t = s["text"].strip()
                if t:
                    rows.append((s["bbox"][1], s["bbox"][0], t))
    for y, x, t in sorted(rows):
        print(f"{y:.1f} x={x:.1f} {t}")
    doc.close()
