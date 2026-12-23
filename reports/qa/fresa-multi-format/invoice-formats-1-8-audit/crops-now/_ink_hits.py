"""Find dark text pixels that sit on or across nearby vertical rules."""
from PIL import Image
from pathlib import Path

root = Path(__file__).resolve().parent.parent


def is_dark(px):
    return px[0] < 80 and px[1] < 80 and px[2] < 80


def vertical_rules(im, y0, y1, min_run=18):
    w, _ = im.size
    pix = im.load()
    rules = []
    x = 0
    while x < w:
        run = 0
        for y in range(y0, y1):
            if is_dark(pix[x, y]) or (pix[x, y][0] < 140 and pix[x, y][2] < 160 and abs(pix[x, y][0] - pix[x, y][2]) < 30):
                run += 1
        if run >= min_run:
            rules.append(x)
            x += 1
            continue
        x += 1
    # collapse adjacent columns into one rule center
    groups = []
    for x in rules:
        if not groups or x - groups[-1][-1] > 2:
            groups.append([x])
        else:
            groups[-1].append(x)
    return [sum(g) // len(g) for g in groups]


def text_crosses(im, y0, y1, rules, pad=1):
    pix = im.load()
    hits = []
    for rx in rules:
        for x in range(rx - pad, rx + pad + 1):
            if x < 0 or x >= im.size[0]:
                continue
            dark_rows = [y for y in range(y0, y1) if is_dark(pix[x, y])]
            # A rule itself is a long dark column. Text crossing a rule leaves
            # dark pixels just beside the rule, or a broken rule with side ink.
            if len(dark_rows) < 3:
                continue
            side = 0
            for y in dark_rows:
                for dx in (-3, -2, 2, 3):
                    xx = x + dx
                    if 0 <= xx < im.size[0] and is_dark(pix[xx, y]):
                        side += 1
                        break
            if side >= 4:
                hits.append((rx, side, dark_rows[0], dark_rows[-1]))
    return hits


checks = [
    ("1-chg", "fix-1-1.png", 680, 760),
    ("1-cargo", "fix-1-1.png", 620, 690),
    ("2-chg", "fix-2-1.png", 450, 560),
    ("3-chg", "fix-3-1.png", 640, 760),
    ("4-chg", "fix-4-1.png", 620, 720),
    ("5-chg", "fix-5-1.png", 620, 760),
    ("7-chg", "fix-7-1.png", 500, 620),
    ("8-chg", "fix-8-1.png", 860, 980),
    ("8-cargo", "fix-8-1.png", 1100, 1240),
    ("5-cargo", "fix-5-1.png", 1040, 1160),
]

for name, fname, y0, y1 in checks:
    im = Image.open(root / fname).convert("RGB")
    rules = vertical_rules(im, y0, y1)
    hits = text_crosses(im, y0, y1, rules)
    print(name, "rules", rules, "hits", hits)
