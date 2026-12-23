from PIL import Image
from pathlib import Path

base = Path(__file__).resolve().parent.parent
out = Path(__file__).resolve().parent

jobs = [
    ("fix-1-1.png", "t-1-mid", (20, 500, 1220, 900)),
    ("fix-1-1.png", "t-1-charge2", (20, 860, 1220, 1160)),
    ("fix-1-1.png", "t-1-foot", (0, 1600, 1238, 1754)),
    ("fix-2-1.png", "t-2-tax2", (700, 540, 1730, 760)),
    ("fix-2-1.png", "t-2-letter", (900, 0, 1755, 160)),
    ("fix-4-1.png", "t-4-head", (20, 150, 1220, 560)),
    ("fix-5-1.png", "t-5-tax2", (600, 840, 1220, 1080)),
    ("fix-5-1.png", "t-5-meta", (20, 360, 1220, 640)),
    ("fix-7-1.png", "t-7-bank2", (20, 860, 900, 1280)),
    ("fix-8-1.png", "t-8-cargo2", (20, 980, 1220, 1180)),
    ("fix-8-1.png", "t-8-charge2", (20, 760, 1220, 980)),
    ("fix-8-1.png", "t-8-bank2", (20, 1160, 900, 1480)),
    ("pins-now/pin-1.png", "t-pin1-charge", (20, 500, 980, 900)),
    ("pins-now/pin-4.png", "t-pin4-head2", (20, 140, 992, 540)),
    ("pins-now/pin-8.png", "t-pin8-charge2", (20, 620, 992, 900)),
    ("pins-now/pin-8.png", "t-pin8-cargo", (20, 860, 992, 1080)),
]

for src, name, box in jobs:
    im = Image.open(base / src)
    w, h = im.size
    x0, y0, x1, y1 = box
    crop = im.crop((max(0, x0), max(0, y0), min(w, x1), min(h, y1)))
    crop.save(out / f"{name}.png")
    print(name, im.size, crop.size)
