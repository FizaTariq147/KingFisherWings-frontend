import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  FG_CARGO_ARRIVAL_NOTICE_FORMAT_1_CODE,
  FG_CARGO_ARRIVAL_NOTICE_FORMAT1_RPM_REF_553_CODE,
  generateExportContainerReleaseOrderFormat1Pdf,
  isExportContainerReleaseOrderFormat1Code,
} from './generateExportContainerReleaseOrderFormat1Pdf';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';

async function pdfTextAll(blob: Blob): Promise<string> {
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const text: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text.push(
      content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' '),
    );
  }
  return text.join(' ');
}

describe('generateExportContainerReleaseOrderFormat1Pdf', () => {
  it('recognises Format-1 and rpm_ref_553, not other Format-1 faces', () => {
    expect(isExportContainerReleaseOrderFormat1Code(FG_CARGO_ARRIVAL_NOTICE_FORMAT_1_CODE)).toBe(
      true,
    );
    expect(
      isExportContainerReleaseOrderFormat1Code(FG_CARGO_ARRIVAL_NOTICE_FORMAT1_RPM_REF_553_CODE),
    ).toBe(true);
    expect(isExportContainerReleaseOrderFormat1Code('CARGO_ARRIVAL_NOTICE_SEA_FORMAT_1')).toBe(
      false,
    );
    expect(isExportContainerReleaseOrderFormat1Code('CARGO_ARRIVAL_NOTICE_REPORT_FORMAT_1')).toBe(
      false,
    );
    expect(isExportContainerReleaseOrderFormat1Code('FG_CARGO_ARRIVAL_NOTICE')).toBe(false);
    expect(
      prefersDedicatedClientPdfOverPack(FG_CARGO_ARRIVAL_NOTICE_FORMAT1_RPM_REF_553_CODE),
    ).toBe(true);
  });

  it('renders org header, CRO body, and KingFisher footer dynamically', async () => {
    const blob = await generateExportContainerReleaseOrderFormat1Pdf(
      FG_CARGO_ARRIVAL_NOTICE_FORMAT1_RPM_REF_553_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone',
        companyPhone: '+97155355286',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        shipperLines: [
          '4G LOGISTICS INDIA PVT LTD',
          '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD',
        ],
        consigneeLines: ['AL NASER TRADING COMPANY LLC'],
        shipmentNumber: 'B/EXP/19/0254',
        invoiceDate: '23-JAN-19',
        commodity: 'STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID',
        grossWeight: '18000',
        pol: 'CHENNAI (EX MADRAS), INDIA',
        pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
        vesselFlight: 'EVERGREEN MARINE / 9887',
        eta: '07-FEB-19',
        etd: '29-JAN-19',
        containerNo: 'ABCU9877666',
        containerType: "20' DC",
        sealNo: 'SL345566',
        printedBy: 'ops@zoyan.example',
      },
    );
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(2000);

    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(text).toMatch(/EXPORT CONTAINER RELEASE ORDER/);
    expect(text).toMatch(/REF\s*\/\s*CRO NO/);
    expect(text).toMatch(/B\/EXP\/19\/0254/);
    expect(text).toMatch(/SHIPPER/);
    expect(text).toMatch(/4G LOGISTICS/);
    expect(text).toMatch(/BOOKING PARTY/);
    expect(text).toMatch(/AL NASER TRADING/);
    expect(text).toMatch(/CONTAINER NO/);
    expect(text).toMatch(/ABCU9877666/);
    expect(text).toMatch(/Printed By/);
    expect(text).toMatch(/Printed Date/);
    expect(text).toMatch(/KingFisher Wings/);
    expect(text).toMatch(/Page\s+1\s+of/);
    expect(text).not.toMatch(/Powered by Fresa|FRESA DEMO|POLESTAR/i);
  }, 45_000);

  it('grows party cells when entity-bound without demo leak', async () => {
    const blob = await generateExportContainerReleaseOrderFormat1Pdf(
      FG_CARGO_ARRIVAL_NOTICE_FORMAT_1_CODE,
      {
        entityBound: true,
        companyName: 'Northwind Logistics',
        shipperLines: [
          'EXTENDED SHIPPER NAME THAT MUST WRAP WITHOUT CLIPPING ON THE LEFT COLUMN',
        ],
        consigneeLines: ['EXTENDED BOOKING PARTY LONG NAME'],
        shipmentNumber: 'CRO-LONG-999',
        invoiceDate: '14-DEC-26',
        commodity: 'LONG COMMODITY DESCRIPTION THAT MUST WRAP IN THE CRO BODY',
        containerNo: 'MSCU1234567',
        sealNo: 'SEAL998877',
      },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/EXPORT CONTAINER RELEASE ORDER/);
    expect(text).toMatch(/NORTHWIND LOGISTICS|Northwind Logistics/i);
    expect(text).toMatch(/EXTENDED SHIPPER NAME/);
    expect(text).toMatch(/EXTENDED BOOKING PARTY/);
    expect(text).toMatch(/CRO-LONG-999/);
    expect(text).toMatch(/LONG COMMODITY DESCRIPTION/);
    expect(text).toMatch(/MSCU1234567/);
    expect(text).toMatch(/KingFisher Wings/);
    expect(text).not.toMatch(/ABCU9877666|B\/EXP\/19\/0254|PALLET REWORK|4G LOGISTICS/i);
  }, 45_000);
});
