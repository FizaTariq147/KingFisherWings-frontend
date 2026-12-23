import json
from pathlib import Path
import fitz

text = Path('src/features/reports/templates/official/measuredFaces.generated.ts').read_text(encoding='utf-8')
faces = json.loads(text.split('= ', 1)[1].strip().rstrip(';'))
face = next(f for f in faces if f['code'] == 'FG_SIMPLE_INVOICE_RPM_REF_861')
print('ref', face.get('referenceFile'), 'pages', face['pageCount'], 'h', face['heightPt'])
print('stored sample:')
for run in face['pages'][0]['texts'][:8]:
    print(run)

# find pin
name = face.get('referenceFile') or ''
candidates = [
    Path('reports/references/files') / name,
    Path('reports/references/files') / name.lower(),
    Path('src/features/reports/qa/fresa-references/pdfs') / name,
]
pdf = next((p for p in candidates if p.exists()), None)
if not pdf:
    hits = list(Path('reports/references/files').glob('*' + name.lower().replace('.pdf','') + '*'))
    print('missing', name, 'hits', hits[:5])
else:
    print('pdf', pdf)
    doc = fitz.open(pdf)
    page = doc[0]
    h = page.rect.height
    n = 0
    for block in page.get_text('dict')['blocks']:
        if block.get('type') != 0:
            continue
        for line in block['lines']:
            for span in line['spans']:
                t = ' '.join(span['text'].split())
                if not t:
                    continue
                origin = span['origin']
                print(round(origin[0],1), round(h-origin[1],1), round(span['size'],1), repr(t[:50]))
                n += 1
                if n >= 8:
                    raise SystemExit
