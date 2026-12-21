from PIL import Image
import os

base = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit"
crops = {
    "c20-f1-head": ("live19-f1-1.png", (0, 0, 908, 180)),
    "c20-f1-bill": ("live19-f1-1.png", (0, 160, 908, 280)),
    "c20-f1-meta": ("live19-f1-1.png", (0, 250, 908, 480)),
    "c20-f1-cargo": ("live19-f1-1.png", (0, 430, 908, 560)),
    "c20-f1-chg": ("live19-f1-1.png", (0, 500, 908, 720)),
    "c20-f2-head": ("live19-f2-1.png", (0, 0, 1287, 160)),
    "c20-f2-meta": ("live19-f2-1.png", (0, 140, 1287, 360)),
    "c20-f2-chg": ("live19-f2-1.png", (0, 300, 1287, 520)),
    "c20-f2-cargo": ("live19-f2-1.png", (0, 480, 1287, 700)),
    "c20-f3-head": ("live19-f3-1.png", (0, 0, 908, 200)),
    "c20-f3-meta": ("live19-f3-1.png", (0, 180, 908, 520)),
    "c20-f3-chg": ("live19-f3-1.png", (0, 430, 908, 700)),
    "c20-f3-foot": ("live19-f3-1.png", (0, 680, 908, 1100)),
    "c20-f4-meta": ("live19-f4-1.png", (0, 160, 908, 520)),
    "c20-f4-chg": ("live19-f4-1.png", (0, 480, 908, 720)),
    "c20-f4-foot": ("live19-f4-1.png", (0, 680, 908, 1050)),
    "c20-f5-meta": ("live19-f5-1.png", (0, 140, 908, 480)),
    "c20-f5-chg": ("live19-f5-1.png", (0, 400, 908, 680)),
    "c20-f5-cargo": ("live19-f5-1.png", (0, 620, 908, 980)),
    "c20-f7-meta": ("live19-f7-1.png", (0, 140, 908, 400)),
    "c20-f7-chg": ("live19-f7-1.png", (0, 300, 908, 620)),
    "c20-f7-foot": ("live19-f7-1.png", (0, 580, 908, 980)),
    "c20-f8-meta": ("live19-f8-1.png", (0, 140, 908, 520)),
    "c20-f8-chg": ("live19-f8-1.png", (0, 480, 908, 760)),
    "c20-f8-foot": ("live19-f8-1.png", (0, 720, 908, 1100)),
}
for name, (src, box) in crops.items():
    im = Image.open(os.path.join(base, src))
    im.crop(box).save(os.path.join(base, name + ".png"))
print("ok", len(crops))
