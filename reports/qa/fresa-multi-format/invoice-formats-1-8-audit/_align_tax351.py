import json, subprocess
from pathlib import Path
import fitz

old_raw = subprocess.check_output(
    ['git', 'show', 'HEAD:src/features/reports/templates/official/measuredFaces.generated.ts'],
    text=True,
    encoding='utf-8',
)
old = json.loads(old_raw.split('= ', 1)[1].strip().rstrip(';'))
new = json.loads(Path('src/features/reports/templates/official/measuredFaces.generated.ts').read_text(encoding='utf-8').split('= ', 1)[1].strip().rstrip(';'))
code = 'TAX_INVOICE_INDIA_RPM_REF_351'
of = next(f for f in old if f['code']==code)
nf = next(f for f in new if f['code']==code)
print('height', nf['heightPt'], 'rects', len(nf['pages'][0]['rects']), 'lines', len(nf['pages'][0]['lines']))
print('OLD texts with Bill/REIMB/Container')
for t in of['pages'][0]['texts']:
    if any(k in t[0] for k in ('Bill', 'REIMB', 'Container', 'Shipper', 'MUMBAI', 'Tax')):
        print(' ', t)
print('NEW matching')
for t in nf['pages'][0]['texts']:
    if any(k in t[0] for k in ('Bill', 'REIMB', 'Container', 'Shipper', 'MUMBAI', 'Tax')):
        print(' ', t)
print('top rects')
for r in sorted(nf['pages'][0]['rects'], key=lambda r: -r[1])[:8]:
    print(' ', r[:4])
print('generated spans')
doc = fitz.open('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/098-LEFTOVER_TAX_INVOICE_INDIA.pdf')
page = doc[0]
print('gen page', page.rect)
for b in page.get_text('dict')['blocks']:
    if b.get('type')!=0: continue
    for l in b['lines']:
        for s in l['spans']:
            t=s['text'].strip()
            if t and any(k in t for k in ('Bill', 'REIMB', 'Container', 'Zoyan', 'Hassan', 'MUMBAI', 'Remarks')):
                print(round(s['origin'][0],1), round(page.rect.height-s['origin'][1],1), repr(t[:70]))
