from PIL import Image
from pathlib import Path

base = Path(__file__).resolve().parent.parent
out = Path(__file__).resolve().parent
out.mkdir(exist_ok=True)

jobs = [
    ("fix-1-1.png", "r-1-parties", (20, 180, 900, 420)),
    ("fix-1-1.png", "r-1-letter", (700, 20, 1230, 180)),
    ("fix-1-1.png", "r-1-cargo", (20, 780, 1220, 920)),
    ("fix-1-1.png", "r-1-charge", (20, 880, 1220, 1180)),
    ("fix-1-1.png", "r-1-tax", (620, 1120, 1220, 1320)),
    ("fix-1-1.png", "r-1-bank", (20, 1280, 700, 1520)),
    ("fix-1-1.png", "r-1-foot", (0, 1640, 1238, 1754)),
    ("fix-2-1.png", "r-2-client", (40, 140, 620, 420)),
    ("fix-2-1.png", "r-2-meta", (600, 140, 1700, 430)),
    ("fix-2-1.png", "r-2-charge", (40, 400, 1720, 620)),
    ("fix-2-1.png", "r-2-tax", (1100, 560, 1720, 760)),
    ("fix-2-1.png", "r-2-cargo", (40, 720, 1200, 880)),
    ("fix-2-1.png", "r-2-bank", (40, 860, 900, 1120)),
    ("fix-3-1.png", "r-3-parties", (40, 180, 1200, 430)),
    ("fix-3-1.png", "r-3-charge", (40, 620, 1200, 860)),
    ("fix-3-1.png", "r-3-cargo", (40, 820, 1200, 980)),
    ("fix-3-1.png", "r-3-bank", (40, 1040, 1200, 1320)),
    ("fix-3-1.png", "r-3-collect", (0, 1480, 800, 1680)),
    ("fix-3-1.png", "r-3-foot", (0, 1640, 1238, 1754)),
    ("fix-4-1.png", "r-4-parties", (20, 160, 700, 520)),
    ("fix-4-1.png", "r-4-meta", (680, 160, 1220, 520)),
    ("fix-4-1.png", "r-4-charge", (20, 500, 1220, 720)),
    ("fix-4-1.png", "r-4-bank", (20, 760, 900, 1100)),
    ("fix-5-1.png", "r-5-parties", (20, 160, 900, 420)),
    ("fix-5-1.png", "r-5-meta", (20, 360, 1220, 620)),
    ("fix-5-1.png", "r-5-charge", (20, 600, 1220, 820)),
    ("fix-5-1.png", "r-5-tax", (620, 860, 1220, 1080)),
    ("fix-5-1.png", "r-5-cargo", (20, 980, 1220, 1160)),
    ("fix-5-1.png", "r-5-bank", (20, 1180, 700, 1420)),
    ("fix-5-1.png", "r-5-foot", (0, 1640, 1238, 1754)),
    ("fix-7-1.png", "r-7-parties", (20, 180, 900, 420)),
    ("fix-7-1.png", "r-7-charge", (20, 400, 1220, 620)),
    ("fix-7-1.png", "r-7-tax", (200, 620, 1220, 900)),
    ("fix-7-1.png", "r-7-bank", (20, 880, 900, 1280)),
    ("fix-7-1.png", "r-7-foot", (0, 1640, 1238, 1754)),
    ("fix-8-1.png", "r-8-parties", (20, 160, 1220, 400)),
    ("fix-8-1.png", "r-8-meta", (20, 380, 1220, 700)),
    ("fix-8-1.png", "r-8-charge", (20, 680, 1220, 900)),
    ("fix-8-1.png", "r-8-cargo", (20, 900, 1220, 1080)),
    ("fix-8-1.png", "r-8-bank", (20, 1060, 900, 1400)),
]

for src, name, box in jobs:
    im = Image.open(base / src)
    crop = im.crop(box)
    crop.save(out / f"{name}.png")
    print(name, crop.size)
