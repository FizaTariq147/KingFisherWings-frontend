import fitz
doc = fitz.open('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/098-LEFTOVER_TAX_INVOICE_INDIA.pdf')
page = doc[0]
h = page.rect.height
rows = []
for b in page.get_text('dict')['blocks']:
    if b.get('type')!=0: continue
    for l in b['lines']:
        for s in l['spans']:
            t = s['text'].strip()
            if not t: continue
            rows.append((round(h - s['origin'][1],1), round(s['origin'][0],1), t[:60]))
rows.sort(reverse=True)
print('count', len(rows))
for row in rows:
    if row[0] > 680 or 360 < row[0] < 400 or row[0] < 50:
        print(row)
print('--- drawings', len(page.get_drawings()))
# horizontal lines near title
for d in page.get_drawings():
    r = d.get('rect')
    if not r: continue
    y = h - r.y1
    if r.width > 400 and (abs(y-712)<8 or abs(y-352)<8 or abs(y-826)<8):
        print('line', round(r.x0,1), round(y,1), round(r.width,1), round(r.height,1))
