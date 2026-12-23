from PIL import Image
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit")

def dark(px, x, y, thresh=90):
    r, g, b = px[x, y][:3]
    return r < thresh and g < thresh and b < thresh

def scan_charge(name, y0, y1, x0, x1):
    im = Image.open(root / name).convert("RGB")
    px = im.load()
    w, h = im.size
    # vertical rule columns: many dark pixels in a 1px column
    rules = []
    for x in range(x0, min(x1, w - 1)):
        hits = 0
        for y in range(y0, min(y1, h)):
            if dark(px, x, y, 140):
                hits += 1
        if hits > (y1 - y0) * 0.45:
            if not rules or x - rules[-1] > 2:
                rules.append(x)
    collisions = []
    for rx in rules:
        for y in range(y0, min(y1, h)):
            # ink 1-2 px either side of a rule, excluding the rule itself
            left = dark(px, rx - 2, y, 80) or dark(px, rx - 1, y, 80)
            right = dark(px, min(w - 1, rx + 1), y, 80) or dark(px, min(w - 1, rx + 2), y, 80)
            if left and right:
                collisions.append((rx, y))
                break
    print(name, "rules", rules, "cross", collisions[:12], "count", len(collisions))

# portrait pages
scan_charge("fix-1-1.png", 700, 980, 30, 1210)
scan_charge("fix-3-1.png", 700, 980, 30, 1210)
scan_charge("fix-4-1.png", 620, 820, 30, 1210)
scan_charge("fix-5-1.png", 620, 860, 30, 1210)
scan_charge("fix-7-1.png", 500, 700, 30, 1210)
scan_charge("fix-8-1.png", 820, 1040, 30, 1210)
scan_charge("fix-2-1.png", 430, 560, 20, 1730)

# Format-8 cargo floor: find last container ink vs bottom rule
im = Image.open(root / "fix-8-1.png").convert("RGB")
px = im.load()
print("f8 size", im.size)
for y in range(1120, 1260):
    ink = sum(1 for x in range(40, 180) if dark(px, x, y, 100))
    if ink > 8:
        print("f8 cargo ink y", y, "ink", ink)
