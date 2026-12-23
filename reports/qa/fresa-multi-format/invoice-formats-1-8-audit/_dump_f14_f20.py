import fitz

def dump(path, title, ymin=0, ymax=900):
    page = fitz.open(path)[0]
    print("====", title, "rot", page.rotation, "size", page.rect)
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            for span in line.get("spans", []):
                text = span["text"].strip()
                if not text:
                    continue
                x0, y0, x1, y1 = span["bbox"]
                if y0 < ymin or y0 > ymax:
                    continue
                print(f"  {text!r:46} ({x0:.1f},{y0:.1f},{x1:.1f})")

dump(r"reports/references/files/invoice-report-format-14-invoice.pdf", "pin14", 140, 430)
dump(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/014-INVOICE_REPORT_FORMAT_14_INVOICE.pdf", "gen14", 140, 480)
dump(r"reports/references/files/invoice-report-format-20-tax-invoice-india.pdf", "pin20", 250, 520)
dump(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/020-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf", "gen20", 240, 560)
