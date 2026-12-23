from PIL import Image
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit")
out = root / "crops-now"

def crop(src, box, name, base=root):
    Image.open(base / src).crop(box).save(out / name)

crop("fix-2-1.png", (10, 430, 1740, 540), "x4-2-chghead.png")
crop("fix-3-1.png", (620, 40, 1220, 200), "x4-3-letter.png")
crop("fix-8-1.png", (20, 1280, 1220, 1420), "x4-8-cargo.png")
crop("pins-now/pin-8.png", (20, 700, 1220, 860), "x4-pin-8-chg.png")
crop("fix-1-1.png", (700, 40, 1220, 180), "x4-1-letter.png")
print("ok")
