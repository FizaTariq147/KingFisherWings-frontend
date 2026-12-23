import fitz

doc = fitz.open('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/NOW-INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf')
page = doc[0]
print(page.rect)
for b in page.get_text('dict')['blocks']:
    if b.get('type') != 0:
        continue
    for l in b['lines']:
        text = ''.join(s['text'] for s in l['spans']).strip()
        y = l['bbox'][1]
        if 150 < y < 280 and text:
            print(f"y={y:.1f} x={l['bbox'][0]:.1f}-{l['bbox'][2]:.1f} {text}")
