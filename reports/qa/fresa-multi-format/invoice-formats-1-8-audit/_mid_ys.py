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
            if t:
                rows.append((round(h-s['origin'][1],1), round(s['origin'][0],1), t[:55]))
rows.sort(key=lambda r: (-r[0], r[1]))
for row in rows:
    if 80 <= row[0] <= 680:
        print(row)
