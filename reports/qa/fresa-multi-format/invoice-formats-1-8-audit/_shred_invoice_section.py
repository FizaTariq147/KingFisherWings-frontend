import json
from pathlib import Path

text = Path('src/features/reports/templates/official/measuredFaces.generated.ts').read_text(encoding='utf-8')
faces = json.loads(text.split('= ', 1)[1].strip().rstrip(';'))
section_src = Path('src/features/reports/constants/fresaInvoiceSection.ts').read_text(encoding='utf-8')
codes = []
for line in section_src.splitlines():
    if '"code":' in line:
        codes.append(line.split('"')[3])

by = {f['code']: f for f in faces}
aliases_src = Path('src/features/reports/templates/official/invoiceFormatMeasuredAliases.ts').read_text(encoding='utf-8')
alias = {}
for line in aliases_src.splitlines():
    if ':' in line and "'" in line:
        parts = [p for p in line.replace(',', '').split("'") if p.strip() and p.strip() != ':']
        if len(parts) >= 2:
            alias[parts[0]] = parts[1]

def shred_score(face):
    texts = [t[0] for page in face['pages'] for t in page['texts']]
    singles = sum(1 for t in texts if len(t.strip()) == 1)
    bill_t = any(t.strip() in ('Bill T', 'INCO T', 'Bill To'.replace('o','')) or t.strip() == 'Bill T' for t in texts)
    bill_t = any('Bill T' == t.strip() or t.strip().startswith('Bill T') and 'Bill To' not in t for t in texts)
    return {
        'n': len(texts),
        'singles': singles,
        'bill_t': bill_t,
        'has_bill_to': any('Bill To' in t for t in texts),
        'sample': [t for t in texts if 'Bill' in t or t.strip() in ('T', 'o')][:8],
    }

print('section', len(codes))
print('measured faces', len(faces))
print('--- official invoice rows ---')
for code in codes:
    target = alias.get(code, code)
    face = by.get(target) or by.get(code)
    if not face:
        print(f'MISSING {code} -> {target}')
        continue
    s = shred_score(face)
    flag = ''
    if s['bill_t'] or s['singles'] > 20 or (not s['has_bill_to'] and s['singles'] > 8):
        flag = ' SHRED'
    if flag or s['bill_t']:
        print(f'{code} -> {face["code"]} n={s["n"]} singles={s["singles"]} bill_to={s["has_bill_to"]} billT={s["bill_t"]}{flag} sample={s["sample"]}')
