import fitz

def dump(path, label):
    doc = fitz.open(path)
    page = doc[0]
    print('===', label, page.rect)
    # vertical lines in customer band and charge header
    for d in page.get_drawings():
        for item in d['items']:
            if item[0] != 'l':
                continue
            p1, p2 = item[1], item[2]
            if abs(p1.x - p2.x) < 0.8:
                y0, y1 = sorted([p1.y, p2.y])
                if y0 < 220 and y1 > 140:
                    print(f'  V x={p1.x:.1f} y={y0:.1f}-{y1:.1f}')
            if abs(p1.y - p2.y) < 0.8:
                x0, x1 = sorted([p1.x, p2.x])
                if 380 < p1.y < 450 and x1 - x0 > 40:
                    print(f'  H y={p1.y:.1f} x={x0:.1f}-{x1:.1f}')
    print('TEXT header/customer')
    for b in page.get_text('dict')['blocks']:
        if b.get('type') != 0:
            continue
        for l in b['lines']:
            text = ''.join(s['text'] for s in l['spans']).strip()
            if not text:
                continue
            y = l['bbox'][1]
            if 140 < y < 230 or 390 < y < 450:
                print(f"  y={y:.1f} x={l['bbox'][0]:.1f} {text[:80]}")

dump('reports/references/files/invoice-report-format-8-standard-invoice-arabic.pdf', 'REF')
dump('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/NOW-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf', 'NOW')
