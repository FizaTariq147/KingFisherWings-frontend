import fitz
from pathlib import Path

out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/now")
out.mkdir(parents=True, exist_ok=True)

pairs = [
    ("f2", "reports/references/files/invoice-report-format-2-tax-invoice-india.pdf",
     "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf"),
    ("f5", "reports/references/files/invoice-report-format-5-tax-invoice-india.pdf",
     "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf"),
    ("f6", "reports/references/files/invoice-report-format-6-simple-invoice-(india).pdf",
     "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA.pdf"),
    ("f7", "reports/references/files/invoice-report-format-7-simple-invoice.pdf",
     "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE.pdf"),
    ("f1", "reports/references/files/invoice-report-format-1-tax-invoice-india.pdf",
     "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf"),
]

needles = ("Charges", "SAC", "Qty", "Amount", "Curr", "Ex.", "FCY", "Taxable", "Total", "Ocean", "FREIGHT", "12,000", "7,900", "Volume", "Weight", "Container", "Zoyan", "FRESA", "TAX INVOICE", "Sub Total", "Dirham", "Office", "Quick")

for tag, pin_path, gen_path in pairs:
    for kind, path in (("pin", pin_path), ("gen", gen_path)):
        doc = fitz.open(path)
        page = doc[0]
        print(f"\n==== {tag} {kind} rot={page.rotation} rect={page.rect} ====")
        pix = page.get_pixmap(matrix=fitz.Matrix(1.35, 1.35), alpha=False)
        pix.save(out / f"{tag}-{kind}.png")
        for block in page.get_text("dict")["blocks"]:
            if block.get("type") != 0:
                continue
            for line in block.get("lines", []):
                text = "".join(span["text"] for span in line["spans"]).strip()
                if not text or not any(n.lower() in text.lower() for n in needles):
                    continue
                x0, y0, x1, y1 = line["bbox"]
                if tag == "f2" and not (200 <= y0 <= 280 or 20 <= y0 <= 90 or "TAX" in text or "FRESA" in text or "Zoyan" in text):
                    if kind == "pin" and 220 <= y0 <= 250:
                        pass
                    elif not (210 <= y0 <= 250 or 20 <= x0 <= 90):
                        # keep charge band and totals
                        if not (200 <= y0 <= 280 or y0 > 480 or "12,000" in text or "7,900" in text or "Total" in text):
                            continue
                print(f"  {x0:6.1f},{y0:6.1f}-{x1:6.1f},{y1:6.1f} {text[:90]}")
        doc.close()
