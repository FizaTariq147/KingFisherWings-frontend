import json
from pathlib import Path
faces = json.loads(Path('src/features/reports/templates/official/measuredFaces.generated.ts').read_text(encoding='utf-8').split('= ',1)[1].strip().rstrip(';'))
face = next(f for f in faces if f['code']=='TAX_INVOICE_INDIA_REIMBURSEMENT_BILL_RPM_REF_713')
print(face['referenceFile'])
print(face['pageCount'], face['widthPt'], face['heightPt'])
print('pages', len(face['pages']))
