import fitz
doc = fitz.open('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/NOW-TAX-UNBOUND.pdf')
page = doc[0]
print('UNBOUND spans y 140-280')
for b in page.get_text('dict')['blocks']:
    if b.get('type') != 0:
        continue
    for l in b['lines']:
        text = ''.join(s['text'] for s in l['spans'])
        y = l['bbox'][1]
        if 140 < y < 290:
            print(f"y={y:.1f} x={l['bbox'][0]:.1f} {text!r}")

# face texts
t = open('src/features/reports/templates/official/measuredFaces.generated.ts', encoding='utf-8').read()
i = t.find('"code":"TAX_INVOICE_INDIA_RPM_REF_351"')
j = t.find('"code":"', i + 10)
chunk = t[i:j]
# print text runs containing Bill or Shipper or MBL
import re
runs = re.findall(r'\["([^"]{1,40})",([0-9.]+),([0-9.]+)', chunk)
print('FACE runs', len(runs))
for text, x, y in runs:
    if any(k in text for k in ('Bill', 'Shipper', 'MBL', 'Vessel', 'Place', 'Consignee', 'INCO')):
        print(x, y, text)
