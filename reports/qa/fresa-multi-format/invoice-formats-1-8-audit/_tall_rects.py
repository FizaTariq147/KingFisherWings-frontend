import json
from pathlib import Path
faces = json.loads(Path('src/features/reports/templates/official/measuredFaces.generated.ts').read_text(encoding='utf-8').split('= ',1)[1].strip().rstrip(';'))
for code in ['TAX_INVOICE_INDIA_RPM_REF_351','STANDARD_INVOICELAND_RPM_REF_419','SIMPLE_INVOICE_RPM_REF_325','SUMMARY_INVOICE_RPM_REF_202','INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA']:
    face = next(f for f in faces if f['code']==code)
    print('==', code)
    for r in face['pages'][0]['rects']:
        h = r[3]
        if h > 40:
            print(' ', r)
