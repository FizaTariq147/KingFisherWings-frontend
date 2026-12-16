import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  HBL_DRAFT_FORMAT_13_CODE,
  HBL_DRAFT_FORMAT_14_CODE,
  HBL_DRAFT_FORMAT_15_CODE,
  generateHblDraftFormat1315FamilyPdf,
  isHblDraft1315FamilyCode,
  isHblDraftFormat13Code,
  isHblDraftFormat14Code,
  isHblDraftFormat15Code,
  resolveHblDraft1315FamilyVariant,
} from './generateHblDraftFormat1315FamilyPdf';

async function pdfTextAll(blob: Blob): Promise<string> {
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const text: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text.push(content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' '));
  }
  await doc.destroy();
  return text.join(' ');
}

const LONG_PARTY = [
  'SAMPLE SHIPPER PRIVATE LIMITED WITH VERY LONG NAME THAT MUST WRAP FULLY',
  '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD CHENNAI TAMIL NADU 600034 INDIA',
];

const LONG_COMMODITY =
  'STC: VALVE MATERIALS FOR MACHINERY PARTS INCLUDING SPARE COMPONENTS SEALED CARTONS AND WOODEN CRATES FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT';

const LIVE_BASE = {
  entityBound: true as const,
  companyName: 'Zoyan Logistics',
  companyAddress: 'Chennai Tamil Nadu',
  printedBy: 'ops@zoyan.example',
  shipperLines: LONG_PARTY,
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali Free Zone'],
  notifyLines: ['Live Notify LLC'],
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
  placeOfReceipt: 'CHENNAI (EX MADRAS), INDIA',
  placeOfDelivery: 'JEBEL ALI, UNITED ARAB EMIRATES',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  netWeight: '17000',
  measurement: '24',
  commodity: LONG_COMMODITY,
  marks: 'LOT MARKS',
  containerNo: 'MSKU0000001',
  containerType: "20' DC",
  sealNo: 'SL000001',
  freightTermsNote: 'PREPAID',
  loadType: 'FCL',
  shippedOnBoardDate: '16-JAN-26',
  executedAt: 'CHENNAI',
  executedOn: '28-JAN-26',
  numberOfBls: '1(ONE)',
  referenceNo: 'BK-1315-REF',
};

describe('HBL Draft Report Format 13/14/15 dedicated family', () => {
  it('matches codes and prefers dedicated client pdf', () => {
    expect(isHblDraftFormat13Code(HBL_DRAFT_FORMAT_13_CODE)).toBe(true);
    expect(isHblDraftFormat14Code(HBL_DRAFT_FORMAT_14_CODE)).toBe(true);
    expect(isHblDraftFormat15Code(HBL_DRAFT_FORMAT_15_CODE)).toBe(true);
    expect(isHblDraft1315FamilyCode(HBL_DRAFT_FORMAT_13_CODE)).toBe(true);
    expect(resolveHblDraft1315FamilyVariant(HBL_DRAFT_FORMAT_13_CODE)).toBe('13');
    expect(resolveHblDraft1315FamilyVariant(HBL_DRAFT_FORMAT_14_CODE)).toBe('14');
    expect(resolveHblDraft1315FamilyVariant(HBL_DRAFT_FORMAT_15_CODE)).toBe('15');
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_13_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_14_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_15_CODE)).toBe(true);
  });

  it('Format 13 MTD prints B/L No., acceptance routing, and wraps parties', async () => {
    const blob = await generateHblDraftFormat1315FamilyPdf(HBL_DRAFT_FORMAT_13_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F13-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/MULTIMODAL TRANSPORT DOCUMENT/);
    expect(text).toMatch(/B\/L No/);
    expect(text).toMatch(/Date & Place of acceptance/);
    expect(text).toMatch(/Delivery Agent/);
    expect(text).toMatch(/Authorised Signatory/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/WOODEN\s+CRATES/);
    expect(text).toMatch(/HBL-F13-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('Format 14 MTD prints MTD Number, letterhead Registration, seals — not Issuer', async () => {
    const blob = await generateHblDraftFormat1315FamilyPdf(HBL_DRAFT_FORMAT_14_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F14-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/MULTIMODAL TRANSPORT DOCUMENT/);
    expect(text).toMatch(/MTD Number/);
    expect(text).toMatch(/Shipment Reference No/);
    expect(text).toMatch(/Registration No/);
    expect(text).toMatch(/Zoyan Logistics/);
    expect(text).toMatch(/Taken in charge/i);
    expect(text).toMatch(/Actual Seal/);
    expect(text).toMatch(/Custom Seal/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/HBL-F14-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text).not.toMatch(/\bIssuer\b/);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('Format 15 MTD prints Place of Acceptance, 6-col cargo, and DEFINITIONS reverse', async () => {
    const blob = await generateHblDraftFormat1315FamilyPdf(HBL_DRAFT_FORMAT_15_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F15-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/MTD NO/);
    expect(text).toMatch(/Place of Acceptance/);
    expect(text).toMatch(/By accepting this Bill of lading/i);
    expect(text).toMatch(/Kind of Packages/);
    expect(text).toMatch(/DEFINITIONS/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/WOODEN\s+CRATES/);
    expect(text).toMatch(/HBL-F15-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });
});
