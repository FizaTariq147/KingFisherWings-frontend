import fitz
gen = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf")[0]
for b in gen.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for l in b["lines"]:
        for s in l["spans"]:
            if 330 <= s["bbox"][1] <= 355 and s["text"].strip():
                w = s["bbox"][2] - s["bbox"][0]
                print(f"{s['text']!r} sz={s['size']:.2f} x={s['bbox'][0]:.2f}-{s['bbox'][2]:.2f} w={w:.2f} at7.9={w*7.9/s['size']:.2f}")
