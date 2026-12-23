import fitz

jobs = [
    ("13", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/013-INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA.pdf", 140, 280),
    ("13pin", r"reports/references/files/invoice-report-format-13-standard-invoice-usa.pdf", 140, 280),
    ("15", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/015-INVOICE_REPORT_FORMAT_15_INVOICE_FCY.pdf", 250, 360),
    ("15bot", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/015-INVOICE_REPORT_FORMAT_15_INVOICE_FCY.pdf", 680, 842),
    ("18", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/018-INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE.pdf", 250, 380),
    ("20", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/020-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf", 240, 360),
    ("20bot", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/020-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf", 760, 842),
    ("116", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/116-PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT.pdf", 348, 385),
]
for tag, path, y0, y1 in jobs:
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
                    rows.append((round(s["bbox"][1], 1), round(s["bbox"][0], 1), round(s["bbox"][2], 1), t[:90]))
    for row in sorted(rows):
        print(row)
    doc.close()
