from PIL import Image
import os

base = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit"
out = os.path.join(base, "crops-now")

def crop(src, name, box):
    im = Image.open(os.path.join(base, src))
    im.crop(box).save(os.path.join(out, name))
    print(name, im.size, box)

# Format 2 landscape 1755x1240. Crop by image pixels.
crop("fix-2-1.png", "u-2-head.png", (0, 0, 1755, 200))
crop("fix-2-1.png", "u-2-parties.png", (0, 180, 1755, 430))
crop("fix-2-1.png", "u-2-charge.png", (0, 400, 1755, 620))
crop("fix-2-1.png", "u-2-mid.png", (0, 580, 1755, 820))
crop("fix-2-1.png", "u-2-bank.png", (0, 780, 1755, 1100))
crop("fix-2-1.png", "u-2-foot.png", (0, 1100, 1755, 1240))

# Format 1 remaining bands
crop("fix-1-1.png", "u-1-chargehead.png", (20, 620, 1220, 760))
crop("fix-1-1.png", "u-1-bankfull.png", (20, 1180, 1220, 1580))
crop("fix-1-1.png", "u-1-foot.png", (0, 1650, 1238, 1754))
crop("fix-1-1.png", "u-1-due.png", (20, 300, 700, 430))

# Format 3 credit term gap and footer
crop("fix-3-1.png", "u-3-credit.png", (80, 300, 700, 430))
crop("fix-3-1.png", "u-3-footbar.png", (0, 1660, 1238, 1754))

# Format 5 GSTIN gap
crop("fix-5-1.png", "u-5-gstin.png", (20, 220, 700, 360))

# Format 7 charge header and credit
crop("fix-7-1.png", "u-7-credit.png", (80, 280, 700, 400))
crop("fix-7-1.png", "u-7-chargehead.png", (20, 500, 1220, 640))
crop("fix-7-1.png", "u-7-bankfull.png", (20, 980, 1220, 1400))

# Format 8 charge values and customer right edge
crop("fix-8-1.png", "u-8-chargeval.png", (20, 800, 1220, 960))
crop("fix-8-1.png", "u-8-custright.png", (560, 230, 1220, 430))
crop("fix-8-1.png", "u-8-bankfull.png", (20, 1180, 1220, 1500))

# Format 4 amount right edge
crop("fix-4-1.png", "u-4-amtedge.png", (900, 540, 1230, 680))
crop("fix-4-1.png", "u-4-bankfull.png", (20, 900, 1220, 1280))

# Format 5 cargo full
crop("fix-5-1.png", "u-5-cargofull.png", (20, 980, 1220, 1160))
crop("fix-3-1.png", "u-3-bankfull.png", (20, 1080, 1220, 1400))
