import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  FG_E_DELIVERY_ORDER_CODE,
  FG_E_DELIVERY_ORDER_SEA_FORMAT_1_CODE,
  FG_EDELIVERY_ORDER_RPM_REF_837_CODE,
  FG_E_DELIVERY_ORDER_SEA_FORMAT1_RPM_REF_1147_CODE,
  FG_EXPORT_DELIVERY_ORDER_CODE,
  FG_EXPORT_DELIVERY_ORDER_RPM_REF_1209_CODE,
  generateFgEDeliveryOrderPdf,
  generateFgEDeliveryOrderSeaFormat1Pdf,
  generateFgExportDeliveryOrderPdf,
  isFgEDeliveryOrderCode,
  isFgEDeliveryOrderSeaFormat1Code,
  isFgExportDeliveryOrderCode,
} from './generateFgEDeliveryOrderFamilyPdf';
import {
  FG_DELIVERY_ORDER_SEA_FORMAT_1_CODE,
  FG_DELIVERY_ORDER_SEA_FORMAT_5_CODE,
  isFgDeliveryOrderSeaFormat1Code,
  isFgDeliveryOrderSeaFormat5Code,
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
  shipperLines: ['4G LOGISTICS INDIA PVT LTD'],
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
  bookingNo: 'B/EXP/19/0254',
  grossWeight: '18000',
  printedBy: 'ops@zoyan.example',
};

describe('generateFgEDeliveryOrderFamilyPdf', () => {
  it('isolates matchers from SEA Format-1/5 and each other', () => {
    expect(isFgEDeliveryOrderCode(FG_E_DELIVERY_ORDER_CODE)).toBe(true);
    expect(isFgEDeliveryOrderCode(FG_EDELIVERY_ORDER_RPM_REF_837_CODE)).toBe(true);
    expect(isFgEDeliveryOrderSeaFormat1Code(FG_E_DELIVERY_ORDER_SEA_FORMAT_1_CODE)).toBe(true);
    expect(isFgEDeliveryOrderSeaFormat1Code(FG_E_DELIVERY_ORDER_SEA_FORMAT1_RPM_REF_1147_CODE)).toBe(
      true,
    );
    expect(isFgExportDeliveryOrderCode(FG_EXPORT_DELIVERY_ORDER_CODE)).toBe(true);
    expect(isFgExportDeliveryOrderCode(FG_EXPORT_DELIVERY_ORDER_RPM_REF_1209_CODE)).toBe(true);

    expect(isFgEDeliveryOrderCode(FG_E_DELIVERY_ORDER_SEA_FORMAT_1_CODE)).toBe(false);
    expect(isFgEDeliveryOrderSeaFormat1Code(FG_E_DELIVERY_ORDER_CODE)).toBe(false);
    expect(isFgExportDeliveryOrderCode(FG_E_DELIVERY_ORDER_CODE)).toBe(false);
    expect(isFgDeliveryOrderSeaFormat1Code(FG_E_DELIVERY_ORDER_SEA_FORMAT_1_CODE)).toBe(false);
    expect(isFgDeliveryOrderSeaFormat5Code(FG_E_DELIVERY_ORDER_CODE)).toBe(false);
    expect(isFgDeliveryOrderSeaFormat1Code(FG_DELIVERY_ORDER_SEA_FORMAT_1_CODE)).toBe(true);
    expect(isFgDeliveryOrderSeaFormat5Code(FG_DELIVERY_ORDER_SEA_FORMAT_5_CODE)).toBe(true);

    expect(prefersDedicatedClientPdfOverPack(FG_E_DELIVERY_ORDER_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(FG_EXPORT_DELIVERY_ORDER_CODE)).toBe(true);
  });

  it('smoke-generates all three faces with key labels and no Fresa branding', async () => {
    const cases: Array<{
      gen: typeof generateFgEDeliveryOrderPdf;
      code: string;
      extra: RegExp[];
    }> = [
      {
        gen: generateFgEDeliveryOrderPdf,
        code: FG_E_DELIVERY_ORDER_CODE,
        extra: [/E - Delivery Order/, /THE MANAGER/, /As Agent/, /no Signature Required/i],
      },
      {
        gen: generateFgEDeliveryOrderSeaFormat1Pdf,
        code: FG_E_DELIVERY_ORDER_SEA_FORMAT_1_CODE,
        extra: [/ELECTRONIC DELIVERY ORDER/, /Arrival date/, /Tanks to be returned to/, /no signature is required/i],
      },
      {
        gen: generateFgExportDeliveryOrderPdf,
        code: FG_EXPORT_DELIVERY_ORDER_CODE,
        extra: [/EXPORT DELIVERY ORDER/, /Branch Office/, /Dear Sir/, /SOUND CONDITION CONTAINER/],
      },
    ];
    for (const { gen, code, extra } of cases) {
      const blob = await gen(code, sampleData);
      expect(blob).toBeTruthy();
      const text = await pdfTextAll(blob!);
      expect(text).toMatch(/ZOYAN|Zoyan/i);
      if (code !== FG_EXPORT_DELIVERY_ORDER_CODE) {
        expect(text).toMatch(/ABCU9877666/);
      } else {
        expect(text).toMatch(/4G LOGISTICS/);
      }
      expect(text).toMatch(/KingFisher Wings/);
      expect(text).not.toMatch(/Powered by Fresa|FRESA DEMO|shanmugam@fresa|fresatechnologies/i);
      for (const re of extra) {
        expect(text).toMatch(re);
      }
    }
  }, 60_000);

  it('entity-bound E-DO skips pin demo commodity and branch placeholders', async () => {
    const blob = await generateFgEDeliveryOrderPdf(FG_E_DELIVERY_ORDER_CODE, {
      companyName: 'Bound Co',
      entityBound: true,
      printedBy: 'user@bound.example',
    });
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/Bound Co|E - Delivery Order/i);
    expect(text).not.toMatch(/VALVE MATERIALS|ABCU9877666|AL NASER TRADING|FRESA/i);
  }, 30_000);
});