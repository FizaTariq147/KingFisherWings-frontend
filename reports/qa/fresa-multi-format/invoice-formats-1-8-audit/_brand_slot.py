import json
from pathlib import Path
text = Path('src/features/reports/templates/official/brandingSlots.generated.ts').read_text(encoding='utf-8')
slots = json.loads(text.split('= ',1)[1].strip().rstrip(';'))
by = {s['code']: s for s in slots}
for code in ['TAX_INVOICE_INDIA_RPM_REF_351','SIMPLE_INVOICE_RPM_REF_325','SUMMARY_INVOICE_RPM_REF_202','FG_SIMPLE_INVOICE_RPM_REF_861','INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA']:
    s = by.get(code)
    if not s:
        print(code, 'NO SLOT')
        continue
    c = s.get('company') or {}
    print(code, 'company', c.get('x'), c.get('y'), c.get('width'), c.get('size'), 'addr', len(s.get('addressLines') or []), 'logo', bool(s.get('logo')))
