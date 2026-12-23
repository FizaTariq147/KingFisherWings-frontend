from PIL import Image
import os

root = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit"
out = os.path.join(root, "crops-now")

def crop(src, name, box):
    Image.open(os.path.join(root, src)).crop(box).save(os.path.join(out, name))

# Format 3 tax/words band from ink scan
crop("fix-3.png", "v-f3-tax.png", (20, 960, 1220, 1260))
crop("fix-3.png", "v-f3-bank.png", (20, 1230, 1220, 1500))
# Format 4 left meta including MBL
crop("fix-4.png", "v-f4-mbl.png", (30, 430, 700, 620))
# Format 2 header strip only
crop("fix-2.png", "v-f2-hdr.png", (30, 300, 1720, 390))
crop("fix-2.png", "v-f2-floor.png", (900, 430, 1740, 620))
# Format 5 right tax search
crop("fix-5.png", "v-f5-right.png", (820, 860, 1230, 1160))
crop("fix-5.png", "v-f5-cargo.png", (20, 1080, 1220, 1220))
# Format 7 tax box
crop("fix-7.png", "v-f7-tax.png", (620, 860, 1220, 1040))
crop("fix-7.png", "v-f7-ch.png", (30, 760, 1220, 870))
# Format 1 letterhead and bill to
crop("fix-1.png", "v-f1-top.png", (500, 40, 1230, 280))
crop("fix-1.png", "v-f1-bill.png", (20, 250, 700, 360))

def blue_rows(path, x0, x1):
    im = Image.open(os.path.join(root, path)).convert("RGB")
    px = im.load()
    print(path, "blue rows", x0, x1)
    run = None
    for y in range(im.size[1]):
        blue = 0
        for x in range(x0, min(x1, im.size[0]), 2):
            r, g, b = px[x, y]
            if b > r + 20 and b > 140 and g > 80:
                blue += 1
        if blue > 12:
            if run and y == run[1] + 1:
                run[1] = y
            else:
                if run:
                    print(" ", run)
                run = [y, y]
        elif run:
            print(" ", run)
            run = None
    if run:
        print(" ", run)

blue_rows("fix-3.png", 980, 1210)
blue_rows("fix-5.png", 900, 1210)
blue_rows("fix-7.png", 980, 1210)
blue_rows("fix-1.png", 980, 1210)

# Format 4 MBL value: look for dark pixels right of MBL label
im = Image.open(os.path.join(root, "fix-4.png")).convert("RGB")
px = im.load()
print("f4 size", im.size)
for y in range(480, 620):
    dark = sum(1 for x in range(180, 520) if px[x, y][0] < 80)
    if dark > 8:
        print(" f4 dark", y, dark)
