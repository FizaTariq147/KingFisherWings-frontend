from PIL import Image
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit")
out = root / "crops-now"

def crop(src, box, name):
    im = Image.open(root / src)
    im.crop(box).save(out / name)
    print(name, im.size)

crop("fix-1-1.png", (20, 1180, 1220, 1520), "v-1-bank.png")
crop("fix-5-1.png", (700, 40, 1230, 170), "v-5-letter-right.png")
crop("fix-4-1.png", (20, 1080, 1230, 1480), "v-4-bankfull.png")
crop("fix-8-1.png", (20, 1180, 1230, 1580), "v-8-bankfull.png")
crop("fix-2-1.png", (20, 140, 1740, 460), "v-2-meta-full.png")
crop("fix-7-1.png", (300, 250, 760, 340), "v-7-no.png")
crop("fix-5-1.png", (900, 300, 1230, 390), "v-5-consignee-edge.png")
crop("fix-1-1.png", (40, 900, 1220, 1120), "v-1-charge.png")

# Dark pixels immediately left of Format-8 right customer name.
im = Image.open(root / "fix-8-1.png").convert("L")
# customer baseline ~710.5 pdf -> image y (842-710.5)*150/72 ≈ 274
band = im.crop((540, 250, 720, 300))
band.save(out / "v-8-mark-band.png")
px = band.load()
w, h = band.size
hits = []
for y in range(h):
    for x in range(w):
        if px[x, y] < 80:
            hits.append((x, y))
if hits:
    xs = [p[0] for p in hits]
    ys = [p[1] for p in hits]
    print("dark", min(xs), max(xs), min(ys), max(ys), "count", len(hits))
    # leftmost cluster before x corresponding to pdf 292
    # crop starts at image x 540; pdf x = (540+local) * 72/150
    left = [p for p in hits if p[0] < 70]
    print("leftish", left[:30], "n", len(left))
else:
    print("no dark pixels")
print("done")
