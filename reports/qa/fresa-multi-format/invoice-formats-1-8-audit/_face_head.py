t = open('src/features/reports/templates/official/measuredFaces.generated.ts', encoding='utf-8').read()
i = t.find('"code":"TAX_INVOICE_INDIA_RPM_REF_351"')
print(t[i:i+320])
print('rotate', 'rotateDeg' in t[i:i+500])
