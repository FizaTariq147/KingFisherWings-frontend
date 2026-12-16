import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  HBL_DRAFT_FORMAT_151_CODE,
  HBL_DRAFT_FORMAT_171_CODE,
  HBL_DRAFT_FORMAT_172_CODE,
  generateHblDraftFormat151FamilyPdf,
  isHblDraft151FamilyCode,
  isHblDraftFormat151Code,
  isHblDraftFormat171Code,
  isHblDraftFormat172Code,
  resolveHblDraft151FamilyVariant,
} from './generateHblDraftFormat151FamilyPdf';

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
  '4G LOGISTICS INDIA PRIVATE LIMITED WITH VERY LONG SHIPPER NAME THAT MUST WRAP',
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
  numberOfBls: '0',
  referenceNo: 'BK-SAMPLE',
};

describe('HBL Draft Jasper 151/171/172 dedicated family', () => {
  it('matches codes and prefers dedicated client pdf', () => {
    expect(isHblDraftFormat151Code(HBL_DRAFT_FORMAT_151_CODE)).toBe(true);
    expect(isHblDraftFormat171Code(HBL_DRAFT_FORMAT_171_CODE)).toBe(true);
    expect(isHblDraftFormat172Code(HBL_DRAFT_FORMAT_172_CODE)).toBe(true);
    expect(isHblDraft151FamilyCode(HBL_DRAFT_FORMAT_151_CODE)).toBe(true);
    expect(isHblDraft151FamilyCode(HBL_DRAFT_FORMAT_171_CODE)).toBe(true);
    expect(isHblDraft151FamilyCode(HBL_DRAFT_FORMAT_172_CODE)).toBe(true);
    expect(resolveHblDraft151FamilyVariant(HBL_DRAFT_FORMAT_151_CODE)).toBe('151');
    expect(resolveHblDraft151FamilyVariant(HBL_DRAFT_FORMAT_171_CODE)).toBe('171');
    expect(resolveHblDraft151FamilyVariant(HBL_DRAFT_FORMAT_172_CODE)).toBe('172');
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_151_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_171_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_172_CODE)).toBe(true);
  });

  it('151 combined BL wraps long shipper/cargo and prints container annex', async () => {
    const blob = await generateHblDraftFormat151FamilyPdf(HBL_DRAFT_FORMAT_151_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F151-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/BILL OF LADING/);
    expect(text).toMatch(/COMBINED TRANSPORT/i);
    expect(text).toMatch(/Consignor \/ Shipper/);
    expect(text).toMatch(/VERY LONG SHIPPER NAME/);
    expect(text).toMatch(/WOODEN\s+CRATES/);
    expect(text).toMatch(/HBL-F151-TEST-001/);
    expect(text).toMatch(/CONTAINER/);
    expect(text).toMatch(/MSKU0000001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('171 multimodal BL prints MTD title and container info', async () => {
    const blob = await generateHblDraftFormat151FamilyPdf(HBL_DRAFT_FORMAT_171_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F171-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/MULTIMODAL TRANSPORT DOCUMENT/i);
    expect(text).toMatch(/Consignor/);
    expect(text).toMatch(/MTD NO/);
    expect(text).toMatch(/VERY LONG SHIPPER NAME/);
    expect(text).toMatch(/CONTAINER INFO/);
    expect(text).toMatch(/HBL-F171-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('172 combined transport BL prints shipper reference and jurisdiction', async () => {
    const blob = await generateHblDraftFormat151FamilyPdf(HBL_DRAFT_FORMAT_172_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F172-TEST-001',
      referenceNo: 'BK-F172-REF',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/COMBINED TRANSPORT BILL OF LADING/i);
    expect(text).toMatch(/Shipper/);
    expect(text).toMatch(/Shipper'?s Reference/);
    expect(text).toMatch(/BK-F172-REF/);
    expect(text).toMatch(/LAW AND JURISDICTION/i);
    expect(text).toMatch(/VERY LONG SHIPPER NAME/);
    expect(text).toMatch(/HBL-F172-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });
});
