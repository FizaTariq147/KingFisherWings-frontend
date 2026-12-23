import fitz
for name in [
    '098-LEFTOVER_TAX_INVOICE_INDIA.pdf',
    '052-LEFTOVER_SIMPLE_INVOICE_JASPER.pdf',
    '048-SIMPLE_INVOICE_RPM_REF_325.pdf',
    '001-INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf',
    '076-LEFTOVER_STANDARD_INVOICE_LAND.pdf',
]:
    doc = fitz.open('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/' + name)
    page = doc[0]
    titles = []
    for b in page.get_text('dict')['blocks']:
        if b.get('type')!=0: continue
        for l in b['lines']:
            for s in l['spans']:
                t = s['text'].strip()
                if t.startswith('TAX INVOICE') or t.startswith('REIMBURSEMENT') or t.startswith('INVOICE -') or t == 'Bill To' or t.startswith('Bill To'):
                    titles.append((round(page.rect.height - s['origin'][1],1), t[:50]))
    print(name, 'pages', doc.page_count, titles[:12])
