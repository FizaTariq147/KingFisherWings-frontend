from PIL import Image
import os

root = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit"
out = os.path.join(root, "crops-now")
pins = {
    1: "pin-invoice-report-format-1-tax-invoice-india-1.png",
    2: "pin-invoice-report-format-2-tax-invoice-india-1.png",
    3: "pin-invoice-report-format-3-summary-invoice-1.png",
    4: "pin-invoice-report-format-4-standard-tax-invoice-1.png",
    5: "pin-invoice-report-format-5-tax-invoice-india-1.png",
    7: "pin-invoice-report-format-7-simple-invoice-1.png",
    8: "pin-invoice-report-format-8-standard-invoice-arabic-1.png",
}
for n, name in pins.items():
    im = Image.open(os.path.join(root, name))
    h = im.size[1]
    for label, a, b in (("head", 0, 0.28), ("meta", 0.24, 0.52), ("mid", 0.48, 0.76), ("low", 0.72, 1)):
        im.crop((0, int(h * a), im.size[0], int(h * b))).save(os.path.join(out, f"p-f{n}-{label}.png"))
    print(n, im.size)
