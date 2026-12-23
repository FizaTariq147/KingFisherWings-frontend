from PIL import Image
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit")
out = root / "crops-now"

def py(pdf_y):
    return int((842 - pdf_y) * 150 / 72)

def px(pdf_x):
    return int(pdf_x * 150 / 72)

def crop(src, box, name):
    Image.open(root / src).crop(box).save(out / name)

crop("fix-2-1.png", (20, 500, 1720, 640), "x3-2-charges.png")
crop("fix-4-1.png", (px(14), py(455), px(582), py(415)), "x3-4-chghead.png")
crop("fix-5-1.png", (px(14), py(545), px(582), py(490)), "x3-5-chghead.png")
crop("fix-4-1.png", (px(14), py(410), px(360), py(350)), "x3-4-bank.png")
crop("fix-8-1.png", (px(14), py(290), px(400), py(230)), "x3-8-bank.png")
crop("fix-3-1.png", (px(500), py(820), px(590), py(760)), "x3-3-letter.png")
crop("fix-4-1.png", (px(300), py(820), px(590), py(750)), "x3-4-letter.png")
crop("fix-7-1.png", (px(300), py(820), px(590), py(750)), "x3-7-letter.png")
crop("fix-8-1.png", (px(300), py(820), px(590), py(750)), "x3-8-letter.png")
crop("fix-5-1.png", (px(14), py(430), px(582), py(360)), "x3-5-cargo.png")
print("ok", py(400))
