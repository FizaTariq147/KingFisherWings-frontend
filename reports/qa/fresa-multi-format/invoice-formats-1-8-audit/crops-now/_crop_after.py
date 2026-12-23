from PIL import Image
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit")
out = root / "crops-now"

def crop(src, box, name):
    Image.open(root / src).crop(box).save(out / name)

crop("fix-1-1.png", (620, 40, 1220, 190), "d-1-letter.png")
crop("fix-1-1.png", (20, 200, 1220, 520), "d-1-party.png")
crop("fix-1-1.png", (20, 540, 1220, 780), "d-1-mid.png")
crop("fix-7-1.png", (40, 190, 900, 400), "d-7-bill.png")
crop("fix-7-1.png", (20, 190, 1220, 420), "d-7-party.png")
crop("fix-4-1.png", (20, 900, 700, 1120), "d-4-bank.png")
crop("fix-8-1.png", (20, 1180, 700, 1360), "d-8-bank.png")
crop("fix-4-1.png", (20, 170, 1220, 560), "d-4-party.png")
crop("fix-8-1.png", (20, 170, 1220, 620), "d-8-party.png")
crop("fix-8-1.png", (20, 1080, 1220, 1280), "d-8-cargo.png")
crop("fix-5-1.png", (20, 170, 1220, 560), "d-5-party.png")
crop("fix-3-1.png", (20, 190, 1220, 560), "d-3-party.png")
crop("fix-2-1.png", (10, 160, 1740, 430), "d-2-party.png")
crop("fix-2-1.png", (10, 560, 1200, 760), "d-2-cargo.png")
print("ok")
