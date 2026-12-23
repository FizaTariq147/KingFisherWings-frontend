from PIL import Image
import os

root = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit"
out = os.path.join(root, "crops-now")

def crop(src, name, box):
    im = Image.open(os.path.join(root, src))
    im.crop(box).save(os.path.join(out, name))
    print(name, im.size)

# Format 1 parties and cargo
crop("fix-1.png", "t-f1-party.png", (40, 300, 1200, 560))
crop("fix-1.png", "t-f1-cargo.png", (30, 560, 1210, 680))
crop("fix-1.png", "t-f1-chhead.png", (30, 640, 1210, 760))
# Format 2 charge floor and headers
crop("fix-2.png", "t-f2-chhead.png", (20, 280, 1730, 520))
crop("fix-2.png", "t-f2-total.png", (20, 480, 1730, 780))
# Format 4 parties
crop("fix-4.png", "t-f4-meta2.png", (30, 280, 1210, 720))
# Format 5 tax zoom right
crop("fix-5.png", "t-f5-taxz.png", (860, 900, 1220, 1120))
# Format 7 charge row
crop("fix-7.png", "t-f7-row.png", (30, 760, 1210, 900))
# Format 8 bank and cargo
crop("fix-8.png", "t-f8-cargo.png", (30, 980, 1210, 1280))
crop("fix-8.png", "t-f8-bank.png", (30, 1180, 1210, 1550))
