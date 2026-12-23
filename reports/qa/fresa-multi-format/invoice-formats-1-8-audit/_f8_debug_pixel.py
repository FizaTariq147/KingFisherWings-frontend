import fitz
page = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/f8-debug.pdf")[0]
for b in page.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for line in b["lines"]:
        for span in line["spans"]:
            t = span["text"].strip()
            if t.startswith("Ocean") or t == "handling":
                if span["size"] < 7.1:
                    print(t, span["bbox"], span["size"])
clip_top = 430
pix = page.get_pixmap(matrix=fitz.Matrix(3, 3), clip=fitz.Rect(18, clip_top, 170, 500), alpha=False)
pix.save("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/f8-debug-handling.png")
w, h = pix.width, pix.height
samples = pix.samples
def dark(x, y):
    i = (y * w + x) * 3
    return samples[i] < 80 and samples[i+1] < 80 and samples[i+2] < 80
for y in range(h):
    run = best = 0
    for x in range(w):
        if dark(x, y):
            run += 1
            best = max(best, run)
        else:
            run = 0
    if best > 50:
        print("dark", round(clip_top + y / 3, 1), best)
