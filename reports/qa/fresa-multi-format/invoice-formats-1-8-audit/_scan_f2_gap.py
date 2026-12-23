import fitz

doc = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf")
page = doc[0]
print("page", page.rect, "rot", page.rotation)
for block in page.get_text("dict")["blocks"]:
    if block.get("type") != 0:
        continue
    for line in block.get("lines", []):
        text = "".join(span["text"] for span in line["spans"]).strip()
        if "Payment to be made" in text or text.startswith("2. Any"):
            print("TEXT", [round(v, 1) for v in line["bbox"]], text[:70])

pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
w, h = pix.width, pix.height
samples = pix.samples

def dark(x, y):
    i = (y * w + x) * 3
    return samples[i] < 140 and samples[i + 1] < 140 and samples[i + 2] < 140

for ypt in range(378, 422, 2):
    y = int(ypt * 2)
    xs = [x / 2 for x in range(0, w, 2) if dark(x, y)]
    if not xs:
        continue
    gaps = []
    prev = xs[0]
    for x in xs[1:]:
        if x - prev > 8:
            gaps.append((prev, x))
        prev = x
    print(f"y {ypt} x {xs[0]:.0f}-{xs[-1]:.0f} gaps {gaps[:6]}")

print("vertical strokes 230-280")
for xpt in range(480, 700, 1):
    x = min(w - 1, int(xpt * 2))
    darkn = sum(1 for ypt in range(228, 282) if dark(x, int(ypt * 2)))
    if darkn > 12:
        print(" ", xpt, darkn)
doc.close()
