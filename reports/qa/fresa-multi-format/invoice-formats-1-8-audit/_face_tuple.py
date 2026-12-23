import json
t = open('src/features/reports/templates/official/measuredFaces.generated.ts', encoding='utf-8').read()
start = t.find('= ') + 2
# file ends with ];
arr = t[start:].strip()
if arr.endswith(';'):
    arr = arr[:-1]
faces = json.loads(arr)
face = next(f for f in faces if f['code'] == 'TAX_INVOICE_INDIA_RPM_REF_351')
print('keys', face.keys())
print('page keys', face['pages'][0].keys())
print('text0', face['pages'][0]['texts'][0])
print('text sample', face['pages'][0]['texts'][8])
print('n texts', len(face['pages'][0]['texts']))
print('referenceFile', face.get('referenceFile'))
