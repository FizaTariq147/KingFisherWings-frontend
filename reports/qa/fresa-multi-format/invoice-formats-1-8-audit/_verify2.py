from PIL import Image
import os

root = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit"
out = os.path.join(root, "crops-now")

def crop(src, name, box):
    Image.open(os.path.join(root, src)).crop(box).save(os.path.join(out, name))

crop("fix-3.png", "v-f3-tax2.png", (20, 780, 1220, 980))
crop("fix-3.png", "v-f3-meta2.png", (20, 280, 1220, 860))
crop("fix-4.png", "v-f4-left.png", (20, 300, 640, 560))
crop("fix-4.png", "v-f4-right.png", (620, 300, 1220, 560))
crop("fix-7.png", "v-f7-table.png", (20, 760, 1220, 880))
crop("fix-1.png", "v-f1-title.png", (0, 180, 1238, 280))
crop("fix-2.png", "v-f2-parties.png", (20, 140, 1730, 340))
crop("fix-5.png", "v-f5-taxlbl.png", (880, 960, 1220, 1060))
crop("pin-invoice-report-format-5-tax-invoice-india-1.png", "v-pin5-tax.png", (880, 900, 1220, 1040))
crop("pin-invoice-report-format-1-tax-invoice-india-1.png", "v-pin1-title.png", (0, 180, 1238, 280))
crop("pin-invoice-report-format-2-tax-invoice-india-1.png", "v-pin2-floor.png", (900, 430, 1740, 700))
crop("pin-invoice-report-format-3-summary-invoice-1.png", "v-pin3-tax.png", (20, 620, 1220, 980))
crop("fix-8.png", "v-f8-ch.png", (20, 820, 1220, 1040))

# Format 5 tax header label contrast: count near-white vs dark pixels in header band
im = Image.open(os.path.join(root, "fix-5.png")).convert("RGB")
px = im.load()
# find light-blue header on right
for y in range(900, 1100):
    blues = 0
    white = 0
    dark = 0
    for x in range(900, 1220):
        r, g, b = px[x, y]
        if b > r + 20 and b > 150 and 120 < g < 240:
            blues += 1
            if r > 220 and g > 220 and b > 220:
                white += 1
            if r < 80 and g < 80 and b < 90:
                dark += 1
    if blues > 40:
        print("f5 header", y, "blue", blues, "white", white, "dark", dark)

im3 = Image.open(os.path.join(root, "fix-3.png")).convert("RGB")
print("f3", im3.size)
# title x extent for format 1
im1 = Image.open(os.path.join(root, "fix-1.png")).convert("L")
p1 = im1.load()
for y in range(200, 250):
    xs = [x for x in range(im1.size[0]) if p1[x, y] < 80]
    if len(xs) > 20:
        print("f1 title ink", y, min(xs), max(xs), len(xs))
        break
