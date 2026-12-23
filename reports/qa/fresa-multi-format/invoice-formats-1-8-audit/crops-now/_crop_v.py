from PIL import Image
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit")
out = root / "crops-now"
out.mkdir(exist_ok=True)

def crop(src, box, name):
    im = Image.open(src)
    im.crop(box).save(out / name)
    print(name, im.size)

# Portrait 150dpi pages are about 1240 x 1754. Format-2 landscape about 1755 x 1240.
crop(root / "fix-1-1.png", (620, 40, 1200, 220), "v-1-letter.png")
crop(root / "fix-1-1.png", (40, 200, 1200, 520), "v-1-parties.png")
crop(root / "fix-1-1.png", (40, 1480, 1200, 1720), "v-1-foot.png")
crop(root / "fix-1-1.png", (700, 980, 1220, 1180), "v-1-tax.png")
crop(root / "fix-3-1.png", (80, 250, 780, 430), "v-3-parties.png")
crop(root / "fix-5-1.png", (40, 250, 1220, 430), "v-5-parties.png")
crop(root / "fix-7-1.png", (80, 240, 1100, 420), "v-7-parties.png")
crop(root / "fix-8-1.png", (520, 230, 900, 310), "v-8-mark.png")
crop(root / "fix-4-1.png", (40, 1450, 1200, 1720), "v-4-bank.png")
crop(root / "fix-8-1.png", (40, 1450, 1200, 1720), "v-8-bank.png")
crop(root / "fix-3-1.png", (40, 1450, 1200, 1720), "v-3-bank.png")
crop(root / "fix-2-1.png", (40, 40, 900, 420), "v-2-head.png")
crop(root / "fix-5-1.png", (620, 40, 1200, 200), "v-5-letter.png")
crop(root / "fix-4-1.png", (980, 700, 1230, 860), "v-4-amt.png")
print("done")
