import json
from pathlib import Path
faces = json.loads(Path('src/features/reports/templates/official/measuredFaces.generated.ts').read_text(encoding='utf-8').split('= ',1)[1].strip().rstrip(';'))
for code in ['TAX_INVOICE_INDIA_RPM_REF_351','SUMMARY_INVOICE_RPM_REF_202','SIMPLE_INVOICE_RPM_REF_325']:
    face = next(f for f in faces if f['code']==code)
    print('==', code)
    for t in face['pages'][0]['texts']:
        if 'Only' in t[0] or t[0].startswith('Container') or t[0]=='Charges':
            print(t)
