import json, re
from pathlib import Path

faces = json.loads(
    Path('src/features/reports/templates/official/measuredFaces.generated.ts')
    .read_text(encoding='utf-8')
    .split('= ', 1)[1]
    .strip()
    .rstrip(';')
)
by = {f['code']: f for f in faces}
section = re.findall(
    r'"code": "([^"]+)"',
    Path('src/features/reports/constants/fresaInvoiceSection.ts').read_text(encoding='utf-8'),
)
alias_src = Path('src/features/reports/templates/official/invoiceFormatMeasuredAliases.ts').read_text(encoding='utf-8')
alias = dict(re.findall(r"([A-Z0-9_]+):\s*'([A-Z0-9_]+)'", alias_src))

def letter_singles(face):
    texts = [t[0].strip() for page in face['pages'] for t in page['texts']]
    letters = [t for t in texts if len(t) == 1 and t.isalpha()]
    broken = [t for t in texts if t in ('Bill T', 'INCO T', 'Shippe', 'Consigne') or t.endswith(' T') and len(t) < 12]
    return len(texts), len(letters), broken[:6], any('Bill To' in t for t in texts)

print('aliases', len(alias), 'section', len(section))
targets = []
missing = []
for code in section:
    target = alias.get(code, code)
    # follow one more hop
    target = alias.get(target, target)
    face = by.get(target)
    if not face:
        missing.append((code, target))
        continue
    targets.append((code, face))

print('missing', missing)
print('--- shredded targets (letter singles >= 8 or broken labels) ---')
seen = set()
for code, face in targets:
    n, letters, broken, bill = letter_singles(face)
    if letters >= 8 or broken or (not bill and letters >= 4):
        key = face['code']
        mark = '' if key not in seen else ' (dup)'
        seen.add(key)
        print(f'{code} -> {face["code"]} texts={n} letterSingles={letters} billTo={bill} broken={broken}{mark}')

print('unique shredded faces', len(seen))
