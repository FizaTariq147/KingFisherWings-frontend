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

crop("fix-1-1.png", (px(14), py(562), px(200), py(528)), "x2-1-cargo.png")
crop("fix-5-1.png", (px(120), py(710), px(220), py(692)), "x2-5-gstin.png")
crop("fix-2-1.png", (40, 700, 980, 860), "x2-2-cargo.png")
crop("fix-4-1.png", (px(14), py(280), px(200), py(230)), "x2-4-bankleft.png")
crop("fix-8-1.png", (px(14), py(250), px(200), py(200)), "x2-8-bankleft.png")
crop("fix-1-1.png", (px(14), py(530), px(582), py(500)), "x2-1-chghead.png")
print("ok")
