from PIL import Image
import os

base = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit"
crops = {
    "c24-f1-head": ("live24-f1.png", (0, 0, 908, 220)),
    "c24-f1-meta": ("live24-f1.png", (0, 160, 908, 500)),
    "c24-f1-cargo": ("live24-f1.png", (0, 430, 908, 620)),
    "c24-f1-chg": ("live24-f1.png", (0, 540, 908, 820)),
    "c24-f1-foot": ("live24-f1.png", (0, 780, 908, 1287)),
    "c24-f2-head": ("live24-f2.png", (0, 0, 1287, 220)),
    "c24-f2-meta": ("live24-f2.png", (0, 140, 1287, 400)),
    "c24-f2-chg": ("live24-f2.png", (0, 320, 1287, 580)),
    "c24-f2-cargo": ("live24-f2.png", (0, 520, 1287, 760)),
    "c24-f2-foot": ("live24-f2.png", (0, 700, 1287, 910)),
    "c24-f3-head": ("live24-f3.png", (0, 0, 908, 220)),
    "c24-f3-meta": ("live24-f3.png", (0, 160, 908, 540)),
    "c24-f3-chg": ("live24-f3.png", (0, 450, 908, 760)),
    "c24-f3-foot": ("live24-f3.png", (0, 700, 908, 1100)),
    "c24-f4-head": ("live24-f4.png", (0, 0, 910, 220)),
    "c24-f4-meta": ("live24-f4.png", (0, 160, 910, 540)),
    "c24-f4-chg": ("live24-f4.png", (0, 450, 910, 780)),
    "c24-f4-foot": ("live24-f4.png", (0, 620, 910, 1100)),
    "c24-f5-head": ("live24-f5.png", (0, 0, 908, 220)),
    "c24-f5-meta": ("live24-f5.png", (0, 140, 908, 520)),
    "c24-f5-chg": ("live24-f5.png", (0, 430, 908, 720)),
    "c24-f5-cargo": ("live24-f5.png", (0, 640, 908, 1040)),
    "c24-f5-foot": ("live24-f5.png", (0, 980, 908, 1287)),
    "c24-f7-head": ("live24-f7.png", (0, 0, 908, 220)),
    "c24-f7-meta": ("live24-f7.png", (0, 140, 908, 480)),
    "c24-f7-chg": ("live24-f7.png", (0, 400, 908, 720)),
    "c24-f7-foot": ("live24-f7.png", (0, 680, 908, 1120)),
    "c24-f8-head": ("live24-f8.png", (0, 0, 910, 220)),
    "c24-f8-meta": ("live24-f8.png", (0, 140, 910, 560)),
    "c24-f8-chg": ("live24-f8.png", (0, 500, 910, 800)),
    "c24-f8-foot": ("live24-f8.png", (0, 740, 910, 1287)),
}
for name, (src, box) in crops.items():
    im = Image.open(os.path.join(base, src))
    w, h = im.size
    box = (box[0], box[1], min(box[2], w), min(box[3], h))
    im.crop(box).save(os.path.join(base, name + ".png"))
print("ok", len(crops))
