from PIL import Image
import os

base = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit"
crops = {
    "c21-f1-meta": ("live20-f1.png", (0, 160, 908, 500)),
    "c21-f1-chg": ("live20-f1.png", (0, 470, 908, 700)),
    "c21-f2-meta": ("live20-f2.png", (0, 140, 1287, 380)),
    "c21-f2-chg": ("live20-f2.png", (0, 320, 1287, 560)),
    "c21-f2-cargo": ("live20-f2.png", (0, 500, 1287, 720)),
    "c21-f3-meta": ("live20-f3.png", (0, 160, 908, 540)),
    "c21-f3-chg": ("live20-f3.png", (0, 450, 908, 760)),
    "c21-f3-foot": ("live20-f3.png", (0, 700, 908, 1100)),
    "c21-f4-meta": ("live20-f4.png", (0, 160, 908, 540)),
    "c21-f4-foot": ("live20-f4.png", (0, 620, 908, 1050)),
    "c21-f5-meta": ("live20-f5.png", (0, 140, 908, 520)),
    "c21-f5-chg": ("live20-f5.png", (0, 430, 908, 720)),
    "c21-f5-cargo": ("live20-f5.png", (0, 640, 908, 1040)),
    "c21-f7-meta": ("live20-f7.png", (0, 140, 908, 430)),
    "c21-f7-foot": ("live20-f7.png", (0, 560, 908, 980)),
    "c21-f8-meta": ("live20-f8.png", (0, 140, 908, 560)),
    "c21-f8-chg": ("live20-f8.png", (0, 500, 908, 800)),
    "c21-f8-foot": ("live20-f8.png", (0, 740, 908, 1120)),
}
for name, (src, box) in crops.items():
    im = Image.open(os.path.join(base, src))
    im.crop(box).save(os.path.join(base, name + ".png"))
print("ok", len(crops))
