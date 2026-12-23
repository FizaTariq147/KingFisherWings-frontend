import fitz, json
from pathlib import Path
faces = json.loads(Path('src/features/reports/templates/official/measuredFaces.generated.ts').read_text(encoding='utf-8').split('= ',1)[1].strip().rstrip(';'))
for code in ['SIMPLE_INVOICE_RPM_REF_325','SUMMARY_INVOICE_RPM_REF_202','TAX_INVOICE_INDIA_RPM_REF_351']:
    face = next(f for f in faces if f['code']==code)
    print('==', code)
    for t in face['pages'][0]['texts']:
        if any(k in t[0] for k in ('Charges','FREIGHT','Ocean','Due','INCO','Reference')):
            print(t)
doc = fitz.open('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-SIMPLE_INVOICE_RPM_REF_325.pdf')
page = doc[0]
h = page.rect.height
print('== generated simple charges')
for b in page.get_text('dict')['blocks']:
    if b.get('type')!=0: continue
    for l in b['lines']:
        for s in l['spans']:
            t=s['text'].strip()
            y=round(h-s['origin'][1],1)
            if 430 <= y <= 620 and t:
                print(y, round(s['origin'][0],1), t[:60])
