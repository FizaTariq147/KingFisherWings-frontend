import re
t = open('src/features/reports/templates/official/measuredFaces.generated.ts', encoding='utf-8').read()
for code in [
    'SIMPLE_INVOICE_RPM_REF_325',
    'STANDARD_INVOICE_FCY_RPM_REF_486',
    'SUMMARY_INVOICE_RPM_REF_202',
    'WAREHOUSE_INVOICE_RPM_REF_201',
    'TAX_INVOICE_INDIA_RPM_REF_351',
    'SIMPLE_INVOICE_INDIA_RPM_REF_575',
    'STANDARD_INVOICELAND_RPM_REF_419',
    'WAREHOUSE_INVOICE_INDIA_FORMAT_RPM_REF_1109',
]:
    i = t.find('"code":"' + code + '"')
    fam = re.search(r'"family":"([^"]+)"', t[i:i+220]) if i >= 0 else None
    print(code, fam.group(1) if fam else 'missing')
