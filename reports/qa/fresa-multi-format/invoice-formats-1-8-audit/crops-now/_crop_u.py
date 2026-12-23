from PIL import Image
from pathlib import Path

base = Path(__file__).resolve().parent.parent
out = Path(__file__).resolve().parent

jobs = [
    ("fix-1-1.png", "u-1-letter", (620, 0, 1238, 190)),
    ("fix-1-1.png", "u-1-parties", (20, 170, 1220, 520)),
    ("fix-1-1.png", "u-1-mid", (20, 500, 1220, 900)),
    ("fix-1-1.png", "u-1-tax", (500, 1100, 1220, 1360)),
    ("fix-2-1.png", "u-2-letter", (900, 0, 1755, 160)),
    ("fix-2-1.png", "u-2-client", (20, 140, 640, 430)),
    ("fix-2-1.png", "u-2-meta", (620, 140, 1720, 430)),
    ("fix-2-1.png", "u-2-charge", (20, 400, 1730, 640)),
    ("fix-2-1.png", "u-2-cargo", (20, 720, 1300, 900)),
    ("fix-3-1.png", "u-3-letter", (620, 0, 1238, 190)),
    ("fix-3-1.png", "u-3-parties", (20, 170, 1220, 430)),
    ("fix-3-1.png", "u-3-charge", (20, 620, 1220, 860)),
    ("fix-3-1.png", "u-3-bank", (20, 1040, 900, 1320)),
    ("fix-4-1.png", "u-4-letter", (620, 0, 1238, 180)),
    ("fix-4-1.png", "u-4-head", (20, 150, 1220, 560)),
    ("fix-4-1.png", "u-4-charge", (20, 500, 1220, 720)),
    ("fix-4-1.png", "u-4-bank", (20, 740, 900, 1120)),
    ("fix-5-1.png", "u-5-parties", (20, 150, 1220, 430)),
    ("fix-5-1.png", "u-5-charge", (20, 600, 1220, 820)),
    ("fix-5-1.png", "u-5-tax", (20, 840, 1220, 1080)),
    ("fix-5-1.png", "u-5-cargo", (20, 980, 1220, 1160)),
    ("fix-7-1.png", "u-7-letter", (620, 0, 1238, 180)),
    ("fix-7-1.png", "u-7-parties", (20, 170, 1220, 430)),
    ("fix-7-1.png", "u-7-charge", (20, 400, 1220, 640)),
    ("fix-7-1.png", "u-7-bank", (20, 860, 900, 1280)),
    ("fix-8-1.png", "u-8-letter", (620, 0, 1238, 180)),
    ("fix-8-1.png", "u-8-parties", (20, 150, 1220, 400)),
    ("fix-8-1.png", "u-8-rightname", (540, 200, 980, 270)),
    ("fix-8-1.png", "u-8-meta", (20, 380, 1220, 700)),
    ("fix-8-1.png", "u-8-charge", (20, 760, 1220, 980)),
    ("fix-8-1.png", "u-8-cargo", (20, 1120, 1230, 1280)),
    ("fix-8-1.png", "u-8-bank", (20, 1160, 900, 1480)),
]
for src, name, box in jobs:
    im = Image.open(base / src)
    w, h = im.size
    x0, y0, x1, y1 = box
    im.crop((max(0, x0), max(0, y0), min(w, x1), min(h, y1))).save(out / f"{name}.png")
    print(name, im.size)
