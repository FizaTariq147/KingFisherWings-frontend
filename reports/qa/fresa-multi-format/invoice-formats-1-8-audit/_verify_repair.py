import json
from pathlib import Path
faces = json.loads(Path('src/features/reports/templates/official/measuredFaces.generated.ts').read_text(encoding='utf-8').split('= ',1)[1].strip().rstrip(';'))
by = {f['code']: f for f in faces}
codes = [
    'TAX_INVOICE_INDIA_RPM_REF_351',
    'SUMMARY_INVOICE_RPM_REF_202',
    'STANDARD_INVOICELAND_RPM_REF_419',
    'PROFORMA_INVOICE_FORMAT_1_RPM_REF_815',
    'FG_INVOICE_FORMAT6_RPM_REF_691',
    'SIMPLE_INVOICE_RPM_REF_325',
    'WAREHOUSE_INVOICE_INDIA_FORMAT_RPM_REF_1109',
    'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
    'FG_SIMPLE_INVOICE_RPM_REF_861',
]
for code in codes:
    face = by[code]
    texts = [t[0] for p in face['pages'] for t in p['texts']]
    letters = sum(1 for t in texts if len(t.strip())==1 and t.strip().isalpha())
    print(code, 'pages', len(face['pages']), 'texts', len(texts), 'letters', letters)
    print('  Bill To', any(t.strip()=='Bill To' or t.strip().startswith('Bill To') for t in texts), 'Bill T', any(t.strip()=='Bill T' for t in texts))
    print('  sample', [t for t in texts if any(k in t for k in ('Bill', 'INCO', 'Invoice', 'Client', 'Job'))][:8])
print('faces', len(faces))
