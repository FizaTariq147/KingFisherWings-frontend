import fitz
from pathlib import Path

out = Path('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now')
png = out / 'png'
png.mkdir(exist_ok=True)
picks = [
    '001-INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf',
    '006-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA.pdf',
    '009-INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA.pdf',
    '018-INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE.pdf',
    '021-INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE.pdf',
    '024-OUTSTANDING_LETTER_REPORT_FORMAT_5_OUTSTANDING_LETTER_WITH_INVOICES.pdf',
    '040-LEFTOVER_INVOICE_FORMAT6.pdf',
    '048-SIMPLE_INVOICE_RPM_REF_325.pdf',
    '052-LEFTOVER_SIMPLE_INVOICE_JASPER.pdf',
    '076-LEFTOVER_STANDARD_INVOICE_LAND.pdf',
    '088-STANDARD_INVOICE_FCY_RPM_REF_486.pdf',
    '094-LEFTOVER_STANDARD_INVOICE_MALAYSIA.pdf',
    '097-SUMMARY_INVOICE_RPM_REF_202.pdf',
    '098-LEFTOVER_TAX_INVOICE_INDIA.pdf',
    '102-LEFTOVER_TAX_INVOICE_INDIA_FORMAT1.pdf',
    '114-WAREHOUSE_INVOICE_RPM_REF_201.pdf',
    '027-PROFORMA_INVOICE_REPORT_FORMAT_3.pdf',
]
# proforma 3 filename may differ
for path in sorted(out.glob('*.pdf')):
    if path.name.startswith('027-') or path.name in picks or path.name[:3] in {
        '001','002','003','004','005','007','008','010','011','012'
    }:
        doc = fitz.open(path)
        page = doc[0]
        pix = page.get_pixmap(dpi=110, alpha=False)
        dest = png / (path.stem + '.png')
        pix.save(dest)
        text = page.get_text('text')
        flags = []
        for needle in ['Zoyan', 'Hassan', 'Ocean Freight', '12,000', 'Bill T', 'INCO T', 'DEMO', 'CASH', 'BOMINV', '68768978898098', 'FRESA', 'MUMBAI', '4,200.00']:
            if needle.lower() in text.lower():
                flags.append(needle)
        print(path.name, 'pages', doc.page_count, 'flags', flags)
