import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  HBL_DRAFT_FORMAT_16_CODE,
  HBL_DRAFT_FORMAT_17_CODE,
  HBL_DRAFT_FORMAT_18_CODE,
  generateHblDraftFormat1618FamilyPdf,
  isHblDraft1618FamilyCode,
  isHblDraftFormat16Code,
  isHblDraftFormat17Code,
  isHblDraftFormat18Code,
  resolveHblDraft1618FamilyVariant,
} from './generateHblDraftFormat1618FamilyPdf';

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
  referenceNo: 'BK-1618-REF',
};

describe('HBL Draft Report Format 16/17/18 dedicated family', () => {
  it('matches codes and prefers dedicated client pdf', () => {
    expect(isHblDraftFormat16Code(HBL_DRAFT_FORMAT_16_CODE)).toBe(true);
    expect(isHblDraftFormat17Code(HBL_DRAFT_FORMAT_17_CODE)).toBe(true);
    expect(isHblDraftFormat18Code(HBL_DRAFT_FORMAT_18_CODE)).toBe(true);
    expect(isHblDraft1618FamilyCode(HBL_DRAFT_FORMAT_16_CODE)).toBe(true);
    expect(resolveHblDraft1618FamilyVariant(HBL_DRAFT_FORMAT_16_CODE)).toBe('16');
    expect(resolveHblDraft1618FamilyVariant(HBL_DRAFT_FORMAT_17_CODE)).toBe('17');
    expect(resolveHblDraft1618FamilyVariant(HBL_DRAFT_FORMAT_18_CODE)).toBe('18');
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_16_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_17_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_18_CODE)).toBe(true);
  });

  it('Format 16 MTD prints Place of Acceptance, seals, and Reg. No. letterhead', async () => {
    const blob = await generateHblDraftFormat1618FamilyPdf(HBL_DRAFT_FORMAT_16_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F16-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/MULTIMODAL TRANSPORT DOCUMENT/);
    expect(text).toMatch(/Consignee \(or Order\)/);
    expect(text).toMatch(/Notify Address/);
    expect(text).toMatch(/Place of Acceptance/);
    expect(text).toMatch(/Reg\. No/);
    expect(text).toMatch(/Actual Seal/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/WOODEN\s+CRATES/);
    expect(text).toMatch(/HBL-F16-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('Format 17 ocean BL prints RECEIVED, Delivery Agent, As Agents, TERMS reverse', async () => {
    const blob = await generateHblDraftFormat1618FamilyPdf(HBL_DRAFT_FORMAT_17_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F17-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/BILL OF LADING/);
    expect(text).toMatch(/RECEIVED in apparent/i);
    expect(text).toMatch(/Final Destination/);
    expect(text).toMatch(/Delivery Agent/);
    expect(text).toMatch(/As Agents/);
    expect(text).toMatch(/Conatiner Nos/);
    expect(text).toMatch(/TERMS AND CONDITIONS/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/HBL-F17-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('Format 18 CTBL prints BOOKING NO, Agent at Destination, Excess Value, UAE jurisdiction', async () => {
    const blob = await generateHblDraftFormat1618FamilyPdf(HBL_DRAFT_FORMAT_18_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F18-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/Combined Transport or Port to Port/);
    expect(text).toMatch(/BOOKING NO/);
    expect(text).toMatch(/Bill of Lading No/);
    expect(text).toMatch(/Agent at Destination/);
    expect(text).toMatch(/Excess Value Declaration/);
    expect(text).toMatch(/RECEIVED by the CARRIER/i);
    expect(text).toMatch(/JURISDICTION AND LAW/);
    expect(text).toMatch(/Authorise Signatory/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/WOODEN\s+CRATES/);
    expect(text).toMatch(/HBL-F18-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });
});
