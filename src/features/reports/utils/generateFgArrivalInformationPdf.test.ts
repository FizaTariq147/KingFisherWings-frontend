import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  FG_ARRIVAL_INFORMATION_CODE,
  FG_ARRIVAL_INFORMATION_RPM_REF_871_CODE,
  generateFgArrivalInformationPdf,
  isFgArrivalInformationCode,
} from './generateFgArrivalInformationPdf';

async function pdfTextAll(blob: Blob): Promise<{ text: string; pages: number }> {
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const text: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text.push(content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' '));
  }
  return { text: text.join(' '), pages: doc.numPages };
}

describe('generateFgArrivalInformationPdf', () => {
  it('recognises FG Arrival Information and RPM 871 alias only', () => {
    expect(isFgArrivalInformationCode(FG_ARRIVAL_INFORMATION_CODE)).toBe(true);
    expect(isFgArrivalInformationCode(FG_ARRIVAL_INFORMATION_RPM_REF_871_CODE)).toBe(true);
    expect(isFgArrivalInformationCode('fg_arrival_information')).toBe(true);
    expect(isFgArrivalInformationCode('ARRIVAL_INFORMATION')).toBe(false);
    expect(isFgArrivalInformationCode('FG_ARRIVAL_NOTICE')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(FG_ARRIVAL_INFORMATION_CODE)).toBe(true);
  });

  it('returns null for another code', async () => {
    expect(await generateFgArrivalInformationPdf('ARRIVAL_INFORMATION', {})).toBeNull();
  });

  it('prints intact ARRIVAL INFORMATION title, parties and cargo without shredding', async () => {
    const blob = await generateFgArrivalInformationPdf(FG_ARRIVAL_INFORMATION_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai Logistics Free Zone Building 7',
      printedBy: 'ops@zoyan.example',
      jobNumber: 'CEXP190150',
      bookingNo: 'B/EXP/19/0254',
      hblNo: 'PLMAAJEA00081',
      mawbNo: 'MBLCOPY87667888',
      pol: 'CHENNAI (EX MADRAS), INDIA',
      pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
      placeOfDelivery: 'JEBEL ALI, UNITED ARAB EMIRATES',
      etd: '29-JAN-19',
      eta: '07-FEB-19',
      vesselFlight: 'EVERGREEN MARINE',
      voyageNo: '9887',
      loadType: 'FCL',
      freightTermsNote: 'PREPAID',
      shipperLines: [
        '4G LOGISTICS INDIA PVT LTD',
        '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD',
        'CHENNAI TAMILNADU 600084 INDIA',
      ],
      consigneeLines: [
        'AL NASER TRADING COMPANY LLC',
        '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE',
        'AL NABHA SHARJAH UAE',
      ],
      notifyLines: [
        'AL NASER TRADING COMPANY LLC',
        '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE',
        'AL NABHA SHARJAH UAE',
      ],
      containerNo: 'ABCU9877666',
      containerType: "20' DC",
      pieces: '125 PACKAGES',
      commodity: 'STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID',
      measurement: '24.000',
      netWeight: '17000 KGS',
      grossWeight: '18000 KGS',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);
    const { text } = await pdfTextAll(blob!);
    expect(text).toMatch(/ARRIVAL INFORMATION/);
    expect(text).not.toMatch(/ARRIVA\s+L\s+INFORMATION|ARRIVAL\s+INFORMA(?!TION)|INFORMA\s+TION/);
    expect(text).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Shipper\s*:/);
    expect(text).toMatch(/Consignee\s*:/);
    expect(text).toMatch(/Notify Party\s*:/);
    expect(text).toMatch(/Agent\s*:/);
    expect(text).toMatch(/4G LOGISTICS/);
    expect(text).toMatch(/AL NASER TRADING/);
    expect(text).toMatch(/Job No/);
    expect(text).toMatch(/Booking No/);
    expect(text).toMatch(/CEXP190150/);
    expect(text).toMatch(/Description of Goods|VALVE MATERIALS/);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });

  it('keeps every word of long party and cargo description (no truncation)', async () => {
    const longDesc =
      'STC VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT EXPRESS RELEASE';
    const blob = await generateFgArrivalInformationPdf(FG_ARRIVAL_INFORMATION_CODE, {
      companyName: 'Zoyan Logistics',
      shipperLines: [
        'VERY LONG SHIPPER TRADING AND LOGISTICS HOLDINGS PRIVATE LIMITED',
        'BLOCK A FLOOR 12 INDUSTRIAL PARK ROAD NEAR METRO STATION CHENNAI',
      ],
      consigneeLines: [
        'VERY LONG CONSIGNEE DISTRIBUTION COMPANY LLC INTERNATIONAL BRANCH',
        'BUILDING THIRTY AL MAKTHOOM ROUND ABOUT AL NABHA SHARJAH UAE',
      ],
      commodity: longDesc,
      pol: 'CHENNAI EX MADRAS INTERNATIONAL CONTAINER TERMINAL COMPLEX',
      pod: 'JEBEL ALI UNITED ARAB EMIRATES FREEZONE SOUTH GATE',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const { text } = await pdfTextAll(blob!);
    expect(text).toMatch(/ARRIVAL INFORMATION/);
    expect(text).toMatch(/VERY LONG SHIPPER TRADING/);
    expect(text).toMatch(/INDUSTRIAL PARK ROAD/);
    expect(text).toMatch(/VERY LONG CONSIGNEE DISTRIBUTION/);
    for (const word of longDesc.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/INTERNATIONAL\s+CONTAINER\s+TERMINAL/);
    expect(text).toMatch(/FREEZONE\s+SOUTH\s+GATE/);
  });
});
