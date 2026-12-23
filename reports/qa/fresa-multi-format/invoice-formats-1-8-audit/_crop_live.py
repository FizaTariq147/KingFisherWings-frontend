from PIL import Image
import os

root = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit"
out = os.path.join(root, "crops-now")
os.makedirs(out, exist_ok=True)

# Portrait bands at 150 dpi, page ~1754 tall
portrait = {
    "head": (0, 420),
    "meta": (400, 860),
    "mid": (820, 1280),
    "low": (1220, 1754),
}
landscape = {
    "head": (0, 340),
    "meta": (300, 620),
    "mid": (560, 920),
    "low": (880, 1240),
}

for n in (1, 3, 4, 5, 7, 8):
    im = Image.open(os.path.join(root, f"fix-{n}.png"))
    for name, (y0, y1) in portrait.items():
        im.crop((0, y0, im.size[0], min(y1, im.size[1]))).save(os.path.join(out, f"n-f{n}-{name}.png"))
    pin = Image.open(os.path.join(root, f"pin-invoice-report-format-{ {1: '1-tax-invoice-india', 3: '3-summary-invoice', 4: '4-standard-tax-invoice', 5: '5-tax-invoice-india', 7: '7-simple-invoice', 8: '8-standard-invoice-arabic'}[n] }-1.png"))
    for name, (y0, y1) in portrait.items():
        pin.crop((0, y0, pin.size[0], min(y1, pin.size[1]))).save(os.path.join(out, f"p-f{n}-{name}.png"))

im = Image.open(os.path.join(root, "fix-2.png"))
for name, (y0, y1) in landscape.items():
    im.crop((0, y0, im.size[0], min(y1, im.size[1]))).save(os.path.join(out, f"n-f2-{name}.png"))
pin = Image.open(os.path.join(root, "pin-invoice-report-format-2-tax-invoice-india-1.png"))
for name, (y0, y1) in landscape.items():
    pin.crop((0, y0, pin.size[0], min(y1, pin.size[1]))).save(os.path.join(out, f"p-f2-{name}.png"))

print("crops", len(os.listdir(out)))
print("fix-3", Image.open(os.path.join(root, "fix-3.png")).size)
print("fix-2", Image.open(os.path.join(root, "fix-2.png")).size)
print("pin-3", Image.open(os.path.join(root, "pin-invoice-report-format-3-summary-invoice-1.png")).size)
print("pin-2", Image.open(os.path.join(root, "pin-invoice-report-format-2-tax-invoice-india-1.png")).size)
