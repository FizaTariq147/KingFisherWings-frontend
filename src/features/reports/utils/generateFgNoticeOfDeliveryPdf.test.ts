import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  FG_NOTICE_OF_DELIVERY_CODE,
  FG_NOTICE_OF_DELIVERY_RPM_REF_905_CODE,
  generateFgNoticeOfDeliveryPdf,
  isFgNoticeOfDeliveryCode,
} from './generateFgNoticeOfDeliveryPdf';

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

describe('generateFgNoticeOfDeliveryPdf', () => {
  it('matches FG Notice Of Delivery (+ hidden RPM 905)', () => {
    expect(isFgNoticeOfDeliveryCode(FG_NOTICE_OF_DELIVERY_CODE)).toBe(true);
    expect(isFgNoticeOfDeliveryCode(FG_NOTICE_OF_DELIVERY_RPM_REF_905_CODE)).toBe(true);
    expect(isFgNoticeOfDeliveryCode('FG_DELIVERY_NOTE')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(FG_NOTICE_OF_DELIVERY_CODE)).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(await generateFgNoticeOfDeliveryPdf('FG_DELIVERY_NOTE', {})).toBeNull();
  });

  it('prints Notice of Delivery with growing parties and full cargo description', async () => {
    const longDesc =
      'STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT';
    const blob = await generateFgNoticeOfDeliveryPdf(FG_NOTICE_OF_DELIVERY_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai Logistics Free Zone Building 7',
      companyPhone: '04-2339876',
      companyEmail: 'ops@zoyan.example',
      printedBy: 'ops@zoyan.example',
      shipperLines: [
        'VERY LONG SHIPPER TRADING AND LOGISTICS HOLDINGS PRIVATE LIMITED',
        '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD CHENNAI TAMILNADU INDIA',
      ],
      consigneeLines: [
        'AL NASER TRADING COMPANY LLC',
        'POST BOX 12356 30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE',
        'AL NABHA SHARJAH UAE',
      ],
      notifyLines: [
        'AL NASER TRADING COMPANY LLC',
        'POST BOX 12356 30 AL MAKTHOOM BUILDING SHARJAH UAE',
      ],
      hblNo: 'PLMAAJEA00081',
      placeOfReceipt: 'CHENNAI (EX MADRAS), INDIA',
      placeOfDelivery: 'JEBEL ALI, UNITED ARAB EMIRATES',
      marks: 'NIL MARKS',
      containerNo: 'ABCU9877666',
      sealNo: 'SL345566',
      pieces: '125',
      grossWeight: '18,000.000 KGS',
      measurement: '24.000 CBM',
      commodity: longDesc,
      freightPayableAt: 'CHENNAI',
      invoiceDate: '28-JAN-19',
      numberOfBls: '0 (ZERO)',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/Notice of Delivery/);
    expect(text).not.toMatch(/Notic\s+e of Delivery|Notice of Deliver\s+y/);
    expect(text).toMatch(/Shipper/);
    expect(text).toMatch(/Consignee/);
    expect(text).toMatch(/Notify Address/);
    expect(text).toMatch(/VERY LONG SHIPPER TRADING/);
    expect(text).toMatch(/AL NASER TRADING/);
    expect(text).toMatch(/Truck Consignment|BOOKING NO/);
    expect(text).toMatch(/PLMAAJEA00081/);
    expect(text).toMatch(/Place of Receipt/);
    expect(text).toMatch(/Place of Delivery/);
    expect(text).toMatch(/For Delivery of Goods Please Apply To/);
    for (const word of longDesc.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/DRAFT/);
    expect(text).toMatch(/PARTICULARS OF GOODS AS DECLARED BY SHIPPER/);
    expect(text).toMatch(/Authorise Signatory/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });
});
