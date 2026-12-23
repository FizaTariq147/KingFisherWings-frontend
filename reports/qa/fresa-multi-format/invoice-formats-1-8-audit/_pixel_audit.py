from PIL import Image
import os

root = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit"

def load(name):
    return Image.open(os.path.join(root, name)).convert("RGB")

def dark_span(im, y, x0, x1, thr=90):
    px = im.load()
    xs = [x for x in range(x0, x1) if px[x, y][0] < thr and px[x, y][1] < thr and px[x, y][2] < thr]
    return (min(xs), max(xs), len(xs)) if xs else None

# Format 4: find MBL label row and whether value ink exists to its right
im = load("fix-4.png")
px = im.load()
print("FORMAT 4 left labels")
for y in range(360, 560, 1):
    span = dark_span(im, y, 40, 220)
    if span and span[2] > 12:
        val = dark_span(im, y, 230, 560)
        if span[2] > 18:
            print(f"  y={y} label {span} value {val}")

# Format 2 stray totals: dark ink in total column
im2 = load("fix-2.png")
print("FORMAT 2 right column ink rows")
run = None
for y in range(280, 780):
    span = dark_span(im2, y, 1500, 1720, 100)
    if span and span[2] > 6:
        if run and y == run[1] + 1:
            run[1] = y
        else:
            if run:
                print(" ", run)
            run = [y, y, span]
    elif run:
        print(" ", run)
        run = None

# Format 5 tax box: search light blue on right below charge
im5 = load("fix-5.png")
px5 = im5.load()
print("FORMAT 5 right light-blue rows")
for y in range(900, 1120):
    n = 0
    whites = 0
    darks = 0
    for x in range(900, 1220):
        r, g, b = px5[x, y]
        if b > 180 and g > 160 and r < 200 and b > r + 15:
            n += 1
            if min(r, g, b) > 230:
                whites += 1
            if r < 90 and g < 90 and b < 110:
                darks += 1
    if n > 30:
        print(f"  y={y} blue={n} white={whites} dark={darks}")

# Format 7 charge header
im7 = load("fix-7.png")
px7 = im7.load()
print("FORMAT 7 blue rows")
for y in range(680, 820):
    n = sum(1 for x in range(40, 1200, 2) if px7[x, y][2] > px7[x, y][0] + 25 and px7[x, y][2] > 140)
    if n > 40:
        print(" ", y, n)

# Format 1 title
im1 = load("fix-1.png")
p1 = im1.load()
print("FORMAT 1 dark rows 140-230")
for y in range(140, 240):
    xs = [x for x in range(im1.size[0]) if p1[x, y][0] < 60]
    if len(xs) > 30:
        print(f"  y={y} x={min(xs)}-{max(xs)} n={len(xs)}")

# Format 3 shipper white hole: count near-white pixels in shipper band vs panel blue
im3 = load("fix-3.png")
px3 = im3.load()
print("FORMAT 3 panel color samples")
for y in range(300, 520, 8):
    blues = whites = 0
    for x in range(700, 1180, 2):
        r, g, b = px3[x, y]
        if b > 200 and g > 180 and r > 140:
            blues += 1
        if r > 245 and g > 245 and b > 245:
            whites += 1
    print(f"  y={y} panelish={blues} white={whites}")

# Format 3 charge vertical rules: at mid charge body, count dark verticals
print("FORMAT 3 charge body verticals")
for y in (940, 960, 980):
    xs = [x for x in range(20, 1220) if px3[x, y][0] < 80]
    print(" ", y, "dark xs sample", xs[:12], "count", len(xs))
