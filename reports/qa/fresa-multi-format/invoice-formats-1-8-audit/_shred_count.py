t = open('src/features/reports/templates/official/measuredFaces.generated.ts', encoding='utf-8').read()
print('Bill T', t.count('["Bill T"'))
print('Bill To', t.count('["Bill To"'))
print('INCO T', t.count('["INCO T"'))
print('INCO Terms', t.count('["INCO Terms"'))
# which faces contain Bill T
idx = 0
codes = []
while True:
    i = t.find('["Bill T"', idx)
    if i < 0:
        break
    c = t.rfind('"code":"', 0, i)
    codes.append(t[c+8:t.find('"', c+8)])
    idx = i + 8
print('faces with Bill T', len(codes))
print('\n'.join(codes[:40]))
