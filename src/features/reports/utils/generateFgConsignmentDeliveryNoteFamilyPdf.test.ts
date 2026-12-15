import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  FG_CONSIGNMENT_DELIVERY_NOTE_CODE,
  FG_CONSIGNMENT_DELIVERY_NOTE_FORMAT_1_CODE,
  FG_CONSIGNMENT_DELIVERY_NOTE_FORMAT1_RPM_REF_1445_CODE,
  FG_CONSIGNMENT_DELIVERY_NOTE_RPM_REF_1379_CODE,
  generateFgConsignmentDeliveryNoteFamilyPdf,
  isFgConsignmentDeliveryNoteFamilyCode,
  resolveFgConsignmentDeliveryNoteVariant,
} from './generateFgConsignmentDeliveryNoteFamilyPdf';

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

describe('generateFgConsignmentDeliveryNoteFamilyPdf', () => {
  it('matches base and Format-1 codes (+ hidden RPM aliases)', () => {
    expect(resolveFgConsignmentDeliveryNoteVariant(FG_CONSIGNMENT_DELIVERY_NOTE_CODE)).toBe('base');
    expect(
      resolveFgConsignmentDeliveryNoteVariant(FG_CONSIGNMENT_DELIVERY_NOTE_RPM_REF_1379_CODE),
    ).toBe('base');
    expect(
      resolveFgConsignmentDeliveryNoteVariant(FG_CONSIGNMENT_DELIVERY_NOTE_FORMAT_1_CODE),
    ).toBe('format1');
    expect(
      resolveFgConsignmentDeliveryNoteVariant(FG_CONSIGNMENT_DELIVERY_NOTE_FORMAT1_RPM_REF_1445_CODE),
    ).toBe('format1');
    expect(isFgConsignmentDeliveryNoteFamilyCode('FG_DELIVERY_ORDER_FORMAT_16')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(FG_CONSIGNMENT_DELIVERY_NOTE_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(FG_CONSIGNMENT_DELIVERY_NOTE_FORMAT_1_CODE)).toBe(
      true,
    );
  });

  it('returns null for unrelated codes', async () => {
    expect(await generateFgConsignmentDeliveryNoteFamilyPdf('FG_DELIVERY_ORDER_FORMAT_16', {})).toBeNull();
  });

  it('base: intact CONSIGNMENT / DELIVERY NOTE title and growing parties/cargo', async () => {
    const blob = await generateFgConsignmentDeliveryNoteFamilyPdf(FG_CONSIGNMENT_DELIVERY_NOTE_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai Logistics Free Zone Building 7',
      printedBy: 'ops@zoyan.example',
      hblNo: 'PLMAAJEA00081',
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
      billToName: '4G LOGISTICS INDIA PVT LTD',
      pol: 'CHENNAI (EX MADRAS), INDIA',
      placeOfDelivery: 'JEBEL ALI, UNITED ARAB EMIRATES',
      containerNo: 'ABCU9877666',
      containerType: "20' DC",
      sealNo: 'SL345566',
      commodity: 'STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID',
      grossWeight: '18,000.000',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/CONSIGNMENT\s*\/\s*DELIVERY\s+NOTE/);
    expect(text).not.toMatch(/CONSIGNMEN\s+T|DELIVER\s+Y\s+NOTE/);
    expect(text).toMatch(/SHIPPER/);
    expect(text).toMatch(/CONSIGNEE/);
    expect(text).toMatch(/4G LOGISTICS/);
    expect(text).toMatch(/AL NASER TRADING/);
    expect(text).toMatch(/WAYBILL NUMBER|PLMAAJEA00081/);
    expect(text).toMatch(/VALVE MATERIALS/);
    expect(text).toMatch(/ADDITIONAL CLAUSES/);
    expect(text).toMatch(/ACKNOWLEDGEMENT OF GOODS RECEIVED/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });

  it('Format-1: Bill of Lading / Job File meta and long description wraps fully', async () => {
    const longDesc =
      'STC VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT EXPRESS RELEASE';
    const blob = await generateFgConsignmentDeliveryNoteFamilyPdf(
      FG_CONSIGNMENT_DELIVERY_NOTE_FORMAT_1_CODE,
      {
        companyName: 'Zoyan Logistics',
        hblNo: 'PLMAAJEA00081',
        shipmentNumber: 'B/EXP/19/0254',
        jobNumber: 'CEXP190150',
        shipperLines: [
          'VERY LONG SHIPPER TRADING AND LOGISTICS HOLDINGS PRIVATE LIMITED',
          'BLOCK A FLOOR 12 INDUSTRIAL PARK ROAD CHENNAI',
        ],
        consigneeLines: [
          'VERY LONG CONSIGNEE DISTRIBUTION COMPANY LLC INTERNATIONAL BRANCH',
          'BUILDING THIRTY AL MAKTHOOM ROUND ABOUT SHARJAH UAE',
        ],
        commodity: longDesc,
        placeOfDelivery: 'JEBEL ALI UNITED ARAB EMIRATES FREEZONE SOUTH GATE',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/CONSIGNMENT\s*\/\s*DELIVERY\s+NOTE/);
    expect(text).toMatch(/BILL OF LADING/);
    expect(text).toMatch(/JOB FILE NUMBER/);
    expect(text).toMatch(/CEXP190150/);
    expect(text).toMatch(/VERY LONG SHIPPER TRADING/);
    expect(text).toMatch(/VERY LONG CONSIGNEE DISTRIBUTION/);
    for (const word of longDesc.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/Take in charge by the Carrier|PLACE AND DATE OF ISSUE/);
  });
});
