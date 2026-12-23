import fitz
for name, needles in [
    ('FIX-SIMPLE_INVOICE_RPM_REF_325.pdf', ('Due Date', 'FEC128932', 'Reference')),
    ('FIX-LEFTOVER_TAX_INVOICE_INDIA.pdf', ('INCO', 'FEC128932', 'Reference')),
    ('FIX-SUMMARY_INVOICE_RPM_REF_202.pdf', ('Volume', '0.660', 'MUMBAI', 'Collection')),
    ('FIX-LEFTOVER_STANDARD_INVOICE_LAND.pdf', ('GST18', 'MUMBAI', 'Office')),
    ('FIX-LEFTOVER_INVOICE_FORMAT6.pdf', ('Fax', '9879878', 'GENERAL')),
]:
    doc = fitz.open('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/' + name)
    page = doc[0]
    h = page.rect.height
    print('==', name)
    for b in page.get_text('dict')['blocks']:
        if b.get('type')!=0: continue
        for l in b['lines']:
            for s in l['spans']:
                t = s['text'].strip()
                if t and any(n.lower() in t.lower() for n in needles):
                    print(round(h-s['origin'][1],1), round(s['origin'][0],1), repr(t[:70]))
