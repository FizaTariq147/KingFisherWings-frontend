import fitz

for name in [
    "FIX-LEFTOVER_STANDARD_INVOICE_LAND.pdf",
    "FIX-SUMMARY_INVOICE_RPM_REF_202.pdf",
]:
    doc = fitz.open(
        "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/" + name
    )
    page = doc[0]
    h = page.rect.height
    print("==", name)
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for l in b["lines"]:
            for s in l["spans"]:
                t = s["text"].strip()
                y = h - s["origin"][1]
                if t and y < 280:
                    print(round(y, 1), round(s["origin"][0], 1), repr(t[:80]))
