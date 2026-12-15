import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  FG_DELIVERY_ORDER_SEA_FORMAT_1_CODE,
  FG_DELIVERY_ORDER_SEA_FORMAT_10_CODE,
  FG_DELIVERY_ORDER_SEA_FORMAT_3_CODE,
  FG_DELIVERY_ORDER_SEA_FORMAT_5_CODE,
  FG_DELIVERY_ORDER_SEA_FORMAT_6_CODE,
  FG_DELIVERY_ORDER_SEA_FORMAT_7_CODE,
  FG_DELIVERY_ORDER_SEA_FORMAT1_RPM_REF_538_CODE,
  generateFgDeliveryOrderSeaFormat1Pdf,
  generateFgDeliveryOrderSeaFormat10Pdf,
  generateFgDeliveryOrderSeaFormat3Pdf,
  generateFgDeliveryOrderSeaFormat5Pdf,
  generateFgDeliveryOrderSeaFormat6Pdf,
  generateFgDeliveryOrderSeaFormat7Pdf,
  isFgDeliveryOrderSeaFormat1Code,
  isFgDeliveryOrderSeaFormat10Code,
  isFgDeliveryOrderSeaFormat3Code,
  isFgDeliveryOrderSeaFormat5Code,
  isFgDeliveryOrderSeaFormat6Code,
  isFgDeliveryOrderSeaFormat7Code,
} from './generateFgDeliveryOrderSeaFamilyPdf';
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

const sampleData = {
  companyName: 'Zoyan Logistics',
  companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone',
  consigneeLines: ['AL NASER TRADING COMPANY LLC'],
  notifyLines: ['AL NASER TRADING COMPANY LLC'],
  hblNo: 'PLMAAJEA00081 / 28-JAN-19',
  mawbNo: 'MBLCOPY87667888 / 28-JAN-19',
  shipmentNumber: 'CEXP190150',
  vesselFlight: 'EVERGREEN MARINE / 9887',
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
  containerNo: 'ABCU9877666',
  containerType: "20' DC",
  pieces: '125 PACKAGES',
  sealNo: 'SL345566',
  marks: 'NIL MARKS',
  commodity:
    "STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  printedBy: 'ops@zoyan.example',
};

describe('generateFgDeliveryOrderSeaFamilyPdf', () => {
  it('isolates matchers from report, e-DO, and Format-10 vs Format-1', () => {
    expect(isFgDeliveryOrderSeaFormat1Code(FG_DELIVERY_ORDER_SEA_FORMAT_1_CODE)).toBe(true);
    expect(isFgDeliveryOrderSeaFormat1Code(FG_DELIVERY_ORDER_SEA_FORMAT1_RPM_REF_538_CODE)).toBe(
      true,
    );
    expect(isFgDeliveryOrderSeaFormat10Code(FG_DELIVERY_ORDER_SEA_FORMAT_10_CODE)).toBe(true);
    expect(isFgDeliveryOrderSeaFormat1Code(FG_DELIVERY_ORDER_SEA_FORMAT_10_CODE)).toBe(false);
    expect(isFgDeliveryOrderSeaFormat3Code(FG_DELIVERY_ORDER_SEA_FORMAT_10_CODE)).toBe(false);
    expect(isFgDeliveryOrderSeaFormat1Code('DELIVERY_ORDER_REPORT_FORMAT_1')).toBe(false);
    expect(isFgDeliveryOrderSeaFormat1Code('FG_E_DELIVERY_ORDER_SEA_FORMAT_1')).toBe(false);
    expect(isFgDeliveryOrderSeaFormat1Code('FG_DELIVERY_ORDER_SEA_FORMAT_8')).toBe(false);
    expect(isFgDeliveryOrderSeaFormat7Code(FG_DELIVERY_ORDER_SEA_FORMAT_7_CODE)).toBe(true);
    expect(isFgDeliveryOrderSeaFormat5Code(FG_DELIVERY_ORDER_SEA_FORMAT_5_CODE)).toBe(true);
    expect(isFgDeliveryOrderSeaFormat6Code(FG_DELIVERY_ORDER_SEA_FORMAT_6_CODE)).toBe(true);
    expect(isFgDeliveryOrderSeaFormat3Code(FG_DELIVERY_ORDER_SEA_FORMAT_3_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(FG_DELIVERY_ORDER_SEA_FORMAT_1_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(FG_DELIVERY_ORDER_SEA_FORMAT_7_CODE)).toBe(true);
  });

  it('smoke-generates SEA Format-1, 5, 7 with key labels and no Fresa branding', async () => {
    const cases: Array<{ gen: typeof generateFgDeliveryOrderSeaFormat1Pdf; code: string; extra: RegExp[] }> = [
      {
        gen: generateFgDeliveryOrderSeaFormat1Pdf,
        code: FG_DELIVERY_ORDER_SEA_FORMAT_1_CODE,
        extra: [/Deliver To/, /Terms and Conditions/, /Authorised Signatory/],
      },
      {
        gen: generateFgDeliveryOrderSeaFormat5Pdf,
        code: FG_DELIVERY_ORDER_SEA_FORMAT_5_CODE,
        extra: [/THE MANAGER/, /Seal/, /Thanking you/, /As Agent/],
      },
      {
        gen: generateFgDeliveryOrderSeaFormat7Pdf,
        code: FG_DELIVERY_ORDER_SEA_FORMAT_7_CODE,
        extra: [/Director of Customs/, /B\/L Number/, /Measurement/],
      },
    ];
    for (const { gen, code, extra } of cases) {
      const blob = await gen(code, sampleData);
      expect(blob).toBeTruthy();
      const text = await pdfTextAll(blob!);
      expect(text).toMatch(/DELIVERY ORDER/);
      expect(text).toMatch(/ZOYAN|Zoyan/i);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/VALVE MATERIALS/);
      expect(text).toMatch(/KingFisher Wings/);
      expect(text).not.toMatch(/Powered by Fresa|FRESA DEMO|shanmugam@fresa/i);
      for (const re of extra) {
        expect(text).toMatch(re);
      }
    }
  }, 60_000);

  it('Format-3/10 share BL Status layout; entity-bound Format-6 skips demo leak', async () => {
    const blob3 = await generateFgDeliveryOrderSeaFormat3Pdf(FG_DELIVERY_ORDER_SEA_FORMAT_3_CODE, {
      ...sampleData,
      remarks: 'Hold for inspection',
    });
    const blob10 = await generateFgDeliveryOrderSeaFormat10Pdf(
      FG_DELIVERY_ORDER_SEA_FORMAT_10_CODE,
      sampleData,
    );
    expect(blob3 && blob10).toBeTruthy();
    const text3 = await pdfTextAll(blob3!);
    const text10 = await pdfTextAll(blob10!);
    expect(text3).toMatch(/BL Status/);
    expect(text3).toMatch(/Manifest No/);
    expect(text3).toMatch(/Dear Sir/);
    expect(text3).toMatch(/Remarks/);
    expect(text10).toMatch(/BL Status/);
    expect(text10).not.toMatch(/Terms and Conditions\s+1\./);

    const blob6 = await generateFgDeliveryOrderSeaFormat6Pdf(FG_DELIVERY_ORDER_SEA_FORMAT_6_CODE, {
      entityBound: true,
      companyName: 'Northwind Logistics',
      consigneeLines: ['BOUND CONSIGNEE ONLY'],
      containerNo: 'MSCU9990000',
      commodity: 'WRAP COMMODITY IN CARGO TABLE FOR SEA FORMAT SIX',
      pieces: '8 PACKAGES',
    });
    expect(blob6).toBeTruthy();
    const text6 = await pdfTextAll(blob6!);
    expect(text6).toMatch(/THE MANAGER/);
    expect(text6).toMatch(/MSCU9990000/);
    expect(text6).toMatch(/WRAP COMMODITY/);
    expect(text6).toMatch(/FOR NORTHWIND|Northwind/i);
    expect(text6).not.toMatch(/ABCU9877666|PLMAAJEA00081|MBLCOPY87667888/i);
  }, 60_000);
});