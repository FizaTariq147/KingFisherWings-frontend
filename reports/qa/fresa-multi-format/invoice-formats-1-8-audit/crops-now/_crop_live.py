from PIL import Image
import os

base = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit"
out = os.path.join(base, "crops-now")
os.makedirs(out, exist_ok=True)
scale = 150 / 72.0


def crop_pdf(src, name, page_h, x0, y0, x1, y1, rotate90=False, page_w=595.0):
    im = Image.open(os.path.join(base, src))
    if rotate90:
        left = int(y0 * scale)
        right = int(y1 * scale)
        top = int((page_w - x1) * scale)
        bottom = int((page_w - x0) * scale)
    else:
        left = int(x0 * scale)
        right = int(x1 * scale)
        top = int((page_h - y1) * scale)
        bottom = int((page_h - y0) * scale)
    left = max(0, left)
    top = max(0, top)
    right = min(im.size[0], right)
    bottom = min(im.size[1], bottom)
    im.crop((left, top, right, bottom)).save(os.path.join(out, name))
    print(name, im.size, left, top, right, bottom)


# Format 1
crop_pdf("fix-1-1.png", "u-1-parties.png", 842, 10, 600, 585, 760)
crop_pdf("fix-1-1.png", "u-1-cargo.png", 842, 10, 520, 585, 575)
crop_pdf("fix-1-1.png", "u-1-charge.png", 842, 10, 455, 585, 525)
crop_pdf("fix-1-1.png", "u-1-tax.png", 842, 300, 320, 585, 410)
crop_pdf("fix-1-1.png", "u-1-bank.png", 842, 10, 70, 400, 230)
crop_pdf("fix-1-1.png", "u-1-foot.png", 842, 10, 0, 585, 70)

# Format 2 rotated: media page is 595 x 842, visual landscape
crop_pdf("fix-2-1.png", "u-2-parties.png", 595, 100, 40, 220, 820, rotate90=True, page_w=595)
crop_pdf("fix-2-1.png", "u-2-charge.png", 595, 220, 20, 340, 820, rotate90=True, page_w=595)
crop_pdf("fix-2-1.png", "u-2-tax.png", 595, 300, 300, 400, 820, rotate90=True, page_w=595)
crop_pdf("fix-2-1.png", "u-2-cargo.png", 595, 360, 20, 430, 500, rotate90=True, page_w=595)
crop_pdf("fix-2-1.png", "u-2-bank.png", 595, 430, 20, 560, 400, rotate90=True, page_w=595)
crop_pdf("fix-2-1.png", "u-2-foot.png", 595, 560, 20, 595, 820, rotate90=True, page_w=595)

# Format 3
crop_pdf("fix-3-1.png", "u-3-parties.png", 842, 10, 620, 585, 730)
crop_pdf("fix-3-1.png", "u-3-meta.png", 842, 10, 540, 585, 640)
crop_pdf("fix-3-1.png", "u-3-charge.png", 842, 10, 430, 585, 540)
crop_pdf("fix-3-1.png", "u-3-cargo.png", 842, 10, 350, 585, 430)
crop_pdf("fix-3-1.png", "u-3-bank.png", 842, 10, 140, 585, 320)
crop_pdf("fix-3-1.png", "u-3-foot.png", 842, 10, 0, 585, 80)

# Format 4
crop_pdf("fix-4-1.png", "u-4-parties.png", 842, 10, 620, 585, 740)
crop_pdf("fix-4-1.png", "u-4-charge.png", 842, 10, 500, 590, 580)
crop_pdf("fix-4-1.png", "u-4-tax.png", 842, 280, 400, 590, 500)
crop_pdf("fix-4-1.png", "u-4-bank.png", 842, 10, 250, 585, 400)
crop_pdf("fix-4-1.png", "u-4-foot.png", 842, 10, 0, 585, 70)

# Format 5
crop_pdf("fix-5-1.png", "u-5-parties.png", 842, 10, 660, 585, 770)
crop_pdf("fix-5-1.png", "u-5-meta.png", 842, 10, 530, 585, 620)
crop_pdf("fix-5-1.png", "u-5-charge.png", 842, 10, 470, 590, 540)
crop_pdf("fix-5-1.png", "u-5-tax.png", 842, 300, 330, 590, 430)
crop_pdf("fix-5-1.png", "u-5-cargo.png", 842, 10, 280, 590, 340)
crop_pdf("fix-5-1.png", "u-5-bank.png", 842, 10, 80, 400, 230)
crop_pdf("fix-5-1.png", "u-5-foot.png", 842, 10, 0, 585, 70)

# Format 7
crop_pdf("fix-7-1.png", "u-7-parties.png", 842, 10, 640, 585, 730)
crop_pdf("fix-7-1.png", "u-7-charge.png", 842, 10, 500, 590, 580)
crop_pdf("fix-7-1.png", "u-7-tax.png", 842, 250, 380, 590, 500)
crop_pdf("fix-7-1.png", "u-7-bank.png", 842, 10, 180, 585, 360)
crop_pdf("fix-7-1.png", "u-7-foot.png", 842, 10, 0, 585, 80)

# Format 8
crop_pdf("fix-8-1.png", "u-8-parties.png", 842, 10, 620, 590, 740)
crop_pdf("fix-8-1.png", "u-8-meta.png", 842, 10, 480, 590, 630)
crop_pdf("fix-8-1.png", "u-8-charge.png", 842, 10, 390, 590, 480)
crop_pdf("fix-8-1.png", "u-8-cargo.png", 842, 10, 270, 590, 350)
crop_pdf("fix-8-1.png", "u-8-bank.png", 842, 10, 140, 590, 270)
crop_pdf("fix-8-1.png", "u-8-foot.png", 842, 10, 0, 590, 70)
