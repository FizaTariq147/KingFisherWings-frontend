import json
from pathlib import Path
raw = Path('src/features/reports/templates/official/measuredFaces.generated.ts').read_text(encoding='utf-8')
prefix, rest = raw.split('= ', 1)
arr = rest.strip()
if arr.endswith(';'):
    arr = arr[:-1]
faces = json.loads(arr)
dumped = json.dumps(faces, separators=(',', ':'), ensure_ascii=False)
print('equal', dumped == arr)
print('orig', len(arr), 'dump', len(dumped))
if dumped != arr:
    for i, (a, b) in enumerate(zip(arr, dumped)):
        if a != b:
            print('first diff at', i)
            print('orig', arr[max(0,i-40):i+40])
            print('dump', dumped[max(0,i-40):i+40])
            break
    else:
        print('prefix equal, length differs')
