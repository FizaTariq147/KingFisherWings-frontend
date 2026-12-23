import fitz

files = [
    ("f3pin", r"reports/references/files/invoice-report-format-3-summary-invoice.pdf", 600, 842),
    ("f6gen", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/006-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA.pdf", 560, 842),
    ("f6pin", r"reports/references/files/invoice-report-format-6-simple-invoice-(india).pdf", 560, 842),
    ("f7pin", r"reports/references/files/invoice-report-format-7-simple-invoice.pdf", 740, 842),
    ("taxgen", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/098-LEFTOVER_TAX_INVOICE_INDIA.pdf", 430, 530),
    ("f10pin-terms", r"reports/references/files/invoice-report-format-10-standard-invoice.pdf", 470, 560),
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
                    rows.append((s["bbox"][1], s["bbox"][0], s["bbox"][3], t[:110]))
    for y, x, yb, t in sorted(rows):
        print(f"{y:.1f}-{yb:.1f} x={x:.1f} {t}")
    doc.close()
