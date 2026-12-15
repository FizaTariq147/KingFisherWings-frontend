import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  FG_DELIVERY_ORDER_ABU_DHABI_CODE,
  FG_DELIVERY_ORDER_ABUDHABI_RPM_REF_808_CODE,
  generateFgDeliveryOrderAbuDhabiPdf,
  isFgDeliveryOrderAbuDhabiCode,
} from './generateFgDeliveryOrderAbuDhabiPdf';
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

describe('generateFgDeliveryOrderAbuDhabiPdf', () => {
  it('recognises Abu Dhabi codes and rpm_ref_808', () => {
    expect(isFgDeliveryOrderAbuDhabiCode(FG_DELIVERY_ORDER_ABU_DHABI_CODE)).toBe(true);
    expect(isFgDeliveryOrderAbuDhabiCode(FG_DELIVERY_ORDER_ABUDHABI_RPM_REF_808_CODE)).toBe(
      true,
    );
    expect(isFgDeliveryOrderAbuDhabiCode('DELIVERY_ORDER_REPORT_FORMAT_18')).toBe(false);
    expect(isFgDeliveryOrderAbuDhabiCode('FG_DELIVERY_ORDER_AIR_USA')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(FG_DELIVERY_ORDER_ABU_DHABI_CODE)).toBe(true);
  });

  it('generates Abu Dhabi DELIVERY ORDER UI with cargo wrap', async () => {
    const blob = await generateFgDeliveryOrderAbuDhabiPdf(FG_DELIVERY_ORDER_ABU_DHABI_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone',
      companyPhone: '+97155355286',
      companyEmail: 'ops@zoyan.example',
      consigneeLines: ['AL NASER TRADING COMPANY LLC'],
      hblNo: 'PLMAAJEA00081',
      mawbNo: 'MBLCOPY87667888',
      shipmentNumber: 'CEXP190150',
      vesselFlight: 'EVERGREEN MARINE / 9887',
      pol: 'CHENNAI (EX MADRAS), INDIA',
      pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
      placeOfDelivery: 'ABU DHABI, UAE',
      containerNo: 'ABCU9877666',
      containerType: "20' DC",
      pieces: '125 PACKAGES',
      sealNo: 'SL345566',
      marks: 'NIL MARKS',
      commodity:
        "STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(2000);

    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/DELIVERY ORDER/);
    expect(text).not.toMatch(/DELIVER\s+Y\s+ORDER|D\s+E\s+L\s+I\s+V\s+E\s+R/);
    expect(text).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(text).toMatch(/Consignee/);
    expect(text).toMatch(/D\/O No|Job No/);
    expect(text).toMatch(/AL NASER TRADING/);
    expect(text).toMatch(/HBL|MBL/);
    expect(text).toMatch(/Description of Goods|No of Pkgs/);
    expect(text).toMatch(/ABCU9877666/);
    expect(text).toMatch(/Seal No/);
    expect(text).toMatch(/VALVE MATERIALS/);
    expect(text).toMatch(/CONSIGNEE'?S\s+ACCOUNT/);
    expect(text).toMatch(/Marks & Numbers/);
    expect(text).toMatch(/Dear Sir/);
    expect(text).toMatch(/Terms and Conditions/);
    expect(text).toMatch(/Authorised Signatory/);
    expect(text).toMatch(/KingFisher Wings/);
    expect(text).not.toMatch(/Powered by Fresa|FRESA DEMO|shanmugam@fresa/i);
  }, 45_000);

  it('grows cells when entity-bound without demo leak', async () => {
    const blob = await generateFgDeliveryOrderAbuDhabiPdf(FG_DELIVERY_ORDER_ABU_DHABI_CODE, {
      entityBound: true,
      companyName: 'Northwind Logistics',
      consigneeLines: [
        'EXTENDED CONSIGNEE NAME THAT MUST WRAP WITHOUT CLIPPING',
      ],
      containerNo: 'MSCU1234567',
      commodity: 'LONG COMMODITY DESCRIPTION THAT MUST WRAP IN THE CARGO TABLE',
      pieces: '12 PACKAGES',
      sealNo: 'SEAL999',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/DELIVERY ORDER/);
    expect(text).toMatch(/NORTHWIND|Northwind/i);
    expect(text).toMatch(/EXTENDED CONSIGNEE/);
    expect(text).toMatch(/LONG COMMODITY DESCRIPTION/);
    expect(text).toMatch(/MSCU1234567/);
    expect(text).toMatch(/SEAL999/);
    expect(text).not.toMatch(/ABCU9877666|MBLCOPY87667888|PLMAAJEA00081|8,784/i);
  }, 45_000);
});
