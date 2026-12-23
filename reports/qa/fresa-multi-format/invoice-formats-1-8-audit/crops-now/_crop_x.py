from PIL import Image
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit")
out = root / "crops-now"
pins = root / "pins-now"

def crop(src, box, name, base=root):
    Image.open(base / src).crop(box).save(out / name)

# Format-7 address right edge around the crumb wipe. pdf x 300-380, bill y ~704
# portrait y from top = (842 - pdfY) * 150/72
def py(pdf_y):
    return int((842 - pdf_y) * 150 / 72)

def px(pdf_x):
    return int(pdf_x * 150 / 72)

crop("fix-7-1.png", (px(120), py(712), px(400), py(655)), "x-7-bill.png")
crop("fix-1-1.png", (px(14), py(560), px(250), py(520)), "x-1-cargo.png")
crop("fix-1-1.png", (px(14), py(530), px(582), py(470)), "x-1-charges.png")
crop("fix-2-1.png", (20, 620, 900, 760), "x-2-cargo.png")
crop("fix-3-1.png", (px(14), py(560), px(582), py(470)), "x-3-charges.png")
crop("fix-4-1.png", (px(14), py(470), px(582), py(400)), "x-4-charges.png")
crop("fix-5-1.png", (px(14), py(500), px(582), py(400)), "x-5-charges.png")
crop("fix-7-1.png", (px(14), py(560), px(582), py(470)), "x-7-charges.png")
crop("fix-8-1.png", (px(14), py(430), px(582), py(330)), "x-8-charges.png")
crop("fix-1-1.png", (px(300), py(760), px(582), py(680)), "x-1-meta.png")
crop("fix-5-1.png", (px(120), py(760), px(590), py(640)), "x-5-parties.png")
crop("fix-4-1.png", (px(14), py(760), px(400), py(620)), "x-4-parties.png")
print("fix crops", py(704), px(332))
if pins.exists():
    print("pins", list(pins.glob("pin-*"))[:12])
