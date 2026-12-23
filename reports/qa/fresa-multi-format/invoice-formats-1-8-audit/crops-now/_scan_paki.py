from PIL import Image
from pathlib import Path

img = Image.open(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\fix-7-1.png").convert("RGB")
# crop band around bill address
band = img.crop((180, 250, 760, 340))
band.save(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\crops-now\w-7-bill2.png")
w, h = band.size
# find rightmost dark pixels per row
print("band", w, h)
for y in range(h):
    xs = [x for x in range(w) if band.getpixel((x, y))[0] < 80]
    if xs:
        print(y, "xmin", xs[0], "xmax", xs[-1], "count", len(xs))
