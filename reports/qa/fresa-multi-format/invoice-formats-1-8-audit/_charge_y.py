import json
from pathlib import Path
faces = json.loads(Path('src/features/reports/templates/official/measuredFaces.generated.ts').read_text(encoding='utf-8').split('= ',1)[1].strip().rstrip(';'))
face = next(f for f in faces if f['code']=='TAX_INVOICE_INDIA_RPM_REF_351')
for t in face['pages'][0]['texts']:
    raw = t[0]
    if any(k.lower() in raw.lower() for k in ('charge', 'container', 'amount', 'taxable', 'total', 'description', 'qty')):
        print(t)
print('--- rects filled near 450-520')
for r in face['pages'][0]['rects']:
    if 430 <= r[1] <= 530:
        print(r)
