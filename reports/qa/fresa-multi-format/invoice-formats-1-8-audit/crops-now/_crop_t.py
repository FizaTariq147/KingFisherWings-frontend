from PIL import Image
from pathlib import Path

base = Path(__file__).resolve().parent.parent
out = Path(__file__).resolve().parent
out.mkdir(exist_ok=True)

jobs = [
    ("fix-1-1.png", "t-1-letter", (620, 0, 1238, 190)),
    ("fix-1-1.png", "t-1-parties", (20, 170, 1220, 520)),
    ("fix-1-1.png", "t-1-cargo", (20, 760, 1220, 900)),
    ("fix-1-1.png", "t-1-charge", (20, 880, 1220, 1180)),
    ("fix-1-1.png", "t-1-tax", (500, 1120, 1220, 1360)),
    ("fix-1-1.png", "t-1-bank", (20, 1320, 700, 1560)),
    ("fix-2-1.png", "t-2-fullhead", (20, 20, 1730, 180)),
    ("fix-2-1.png", "t-2-client", (20, 140, 640, 430)),
    ("fix-2-1.png", "t-2-meta", (620, 140, 1720, 430)),
    ("fix-2-1.png", "t-2-charge", (20, 400, 1730, 640)),
    ("fix-2-1.png", "t-2-tax", (900, 560, 1730, 780)),
    ("fix-2-1.png", "t-2-cargo", (20, 720, 1300, 900)),
    ("fix-2-1.png", "t-2-bank", (20, 860, 900, 1160)),
    ("fix-2-1.png", "t-2-foot", (0, 1160, 1755, 1240)),
    ("fix-3-1.png", "t-3-letter", (620, 0, 1238, 190)),
    ("fix-3-1.png", "t-3-parties", (20, 170, 1220, 430)),
    ("fix-3-1.png", "t-3-charge", (20, 620, 1220, 860)),
    ("fix-3-1.png", "t-3-cargo", (20, 820, 1220, 1000)),
    ("fix-3-1.png", "t-3-bank", (20, 1040, 900, 1320)),
    ("fix-4-1.png", "t-4-letter", (620, 0, 1238, 180)),
    ("fix-4-1.png", "t-4-parties", (20, 150, 700, 540)),
    ("fix-4-1.png", "t-4-meta", (680, 150, 1220, 540)),
    ("fix-4-1.png", "t-4-charge", (20, 500, 1220, 720)),
    ("fix-4-1.png", "t-4-bank", (20, 740, 900, 1120)),
    ("fix-5-1.png", "t-5-letter", (620, 0, 1238, 180)),
    ("fix-5-1.png", "t-5-parties", (20, 150, 1220, 430)),
    ("fix-5-1.png", "t-5-charge", (20, 600, 1220, 820)),
    ("fix-5-1.png", "t-5-tax", (620, 860, 1220, 1080)),
    ("fix-5-1.png", "t-5-cargo", (20, 980, 1220, 1160)),
    ("fix-7-1.png", "t-7-letter", (620, 0, 1238, 180)),
    ("fix-7-1.png", "t-7-parties", (20, 170, 1220, 430)),
    ("fix-7-1.png", "t-7-charge", (20, 400, 1220, 640)),
    ("fix-7-1.png", "t-7-tax", (200, 620, 1220, 900)),
    ("fix-7-1.png", "t-7-bank", (20, 880, 900, 1280)),
    ("fix-8-1.png", "t-8-letter", (620, 0, 1238, 180)),
    ("fix-8-1.png", "t-8-parties", (20, 150, 1220, 400)),
    ("fix-8-1.png", "t-8-rightname", (560, 170, 980, 250)),
    ("fix-8-1.png", "t-8-meta", (20, 380, 1220, 700)),
    ("fix-8-1.png", "t-8-charge", (20, 680, 1220, 920)),
    ("fix-8-1.png", "t-8-cargo", (20, 900, 1220, 1100)),
    ("fix-8-1.png", "t-8-bank", (20, 1060, 900, 1400)),
    ("pins-now/pin-1.png", "t-pin1-head", (20, 0, 1238, 520)),
    ("pins-now/pin-2.png", "t-pin2-head", (20, 0, 1730, 430)),
    ("pins-now/pin-2.png", "t-pin2-charge", (20, 400, 1730, 780)),
    ("pins-now/pin-3.png", "t-pin3-head", (20, 0, 1238, 430)),
    ("pins-now/pin-4.png", "t-pin4-head", (20, 0, 1238, 540)),
    ("pins-now/pin-5.png", "t-pin5-head", (20, 0, 1238, 430)),
    ("pins-now/pin-7.png", "t-pin7-head", (20, 0, 1238, 430)),
    ("pins-now/pin-8.png", "t-pin8-head", (20, 0, 1238, 430)),
    ("pins-now/pin-8.png", "t-pin8-charge", (20, 680, 1220, 920)),
]

for src, name, box in jobs:
    path = base / src
    im = Image.open(path)
    w, h = im.size
    x0, y0, x1, y1 = box
    crop = im.crop((max(0, x0), max(0, y0), min(w, x1), min(h, y1)))
    crop.save(out / f"{name}.png")
    print(name, im.size, crop.size)
