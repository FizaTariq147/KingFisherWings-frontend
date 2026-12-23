from pathlib import Path
from PIL import Image

root = Path('reports/qa/fresa-multi-format/invoice-formats-1-8-audit')
ref = Path('reports/references/png')
out = root / 'crops-now'
out.mkdir(exist_ok=True)

jobs = [
    ('now-1-1.png', 'f1-top', (0, 0, 1000, 420)),
    ('now-1-1.png', 'f1-cargo', (0, 380, 1000, 520)),
    ('now-1-1.png', 'f1-charges', (0, 500, 1000, 720)),
    ('now-1-1.png', 'f1-foot', (0, 1180, 1000, 1400)),
    ('now-3-1.png', 'f3-bill', (0, 180, 1000, 420)),
    ('now-3-1.png', 'f3-cargo', (0, 620, 1000, 820)),
    ('now-5-1.png', 'f5-party', (0, 160, 1000, 420)),
    ('now-7-1.png', 'f7-totals', (0, 520, 1000, 780)),
    ('now-8-1.png', 'f8-customer', (0, 140, 1000, 360)),
    ('now-8-1.png', 'f8-charges', (0, 520, 1000, 760)),
    ('now-2-1.png', 'f2-charges', (0, 280, 1400, 620)),
]
for src, name, box in jobs:
    im = Image.open(root / src)
    w, h = im.size
    x0, y0, x1, y1 = box
    crop = im.crop((max(0, x0), max(0, y0), min(w, x1), min(h, y1)))
    crop.save(out / f'{name}.png')
    print(name, im.size)

refs = [
    ('invoice-report-format-1-tax-invoice-india-1.png', 'ref1-cargo', (0, 380, 1000, 560)),
    ('invoice-report-format-7-simple-invoice-1.png', 'ref7-top', (0, 0, 1000, 220)),
    ('invoice-report-format-8-standard-invoice-arabic-1.png', 'ref8-charges', (0, 520, 1000, 760)),
]
for src, name, box in refs:
    im = Image.open(ref / src)
    w, h = im.size
    x0, y0, x1, y1 = box
    # scale box if png is 150dpi vs our 120dpi
    crop = im.crop((0, int(h * 0.28), w, int(h * 0.42))) if 'cargo' in name or 'charges' in name else im.crop((0, 0, w, int(h * 0.18)))
    crop.save(out / f'{name}.png')
    print('ref', name, im.size)
