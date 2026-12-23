import fitz
doc = fitz.open('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/UNBOUND-TAX-351.pdf')
page = doc[0]
pix = page.get_pixmap(dpi=110, alpha=False)
pix.save('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/png/UNBOUND-TAX-351.png')
print('pages', doc.page_count, 'text has Bill To', 'Bill To' in page.get_text('text'), 'Bill T' in page.get_text('text'))
h = page.rect.height
for b in page.get_text('dict')['blocks']:
    if b.get('type')!=0: continue
    for l in b['lines']:
        for s in l['spans']:
            t=s['text'].strip()
            if t in ('Bill To','Charges','Container No.') or t.startswith('REIMBURSEMENT'):
                print(round(h-s['origin'][1],1), t)
