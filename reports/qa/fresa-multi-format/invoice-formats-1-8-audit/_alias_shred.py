import json, re
from pathlib import Path
faces = json.loads(Path('src/features/reports/templates/official/measuredFaces.generated.ts').read_text(encoding='utf-8').split('= ',1)[1].strip().rstrip(';'))
by = {f['code']: f for f in faces}
section = re.findall(r'"code": "([^"]+)"', Path('src/features/reports/constants/fresaInvoiceSection.ts').read_text(encoding='utf-8'))
alias = dict(re.findall(r"([A-Z0-9_]+):\s*'([A-Z0-9_]+)'", Path('src/features/reports/templates/official/invoiceFormatMeasuredAliases.ts').read_text(encoding='utf-8')))
used = set()
for code in section:
    target = alias.get(code, code)
    target = alias.get(target, target)
    used.add(target)
print('used targets', len(used))
for code in sorted(used):
    face = by.get(code)
    if not face:
        print('missing face', code)
        continue
    texts = [t[0].strip() for p in face['pages'] for t in p['texts']]
    letters = sum(1 for t in texts if len(t)==1 and t.isalpha())
    broken = [t for t in texts if re.search(r'(Bill T|INCO T|Job T|Invoice T|Sub T|Credit T|Shippe$)', t)]
    if letters >= 12 or broken:
        print(f'{code} letters={letters} broken={broken[:5]}')
