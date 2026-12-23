import fitz
for path in [
    r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/009-INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA.pdf",
    r"reports/references/files/invoice-report-format-9-standard-invoice-usa.pdf",
]:
    doc = fitz.open(path)
    page = doc[0]
    print("\n==", path)
    rows = []
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            for s in l.get("spans", []):
                if 420 < s["bbox"][1] < 560 and s["text"].strip():
                    rows.append((round(s["bbox"][1], 1), round(s["bbox"][0], 1), s["text"].strip()[:80]))
    for row in sorted(rows):
        print(row)
    doc.close()
