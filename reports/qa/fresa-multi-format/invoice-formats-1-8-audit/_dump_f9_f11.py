import fitz

def dump(path, y0, y1):
    doc = fitz.open(path)
    page = doc[0]
    print("\n==", path)
    rows = []
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            for s in l.get("spans", []):
                if s["bbox"][3] < y0 or s["bbox"][1] > y1:
                    continue
                t = s["text"].strip()
                if t:
                    rows.append((round(s["bbox"][1], 1), round(s["bbox"][0], 1), t))
    for row in sorted(rows):
        print(row)
    doc.close()

dump(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/009-INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA.pdf", 300, 430)
dump(r"reports/references/files/invoice-report-format-9-standard-invoice-usa.pdf", 300, 430)
dump(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/011-INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND.pdf", 680, 842)
