from PIL import Image
import os

base = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit"
out = os.path.join(base, "crops-now")

def crop(src, name, box):
    im = Image.open(os.path.join(base, src))
    im.crop(box).save(os.path.join(out, name))
    print(name, im.size, box)

crop("fix-1-1.png", "v-1-cargo.png", (20, 540, 1220, 680))
crop("fix-1-1.png", "v-1-right.png", (600, 250, 1220, 520))
crop("fix-1-1.png", "v-1-border.png", (0, 0, 1238, 80))
crop("fix-1-1.png", "v-1-bill.png", (20, 180, 620, 360))

crop("fix-2-1.png", "v-2-po.png", (1100, 300, 1755, 460))
crop("fix-2-1.png", "v-2-chargehead.png", (0, 400, 1755, 500))
crop("fix-2-1.png", "v-2-amt.png", (200, 430, 700, 520))
crop("fix-2-1.png", "v-2-total.png", (1400, 430, 1755, 560))
crop("fix-2-1.png", "v-2-client.png", (0, 200, 620, 400))
crop("fix-2-1.png", "v-2-right.png", (1180, 200, 1755, 400))

crop("fix-3-1.png", "v-3-meta.png", (20, 430, 1220, 640))
crop("fix-3-1.png", "v-3-charge.png", (20, 680, 1220, 860))
crop("fix-4-1.png", "v-4-charge.png", (20, 560, 1230, 700))
crop("fix-4-1.png", "v-4-client.png", (20, 220, 700, 430))

crop("fix-5-1.png", "v-5-charge.png", (20, 620, 1230, 760))
crop("fix-5-1.png", "v-5-total.png", (980, 640, 1230, 740))
crop("fix-5-1.png", "v-5-bank.png", (20, 1280, 700, 1560))

crop("fix-7-1.png", "v-7-bank.png", (20, 980, 1220, 1400))
crop("fix-7-1.png", "v-7-bill.png", (20, 230, 700, 380))

crop("fix-8-1.png", "v-8-charge.png", (20, 860, 1230, 1000))
crop("fix-8-1.png", "v-8-custleft.png", (20, 230, 620, 430))
crop("fix-8-1.png", "v-8-meta.png", (20, 430, 1230, 760))

crop("fix-1-1.png", "v-1-fulltop.png", (0, 140, 1238, 280))
crop("fix-5-1.png", "v-5-border.png", (0, 1680, 1238, 1754))
crop("fix-2-1.png", "v-2-border.png", (0, 0, 1755, 40))
