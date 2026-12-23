import fitz
from pathlib import Path
out = Path('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now')
png = out / 'png'
png.mkdir(exist_ok=True)
for path in sorted(out.glob('FIX-*.pdf')):
    doc = fitz.open(path)
    page = doc[0]
    pix = page.get_pixmap(dpi=110, alpha=False)
    pix.save(png / (path.stem + '.png'))
    h = page.rect.height
    titles = []
    leftovers = []
    for b in page.get_text('dict')['blocks']:
        if b.get('type') != 0:
            continue
        for l in b['lines']:
            for s in l['spans']:
                t = s['text'].strip()
                y = round(h - s['origin'][1], 1)
                if t.startswith(('TAX INVOICE', 'REIMBURSEMENT', 'INVOICE -')):
                    titles.append((y, t[:48]))
                if any(k in t for k in ('CASH', 'MUMBAI', 'DEMO LOGISTICS', 'BOMINV', 'Ocean Freight', '12,000', 'Zoyan')):
                    leftovers.append((y, t[:48]))
    print(path.name, 'titles', titles)
    print('  hits', leftovers[:12])
