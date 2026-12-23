"""Repair shredded invoice measured-face text runs from the pinned PDFs."""
import json
import re
from pathlib import Path
from urllib.parse import unquote, urlparse

import fitz

FACE = Path('src/features/reports/templates/official/measuredFaces.generated.ts')
ROOTS = [
    Path('reports/references/files'),
    Path('src/features/reports/qa/fresa-references/pdfs'),
]

raw = FACE.read_text(encoding='utf-8')
prefix, rest = raw.split('= ', 1)
arr = rest.strip()
if arr.endswith(';'):
    arr = arr[:-1]
faces = json.loads(arr)

def norm(name: str) -> str:
    return re.sub(r'[^a-z0-9]+', '', name.lower())

index = {}
for root in ROOTS:
    if not root.exists():
        continue
    for path in root.glob('*.pdf'):
        index.setdefault(norm(path.stem), path)

def find_pdf(face):
    candidates = [face.get('referenceFile') or '']
    url = face.get('samplePdfUrl') or ''
    if url:
        candidates.append(unquote(Path(urlparse(url).path).name))
    for name in candidates:
        if not name:
            continue
        for root in ROOTS:
            direct = root / name
            if direct.exists():
                return direct
            lower = root / name.lower()
            if lower.exists():
                return lower
        hit = index.get(norm(Path(name).stem))
        if hit:
            return hit
    return None

def letter_singles(face) -> int:
    return sum(
        1
        for page in face['pages']
        for run in page['texts']
        if len(str(run[0]).strip()) == 1 and str(run[0]).strip().isalpha()
    )

def extract_texts(pdf: Path, page_index: int):
    doc = fitz.open(pdf)
    if page_index >= doc.page_count:
        return None
    page = doc[page_index]
    height = page.rect.height
    texts = []
    for block in page.get_text('dict')['blocks']:
        if block.get('type') != 0:
            continue
        for line in block['lines']:
            for span in line['spans']:
                text = ' '.join(str(span['text']).split())
                if not text or re.search(r'fresa', text, re.I):
                    continue
                origin = span.get('origin') or (span['bbox'][0], span['bbox'][3])
                size = round(float(span['size']), 1)
                bold = 1 if re.search(r'bold', str(span.get('font') or ''), re.I) or size >= 12 else 0
                texts.append([
                    text[:800],
                    round(float(origin[0]), 1),
                    round(height - float(origin[1]), 1),
                    size,
                    bold,
                ])
    return texts

repaired = []
skipped = []
for face in faces:
    if face.get('family') != 'invoice' and not re.search(
        r'INVOICE|PROFORMA|DEBIT_NOTE', face['code'], re.I
    ):
        continue
    if letter_singles(face) < 12:
        continue
    pdf = find_pdf(face)
    if not pdf:
        skipped.append(face['code'])
        continue
    ok = True
    for i, page in enumerate(face['pages']):
        texts = extract_texts(pdf, i)
        if not texts:
            ok = False
            break
        page['texts'] = texts
    if not ok:
        skipped.append(face['code'] + ':page')
        continue
    repaired.append((face['code'], letter_singles(face), pdf.name))

FACE.write_text(
    prefix + '= ' + json.dumps(faces, separators=(',', ':'), ensure_ascii=False) + ';\n',
    encoding='utf-8',
)
print('repaired', len(repaired))
for code, letters, pdf in repaired:
    print(f'  {code} wasLetters={letters} pdf={pdf}')
print('skipped', skipped)
