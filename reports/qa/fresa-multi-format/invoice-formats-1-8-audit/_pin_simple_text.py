import fitz

doc = fitz.open("reports/references/files/simple_invoice_rpm_ref_325.pdf")
page = doc[0]
h = page.rect.height
print("page", page.rect)
for b in page.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for l in b["lines"]:
        for s in l["spans"]:
            t = s["text"].strip()
            y = h - s["origin"][1]
            if t and 540 <= y <= 730:
                print(round(y, 1), round(s["origin"][0], 1), repr(t[:80]))
