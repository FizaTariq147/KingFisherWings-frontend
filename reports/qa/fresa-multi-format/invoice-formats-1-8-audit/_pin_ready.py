import json, re
from pathlib import Path
import fitz

faces = json.loads(
    Path('src/features/reports/templates/official/measuredFaces.generated.ts')
    .read_text(encoding='utf-8').split('= ', 1)[1].strip().rstrip(';')
)
by = {f['code']: f for f in faces}
codes = [
    'FG_INVOICE_FORMAT6_RPM_REF_691',
    'LAND_FREIGHT_TRANSPORTATION_INVOICE_RPM_REF_525',
    'LAND_FREIGHT_TRANSPORTATION_INVOICEFORMAT1_RPM_REF_1485',
    'SIMPLE_INVOICE_RPM_REF_325',
    'SIMPLE_INVOICE_INDIA_RPM_REF_575',
    'SIMPLE_INVOICE_INDIA_WITH_OS_RPM_REF_767',
    'SIMPLE_INVOICE_WITH_OS_RPM_REF_76',
    'SIMPLE_INVOICEVAT_RPM_REF_673',
    'STANDARD_INVOICELAND_RPM_REF_419',
    'STANDARD_INVOICE_FCY_RPM_REF_486',
    'STANDARD_INVOICE_FCY_FORMAT2_RPM_REF_850',
    'STANDARD_INVOICE_KAMPALA_RPM_REF_879',
    'STANDARD_INVOICEUSA_RPM_REF_412',
    'STANDARD_INVOICEMALAYSIA_RPM_REF_611',
    'STANDARD_INVOICEUSA_FORMAT_2_RPM_REF_698',
    'SUMMARY_INVOICE_RPM_REF_202',
    'TAX_INVOICE_INDIA_RPM_REF_351',
    'TAX_INVOICE_INDIA_REIMBURSEMENT_BILL_RPM_REF_713',
    'TAX_INVOICE_INDIA_FORMAT1_RPM_REF_458',
    'TAX_INVOICE_INDIA_FORMAT2_RPM_REF_449',
    'WAREHOUSE_INVOICE_RPM_REF_201',
    'WAREHOUSE_INVOICE_INDIA_FORMAT_RPM_REF_1109',
    'PROFORMA_INVOICE_FORMAT_1_RPM_REF_815',
    'PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES',
    'FG_SIMPLE_INVOICE_RPM_REF_861',
]
roots = [
    Path('reports/references/files'),
    Path('src/features/reports/qa/fresa-references/pdfs'),
]
for code in codes:
    face = by.get(code)
    if not face:
        print('NOFACE', code)
        continue
    name = face.get('referenceFile') or ''
    pdf = None
    for root in roots:
        for cand in (root / name, root / name.lower()):
            if cand.exists():
                pdf = cand
                break
        if pdf:
            break
    texts = [t[0] for t in face['pages'][0]['texts']]
    letters = sum(1 for t in texts if len(t.strip()) == 1 and t.strip().isalpha())
    bill = any(t.strip() == 'Bill T' or t.strip() == 'Bill To' for t in texts)
    print(code, 'pages', face['pageCount'], 'rot', face.get('rotateDeg'), 'ref', name, 'pdf', bool(pdf), 'letters', letters, 'billHit', bill)
    if pdf:
        doc = fitz.open(pdf)
        page = doc[0]
        blob = page.get_text('text')
        print('  pin Bill To', 'Bill To' in blob, 'size', tuple(round(v,1) for v in page.rect), 'rot', page.rotation)
