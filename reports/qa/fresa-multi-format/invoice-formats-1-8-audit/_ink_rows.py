from PIL import Image
import os

root = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit"

def scan(path, y0, y1, x0=0, x1=None, dark=90, step=1):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    x1 = w if x1 is None else x1
    px = im.load()
    print(f"\n== {os.path.basename(path)} y {y0}-{y1} x {x0}-{x1} {w}x{h}")
    run = None
    for y in range(y0, min(y1, h)):
        ink = 0
        blue = 0
        for x in range(x0, x1, step):
            r, g, b = px[x, y]
            if r < dark and g < dark and b < dark:
                ink += 1
            if b > r + 25 and b > g + 10 and b > 120:
                blue += 1
        kind = None
        if blue > 30:
            kind = "blue"
        elif ink > 8:
            kind = "ink"
        if kind:
            if run and run[2] == kind and y == run[1] + 1:
                run[1] = y
                run[3] = max(run[3], ink)
                run[4] = max(run[4], blue)
            else:
                if run:
                    print(f"  {run[2]:4} y={run[0]}-{run[1]} ink={run[3]} blue={run[4]}")
                run = [y, y, kind, ink, blue]
        elif run:
            print(f"  {run[2]:4} y={run[0]}-{run[1]} ink={run[3]} blue={run[4]}")
            run = None
    if run:
        print(f"  {run[2]:4} y={run[0]}-{run[1]} ink={run[3]} blue={run[4]}")

# Format 1 party/cargo region ~ meta 0.12-0.38 of 1754 => 210-667
scan(os.path.join(root, "fix-1.png"), 300, 620, 40, 1200, step=2)
# Format 3 charge through remarks ~ 0.34-0.72 => 596-1263
scan(os.path.join(root, "fix-3.png"), 860, 1280, 20, 1220, step=2)
# Format 7 charge/totals
scan(os.path.join(root, "fix-7.png"), 620, 1100, 20, 1220, step=2)
# Format 5 tax/cargo
scan(os.path.join(root, "fix-5.png"), 780, 1200, 20, 1220, step=2)
