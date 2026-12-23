from PIL import Image

img = Image.open(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\fix-7-1.png").convert("RGB")

def py(pdf_y):
    return int(round((842 - pdf_y) * 150 / 72))

def px(pdf_x):
    return int(round(pdf_x * 150 / 72))

# bill address rows around y 704 down
for pdf_y in range(710, 650, -2):
    y = py(pdf_y)
    xs = []
    for x in range(px(120), px(400)):
        r, g, b = img.getpixel((x, y))
        if r < 90 and g < 90 and b < 90:
            xs.append(x)
    if not xs:
        continue
    # cluster gaps
    gaps = []
    start = xs[0]
    prev = xs[0]
    for x in xs[1:]:
        if x > prev + 3:
            gaps.append((start, prev))
            start = x
        prev = x
    gaps.append((start, prev))
    right = gaps[-1]
    print(
        "pdfY",
        pdf_y,
        "imgY",
        y,
        "ink pdf",
        round(xs[0] * 72 / 150, 1),
        "-",
        round(xs[-1] * 72 / 150, 1),
        "clusters",
        [(round(a * 72 / 150, 1), round(b * 72 / 150, 1)) for a, b in gaps[:8]],
    )
