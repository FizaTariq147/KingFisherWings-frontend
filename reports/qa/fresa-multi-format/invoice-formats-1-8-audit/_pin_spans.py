import fitz
doc = fitz.open('reports/references/files/tax_invoice_india_rpm_ref_351.pdf')
page = doc[0]
print('page', page.rect)
n = 0
for b in page.get_text('dict')['blocks']:
    if b.get('type') != 0:
        continue
    for l in b['lines']:
        for s in l['spans']:
            text = s['text'].strip()
            if not text:
                continue
            if n < 12 or 'Bill' in text or 'Shipper' in text:
                print(round(s['bbox'][0],1), round(s['bbox'][1],1), round(s['size'],1), s['font'], repr(text[:60]))
            n += 1
print('spans', n)
