import fitz
import os

pins = {
    "simple325": None,
    "tax351": None,
    "summary202": None,
    "land419": None,
}
root = "reports/references/files"
for name in os.listdir(root):
    low = name.lower()
    if "simple_invoice" in low and "325" in low:
        pins["simple325"] = os.path.join(root, name)
    if "tax_invoice_india" in low and "351" in low:
        pins["tax351"] = os.path.join(root, name)
    if "summary_invoice" in low and "202" in low:
        pins["summary202"] = os.path.join(root, name)
    if "land" in low and "419" in low:
        pins["land419"] = os.path.join(root, name)
print(pins)
for key, path in pins.items():
    if not path:
        continue
    doc = fitz.open(path)
    page = doc[0]
    h = page.rect.height
    print("==", key, os.path.basename(path))
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for l in b["lines"]:
            for s in l["spans"]:
                t = s["text"].strip()
                y = h - s["origin"][1]
                if t and y > 700:
                    print(round(y, 1), round(s["origin"][0], 1), repr(t[:60]))
