import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  FG_DELIVERY_NOTE_FORMAT1_RPM_REF_1337_CODE,
  FG_DELIVERY_NOTE_FORMAT_1_CODE,
  FG_DELIVERY_NOTE_FORMAT_UK_CODE,
  FG_DELIVERY_NOTE_FORMAT_UK_RPM_REF_1305_CODE,
  generateFgDeliveryNoteFormatFamilyPdf,
  isFgDeliveryNoteFormatFamilyCode,
  resolveFgDeliveryNoteFormatVariant,
} from './generateFgDeliveryNoteFormatFamilyPdf';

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

describe('generateFgDeliveryNoteFormatFamilyPdf', () => {
  it('matches Format-1 and Format UK (+ hidden RPM aliases)', () => {
    expect(resolveFgDeliveryNoteFormatVariant(FG_DELIVERY_NOTE_FORMAT_1_CODE)).toBe('format1');
    expect(resolveFgDeliveryNoteFormatVariant(FG_DELIVERY_NOTE_FORMAT1_RPM_REF_1337_CODE)).toBe(
      'format1',
    );
    expect(resolveFgDeliveryNoteFormatVariant(FG_DELIVERY_NOTE_FORMAT_UK_CODE)).toBe('uk');
    expect(resolveFgDeliveryNoteFormatVariant(FG_DELIVERY_NOTE_FORMAT_UK_RPM_REF_1305_CODE)).toBe(
      'uk',
    );
    expect(isFgDeliveryNoteFormatFamilyCode('FG_DELIVERY_NOTE')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(FG_DELIVERY_NOTE_FORMAT_1_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(FG_DELIVERY_NOTE_FORMAT_UK_CODE)).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(await generateFgDeliveryNoteFormatFamilyPdf('FG_DELIVERY_NOTE', {})).toBeNull();
  });

  it('Format-1: Delivery To/Shipper/Consignee/Notify and full cargo description', async () => {
    const longDesc =
      'STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT';
    const blob = await generateFgDeliveryNoteFormatFamilyPdf(FG_DELIVERY_NOTE_FORMAT_1_CODE, {
      companyName: 'Zoyan Logistics',
      printedBy: 'ops@zoyan.example',
      invoiceDate: '29-JAN-19',
      jobNumber: 'CEXP190150',
      shipperLines: [
        'VERY LONG SHIPPER TRADING AND LOGISTICS HOLDINGS PRIVATE LIMITED',
        '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD CHENNAI',
      ],
      consigneeLines: [
        'AL NASER TRADING COMPANY LLC',
        '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE',
        'AL NABHA SHARJAH UAE',
      ],
      notifyLines: ['AL NASER TRADING COMPANY LLC', 'POST BOX 12356 SHARJAH UAE'],
      vesselFlight: 'EVERGREEN MARINE/9887',
      eta: '07-FEB-19',
      mawbNo: 'MBLCOPY87667888',
      hblNo: 'PLMAAJEA00081',
      containerNo: 'ABCU9877666',
      pieces: '125',
      grossWeight: '18,000.000',
      measurement: '24.000',
      commodity: longDesc,
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/DELIVERY NOTE/);
    expect(text).not.toMatch(/DELIVER\s+Y\s+NOTE/);
    expect(text).toMatch(/Delivery To/);
    expect(text).toMatch(/Shipper/);
    expect(text).toMatch(/Consignee/);
    expect(text).toMatch(/Notify/);
    expect(text).toMatch(/VERY LONG SHIPPER TRADING/);
    expect(text).toMatch(/AL NASER TRADING/);
    expect(text).toMatch(/Vessel \/ Flight \/ Truck/);
    expect(text).toMatch(/Cargo Description/);
    for (const word of longDesc.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/confirm receipt of subject cargo/i);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });

  it('Format UK: Collection/Delivery Note with growing Goods column', async () => {
    const longGoods =
      'STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT EXPRESS RELEASE';
    const blob = await generateFgDeliveryNoteFormatFamilyPdf(FG_DELIVERY_NOTE_FORMAT_UK_CODE, {
      companyName: 'Zoyan Logistics',
      printedBy: 'ops@zoyan.example',
      shipmentNumber: 'B/EXP/19/0254',
      invoiceDate: '29-JAN-19',
      etd: '29-JAN-19',
      eta: '07-FEB-19',
      mawbNo: 'MBLCOPY87667888',
      hblNo: 'PLMAAJEA00081',
      billToName: '4G LOGISTICS INDIA PVT LTD',
      shipperLines: ['4G LOGISTICS INDIA PVT LTD', '10 DBS CENTRE CHENNAI'],
      consigneeLines: [
        'AL NASER TRADING COMPANY LLC INTERNATIONAL BRANCH',
        '30 AL MAKTHOOM BUILDING SHARJAH UAE',
      ],
      pieces: '125',
      grossWeight: '18,000.000',
      measurement: '24.000',
      commodity: longGoods,
      containerNo: 'ABCU9877666',
      containerType: "20' DC",
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/Collection\/Delivery Note/);
    expect(text).toMatch(/Our Ref/);
    expect(text).toMatch(/Master BoL No/);
    expect(text).toMatch(/House BoL No/);
    expect(text).toMatch(/Haulier/);
    expect(text).toMatch(/Collect From/);
    expect(text).toMatch(/Deliver/);
    expect(text).toMatch(/Marks & Nos|NIL MARKS/);
    expect(text).toMatch(/Goods/);
    for (const word of longGoods.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/RECEIVED IN GOOD ORDER/);
    expect(text).toMatch(/COLLECTED BY/);
    expect(text).toMatch(/computer generated document/i);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });
});
