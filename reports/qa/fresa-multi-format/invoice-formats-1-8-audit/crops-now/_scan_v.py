from PIL import Image
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit")

def pdf_x(img_x):
    return img_x * 72 / 150

def pdf_y_from_top(img_y, page_h=842):
    return page_h - img_y * 72 / 150

im = Image.open(root / "fix-8-1.png").convert("L")
# customer band image y 250-360
print("format8 left-column right edge and gap marks")
for img_y in range(255, 360, 2):
    dark = [x for x in range(180, 640) if im.getpixel((x, img_y)) < 90]
    if not dark:
        continue
    # split clusters
    clusters = []
    start = dark[0]
    prev = dark[0]
    for x in dark[1:]:
        if x > prev + 3:
            clusters.append((start, prev))
            start = x
        prev = x
    clusters.append((start, prev))
    interesting = [(round(pdf_x(a), 1), round(pdf_x(b), 1)) for a, b in clusters if pdf_x(b) > 240]
    if interesting:
        print(img_y, "pdfY", round(pdf_y_from_top(img_y), 1), interesting)

im5 = Image.open(root / "fix-5-1.png").convert("L")
print("format5 shipper row dark clusters")
# shipper y ~687 pdf -> img (842-687)*150/72 = 323
for img_y in range(300, 370, 2):
    dark = [x for x in range(40, 1220) if im5.getpixel((x, img_y)) < 90]
    if not dark:
        continue
    clusters = []
    start = dark[0]
    prev = dark[0]
    for x in dark[1:]:
        if x > prev + 4:
            clusters.append((start, prev))
            start = x
        prev = x
    clusters.append((start, prev))
    print(img_y, "pdfY", round(pdf_y_from_top(img_y), 1), [(round(pdf_x(a),1), round(pdf_x(b),1)) for a,b in clusters])

im7 = Image.open(root / "fix-7-1.png").convert("L")
print("format7 bill row")
for img_y in range(250, 380, 3):
    dark = [x for x in range(200, 820) if im7.getpixel((x, img_y)) < 90]
    if not dark:
        continue
    clusters = []
    start = dark[0]
    prev = dark[0]
    for x in dark[1:]:
        if x > prev + 4:
            clusters.append((start, prev))
            start = x
        prev = x
    clusters.append((start, prev))
    print(img_y, "pdfY", round(pdf_y_from_top(img_y), 1), [(round(pdf_x(a),1), round(pdf_x(b),1)) for a,b in clusters])
