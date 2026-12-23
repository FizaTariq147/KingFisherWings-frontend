import os
import fitz

OUT = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/pins"
os.makedirs(OUT, exist_ok=True)
pins = {
    "f2": r"reports/references/files/invoice-report-format-2-tax-invoice-india.pdf",
    "f3": r"reports/references/files/invoice-report-format-3-summary-invoice.pdf",
    "f4": r"reports/references/files/invoice-report-format-4-standard-tax-invoice.pdf",
    "f7": r"reports/references/files/invoice-report-format-7-simple-invoice.pdf",
    "f10": r"reports/references/files/invoice-report-format-10-standard-invoice.pdf",
    "f12": r"reports/references/files/invoice-report-format-12-standard-invoice-preprinted.pdf",
    "f13": r"reports/references/files/invoice-report-format-13-standard-invoice-usa.pdf",
    "f14": r"reports/references/files/invoice-report-format-14-invoice.pdf",
    "f16": r"reports/references/files/invoice-report-format-16-standard-tax-invoice-preprinted.pdf",
    "f20": r"reports/references/files/invoice-report-format-20-tax-invoice-india.pdf",
}
# discover missing pin names
root = r"reports/references/files"
for name in sorted(os.listdir(root)):
    if name.startswith("invoice-report-format-"):
        print("pin", name)

for key, path in pins.items():
    if not os.path.exists(path):
        print("missing", key, path)
        continue
    doc = fitz.open(path)
    page = doc[0]
    print(key, "rot", page.rotation, "size", page.rect)
    pix = page.get_pixmap(matrix=fitz.Matrix(1.4, 1.4), alpha=False)
    pix.save(os.path.join(OUT, f"{key}.png"))
    if key in ("f3", "f7", "f14", "f20"):
        print("---", key, "labels ---")
        for block in page.get_text("dict")["blocks"]:
            if block.get("type") != 0:
                continue
            for line in block.get("lines", []):
                for span in line.get("spans", []):
                    text = span["text"].strip()
                    if not text:
                        continue
                    x0, y0, x1, y1 = span["bbox"]
                    if key == "f7" and y0 < 430:
                        continue
                    if key == "f14" and not (380 < y0 < 560 or "Weight" in text or "ETA" in text or "Total" in text):
                        continue
                    print(f"  {text!r:40} ({x0:.1f},{y0:.1f})")
