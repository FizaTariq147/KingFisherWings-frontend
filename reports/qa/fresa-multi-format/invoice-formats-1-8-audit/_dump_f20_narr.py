import fitz
doc = fitz.open(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/020-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf")
page = doc[0]
for b in page.get_text("dict")["blocks"]:
    for l in b.get("lines", []):
        for s in l.get("spans", []):
            if 200 < s["bbox"][1] < 250 and s["text"].strip():
                print(f"{s['bbox'][1]:.1f} x={s['bbox'][0]:.1f} {s['text'].strip()}")
doc.close()
doc = fitz.open(r"reports/references/files/invoice-report-format-20-tax-invoice-india.pdf")
page = doc[0]
print("--- pin")
for b in page.get_text("dict")["blocks"]:
    for l in b.get("lines", []):
        for s in l.get("spans", []):
            if 200 < s["bbox"][1] < 250 and s["text"].strip():
                print(f"{s['bbox'][1]:.1f}-{s['bbox'][3]:.1f} x={s['bbox'][0]:.1f} {s['text'].strip()}")
doc.close()
