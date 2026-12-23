from PIL import Image
import os

root = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit"
out = os.path.join(root, "crops-now")
os.makedirs(out, exist_ok=True)

# name, file, list of (tag, top_frac, bot_frac)
jobs = [
    ("f1", "fix-1.png"),
    ("f2", "fix-2.png"),
    ("f3", "fix-3.png"),
    ("f4", "fix-4.png"),
    ("f5", "fix-5.png"),
    ("f7", "fix-7.png"),
    ("f8", "fix-8.png"),
]
bands = [
    ("letter", 0.00, 0.14),
    ("meta", 0.12, 0.38),
    ("charge", 0.34, 0.58),
    ("tax", 0.48, 0.72),
    ("low", 0.62, 0.92),
]
for name, fname in jobs:
    im = Image.open(os.path.join(root, fname))
    w, h = im.size
    print(name, w, h)
    for tag, a, b in bands:
        crop = im.crop((0, int(h * a), w, int(h * b)))
        crop.save(os.path.join(out, f"a-{name}-{tag}.png"))
