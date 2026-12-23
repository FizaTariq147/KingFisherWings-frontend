from PIL import Image
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit")
out = root / "crops-now"

def crop(src, box, name):
    Image.open(root / src).crop(box).save(out / name)

crop("fix-5-1.png", (40, 250, 700, 360), "w-5-gstin.png")
crop("fix-7-1.png", (180, 250, 760, 390), "w-7-bill.png")
crop("fix-3-1.png", (80, 300, 760, 400), "w-3-credit.png")
crop("fix-1-1.png", (700, 70, 1220, 175), "w-1-letter-tight.png")
print("ok")
