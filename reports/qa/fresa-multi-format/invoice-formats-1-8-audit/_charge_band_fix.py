import fitz
for name in [
    'FIX-LEFTOVER_TAX_INVOICE_INDIA.pdf',
    'FIX-SIMPLE_INVOICE_RPM_REF_325.pdf',
    'FIX-SUMMARY_INVOICE_RPM_REF_202.pdf',
    'FIX-LEFTOVER_SIMPLE_INVOICE_JASPER.pdf',
]:
    doc = fitz.open('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/' + name)
    page = doc[0]
    h = page.rect.height
    print('==', name)
    rows = []
    for b in page.get_text('dict')['blocks']:
        if b.get('type')!=0: continue
        for l in b['lines']:
            for s in l['spans']:
                t=s['text'].strip()
                if not t: continue
                y=round(h-s['origin'][1],1)
                if 300 <= y <= 540:
                    rows.append((y, round(s['origin'][0],1), t[:50]))
    for row in sorted(rows, key=lambda r: (-r[0], r[1]))[:40]:
        print(row)
