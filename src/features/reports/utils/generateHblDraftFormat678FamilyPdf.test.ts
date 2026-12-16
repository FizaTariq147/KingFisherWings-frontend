import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  HBL_DRAFT_FORMAT_6_CODE,
  HBL_DRAFT_FORMAT_7_CODE,
  HBL_DRAFT_FORMAT_8_CODE,
  generateHblDraftFormat678FamilyPdf,
  isHblDraft678FamilyCode,
  isHblDraftFormat6Code,
  isHblDraftFormat7Code,
  isHblDraftFormat8Code,
  resolveHblDraft678FamilyVariant,
} from './generateHblDraftFormat678FamilyPdf';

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
  referenceNo: 'BK-678-REF',
  jobNumber: 'JOB-678-001',
};

describe('HBL Draft Report Format 6/7/8 dedicated family', () => {
  it('matches codes and prefers dedicated client pdf', () => {
    expect(isHblDraftFormat6Code(HBL_DRAFT_FORMAT_6_CODE)).toBe(true);
    expect(isHblDraftFormat7Code(HBL_DRAFT_FORMAT_7_CODE)).toBe(true);
    expect(isHblDraftFormat8Code(HBL_DRAFT_FORMAT_8_CODE)).toBe(true);
    expect(isHblDraft678FamilyCode(HBL_DRAFT_FORMAT_6_CODE)).toBe(true);
    expect(isHblDraft678FamilyCode(HBL_DRAFT_FORMAT_7_CODE)).toBe(true);
    expect(isHblDraft678FamilyCode(HBL_DRAFT_FORMAT_8_CODE)).toBe(true);
    expect(resolveHblDraft678FamilyVariant(HBL_DRAFT_FORMAT_6_CODE)).toBe('6');
    expect(resolveHblDraft678FamilyVariant(HBL_DRAFT_FORMAT_7_CODE)).toBe('7');
    expect(resolveHblDraft678FamilyVariant(HBL_DRAFT_FORMAT_8_CODE)).toBe('8');
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_6_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_7_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_8_CODE)).toBe(true);
  });

  it('Format 6 Jasper BL wraps parties/cargo and keeps agent labels', async () => {
    const blob = await generateHblDraftFormat678FamilyPdf(HBL_DRAFT_FORMAT_6_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F6-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/BILL OF LADING/);
    expect(text).toMatch(/NOT NEGOTIABLE UNLESS CONSIGNED/);
    expect(text).toMatch(/Shipper/);
    expect(text).toMatch(/Notify Party/);
    expect(text).toMatch(/F\/Agent Name/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/WOODEN\s+CRATES/);
    expect(text).toMatch(/AS AGENT FOR THE CARRIER/);
    expect(text).toMatch(/HBL-F6-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('Format 7 Ocean BL prints delivery apply-to and container details', async () => {
    const blob = await generateHblDraftFormat678FamilyPdf(HBL_DRAFT_FORMAT_7_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F7-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/OCEAN BILL OF LADING/);
    expect(text).toMatch(/FOR DELIVERY PLEASE APPLY TO/);
    expect(text).toMatch(/Notify Address/);
    expect(text).toMatch(/Container Details/);
    expect(text).toMatch(/Acutual Seal/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/HBL-F7-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('Format 8 MULTI-MODAL prints Consignor and original MTD(s)', async () => {
    const blob = await generateHblDraftFormat678FamilyPdf(HBL_DRAFT_FORMAT_8_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F8-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/MULTI-MODAL TRANSPORT DOCUMENT/);
    expect(text).toMatch(/Consignor/);
    expect(text).toMatch(/Consignee \(or order\)/);
    expect(text).toMatch(/Number of original MTD/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/HBL-F8-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });
});
