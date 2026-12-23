"""Replace shredded measured-face text runs with PyMuPDF line spans."""
import json
from pathlib import Path
import fitz

ROOT = Path('.')
FACE = ROOT / 'src/features/reports/templates/official/measuredFaces.generated.ts'
FILES = ROOT / 'reports/references/files'
CODES = [
    'PROFORMA_INVOICE_FORMAT_1_RPM_REF_815',
    'STANDARD_INVOICELAND_RPM_REF_419',
    'STANDARD_INVOICEMALAYSIA_RPM_REF_611',
    'STANDARD_INVOICEUSA_FORMAT_2_RPM_REF_698',
    'SUMMARY_INVOICE_RPM_REF_202',
    'TAX_INVOICE_INDIA_FORMAT1_RPM_REF_458',
    'TAX_INVOICE_INDIA_FORMAT2_RPM_REF_449',
    'TAX_INVOICE_INDIA_REIMBURSEMENT_BILL_RPM_REF_713',
    'TAX_INVOICE_INDIA_RPM_REF_351',
]

raw = FACE.read_text(encoding='utf-8')
prefix, rest = raw.split('= ', 1)
arr = rest.strip()
if arr.endswith(';'):
    arr = arr[:-1]
faces = json.loads(arr)
by = {f['code']: f for f in faces}

def pin_path(face):
    name = face.get('referenceFile') or ''
    direct = FILES / name
    if direct.exists():
        return direct
    lower = FILES / name.lower()
    if lower.exists():
        return lower
    hits = list(FILES.glob(name)) + list(FILES.glob(name.lower()))
    return hits[0] if hits else None

for code in CODES:
    face = by.get(code)
    if not face:
        print('missing face', code)
        continue
    pdf = pin_path(face)
    if not pdf:
        print('missing pdf', code, face.get('referenceFile'))
        continue
    doc = fitz.open(pdf)
    page = doc[0]
    height = page.rect.height
    texts = []
    for block in page.get_text('dict')['blocks']:
        if block.get('type') != 0:
            continue
        for line in block['lines']:
            for span in line['spans']:
                text = ' '.join(span['text'].split())
                if not text:
                    continue
                origin = span.get('origin') or (span['bbox'][0], span['bbox'][3])
                bold = 1 if 'Bold' in str(span.get('font') or '') else 0
                texts.append([
                    text,
                    round(float(origin[0]), 1),
                    round(height - float(origin[1]), 1),
                    round(float(span['size']), 1),
                    bold,
                ])
    face['pages'][0]['texts'] = texts
    print(code, 'texts', len(texts), 'pdf', pdf.name)

FACE.write_text(prefix + '= ' + json.dumps(faces, separators=(',', ':'), ensure_ascii=False) + ';\n', encoding='utf-8')
print('wrote', FACE)
