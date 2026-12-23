import fitz
doc = fitz.open(r"reports/references/files/invoice-report-format-3-summary-invoice.pdf")
page = doc[0]
for b in page.get_text("dict")["blocks"]:
    for l in b.get("lines", []):
        for s in l.get("spans", []):
            if 520 < s["bbox"][1] < 640 and s["text"].strip():
                print(f"{s['bbox'][1]:.1f}-{s['bbox'][3]:.1f} x={s['bbox'][0]:.1f} {s['text']}")
doc.close()
