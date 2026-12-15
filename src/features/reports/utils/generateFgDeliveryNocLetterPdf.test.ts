import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  FG_DELIVERY_NOC_LETTER_CODE,
  FG_DELIVERY_NOC_LETTER_RPM_REF_1320_CODE,
  generateFgDeliveryNocLetterPdf,
  isFgDeliveryNocLetterCode,
} from './generateFgDeliveryNocLetterPdf';

async function pdfTextAll(blob: Blob): Promise<string> {
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const text: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text.push(content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' '));
  }
  return text.join(' ');
}

describe('generateFgDeliveryNocLetterPdf', () => {
  it('matches FG Delivery NOC Letter (+ hidden RPM 1320)', () => {
    expect(isFgDeliveryNocLetterCode(FG_DELIVERY_NOC_LETTER_CODE)).toBe(true);
    expect(isFgDeliveryNocLetterCode(FG_DELIVERY_NOC_LETTER_RPM_REF_1320_CODE)).toBe(true);
    expect(isFgDeliveryNocLetterCode('FG_DELIVERY_NOTE')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(FG_DELIVERY_NOC_LETTER_CODE)).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(await generateFgDeliveryNocLetterPdf('FG_DELIVERY_NOTE', {})).toBeNull();
  });

  it('prints confirmation band, parties and full meta with growing addresses', async () => {
    const blob = await generateFgDeliveryNocLetterPdf(FG_DELIVERY_NOC_LETTER_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai Logistics Free Zone Building 7',
      printedBy: 'ops@zoyan.example',
      hblNo: 'PLMAAJEA00081',
      mawbNo: 'MBLCOPY87667888',
      eta: '07-FEB-19',
      etd: '29-JAN-19',
      containerNo: 'ABCU9877666',
      containerType: "20' DC",
      vesselFlight: 'CMA CGM',
      voyageNo: '9887',
      shipmentNumber: 'B/EXP/19/0254',
      jobNumber: 'CEXP190150',
      pol: 'CHENNAI (EX MADRAS), INDIA',
      pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
      placeOfDelivery: 'JEBEL ALI, UNITED ARAB EMIRATES',
      carrier: 'CMA CGM',
      loadType: 'FCL',
      freightTermsNote: 'PREPAID',
      incoterm: 'CFR',
      billToName: '4G LOGISTICS INDIA PVT LTD',
      billToAddress: '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM CHENNAI',
      consigneeLines: [
        'AL NASER TRADING COMPANY LLC',
        '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE ROUND ABOUT',
        'AL NABHA SHARJAH UAE',
      ],
      shipperLines: [
        'VERY LONG SHIPPER TRADING AND LOGISTICS HOLDINGS PRIVATE LIMITED',
        '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD',
      ],
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/DELIVERY CONFIRMATION \/ BL NO - PLMAAJEA00081/);
    expect(text).not.toMatch(/DELIVER\s+Y|CONFIRMA\s+TION/);
    expect(text).toMatch(/Origin Agent/);
    expect(text).toMatch(/Client/);
    expect(text).toMatch(/Consignee/);
    expect(text).toMatch(/Shipper/);
    expect(text).toMatch(/AL NASER TRADING/);
    expect(text).toMatch(/VERY LONG SHIPPER TRADING/);
    expect(text).toMatch(/MBL No/);
    expect(text).toMatch(/HBL No/);
    expect(text).toMatch(/No\.?\s*&?\s*Size of Containers|1 x 20/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });
});
