import fitz

doc = fitz.open(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-SIMPLE_INVOICE_RPM_REF_325.pdf"
)
page = doc[0]
h = page.rect.height
print("drawings", len(page.get_drawings()))
for b in page.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for l in b["lines"]:
        for s in l["spans"]:
            t = s["text"].strip()
            y = h - s["origin"][1]
            if t and 560 <= y <= 640:
                print(round(y, 1), round(s["origin"][0], 1), repr(t[:70]), "color", s.get("color"))
