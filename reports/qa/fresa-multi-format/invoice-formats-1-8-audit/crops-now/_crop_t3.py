from PIL import Image
from pathlib import Path

base = Path(__file__).resolve().parent.parent
out = Path(__file__).resolve().parent

jobs = [
    ("fix-8-1.png", "t-8-cargo-right", (600, 1040, 1230, 1180)),
    ("fix-8-1.png", "t-8-cargo-full", (20, 1040, 1230, 1180)),
    ("fix-2-1.png", "t-2-disclaimer", (400, 1120, 1400, 1180)),
    ("fix-1-1.png", "t-1-bank2", (20, 1280, 700, 1520)),
    ("fix-5-1.png", "t-5-bank2", (20, 1180, 700, 1440)),
    ("pins-now/pin-2.png", "t-pin2-client", (20, 80, 520, 360)),
    ("pins-now/pin-3.png", "t-pin3-parties", (20, 140, 990, 360)),
    ("pins-now/pin-8.png", "t-pin8-parties", (20, 120, 992, 340)),
]
for src, name, box in jobs:
    im = Image.open(base / src)
    w, h = im.size
    x0, y0, x1, y1 = box
    crop = im.crop((max(0, x0), max(0, y0), min(w, x1), min(h, y1)))
    crop.save(out / f"{name}.png")
    print(name, im.size, crop.size)
