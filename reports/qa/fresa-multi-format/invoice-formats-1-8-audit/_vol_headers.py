import json
from pathlib import Path
faces = json.loads(Path('src/features/reports/templates/official/measuredFaces.generated.ts').read_text(encoding='utf-8').split('= ',1)[1].strip().rstrip(';'))
face = next(f for f in faces if f['code']=='SUMMARY_INVOICE_RPM_REF_202')
for t in face['pages'][0]['texts']:
    if t[2] > 400 and t[2] < 450:
        print(t)
print('--- due/inco samples')
for code in ['SIMPLE_INVOICE_RPM_REF_325','TAX_INVOICE_INDIA_RPM_REF_351']:
    face = next(f for f in faces if f['code']==code)
    print(code)
    for t in face['pages'][0]['texts']:
        if any(k in t[0] for k in ('Due', 'INCO', 'FOB', '24-MAY', 'Reference', '17-MAY')):
            print(' ', t)
