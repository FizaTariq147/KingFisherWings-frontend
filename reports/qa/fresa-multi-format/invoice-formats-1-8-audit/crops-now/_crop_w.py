from PIL import Image
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit")
out = root / "crops-now"

def crop(src, box, name):
    im = Image.open(root / src)
    im.crop(box).save(out / name)
    print(name, im.size)

crop("fix-1-1.png", (620, 30, 1230, 210), "w-1-letter.png")
crop("fix-1-1.png", (20, 190, 1220, 520), "w-1-parties.png")
crop("fix-1-1.png", (20, 860, 1220, 1120), "w-1-tax.png")
crop("fix-1-1.png", (20, 1180, 1220, 1500), "w-1-bank.png")
crop("fix-2-1.png", (20, 20, 1740, 460), "w-2-head.png")
crop("fix-2-1.png", (20, 400, 1730, 920), "w-2-body.png")
crop("fix-3-1.png", (20, 180, 1220, 450), "w-3-parties.png")
crop("fix-3-1.png", (20, 620, 1220, 1040), "w-3-mid.png")
crop("fix-3-1.png", (20, 1040, 1220, 1400), "w-3-bank.png")
crop("fix-4-1.png", (20, 160, 1220, 560), "w-4-head.png")
crop("fix-4-1.png", (20, 520, 1220, 820), "w-4-charge.png")
crop("fix-4-1.png", (20, 980, 1220, 1360), "w-4-bank.png")
crop("fix-5-1.png", (20, 40, 1220, 180), "w-5-letter.png")
crop("fix-5-1.png", (20, 180, 1220, 460), "w-5-parties.png")
crop("fix-5-1.png", (20, 600, 1220, 1160), "w-5-mid.png")
crop("fix-7-1.png", (20, 180, 1220, 430), "w-7-parties.png")
crop("fix-7-1.png", (20, 400, 1220, 780), "w-7-charge.png")
crop("fix-7-1.png", (20, 860, 1220, 1280), "w-7-bank.png")
crop("fix-8-1.png", (20, 180, 1220, 400), "w-8-parties.png")
crop("fix-8-1.png", (520, 240, 760, 310), "w-8-mark.png")
crop("fix-8-1.png", (20, 400, 1220, 720), "w-8-meta.png")
crop("fix-8-1.png", (20, 740, 1220, 1040), "w-8-charge.png")
crop("fix-8-1.png", (20, 1120, 1220, 1580), "w-8-bank.png")
print("done")
