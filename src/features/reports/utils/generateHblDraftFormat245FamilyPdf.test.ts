import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  HBL_DRAFT_FORMAT_2_CODE,
  HBL_DRAFT_FORMAT_4_CODE,
  HBL_DRAFT_FORMAT_5_CODE,
  generateHblDraftFormat245FamilyPdf,
  isHblDraft245FamilyCode,
  isHblDraftFormat2Code,
  isHblDraftFormat4Code,
  isHblDraftFormat5Code,
  resolveHblDraft245FamilyVariant,
} from './generateHblDraftFormat245FamilyPdf';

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
  'SAMPLE CONSIGNOR PRIVATE LIMITED WITH VERY LONG NAME THAT MUST WRAP FULLY',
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
  referenceNo: 'BK-MTD-REF',
};

describe('HBL Draft Report Format 2/4/5 dedicated family', () => {
  it('matches codes and prefers dedicated client pdf', () => {
    expect(isHblDraftFormat2Code(HBL_DRAFT_FORMAT_2_CODE)).toBe(true);
    expect(isHblDraftFormat4Code(HBL_DRAFT_FORMAT_4_CODE)).toBe(true);
    expect(isHblDraftFormat5Code(HBL_DRAFT_FORMAT_5_CODE)).toBe(true);
    expect(isHblDraft245FamilyCode(HBL_DRAFT_FORMAT_2_CODE)).toBe(true);
    expect(isHblDraft245FamilyCode(HBL_DRAFT_FORMAT_4_CODE)).toBe(true);
    expect(isHblDraft245FamilyCode(HBL_DRAFT_FORMAT_5_CODE)).toBe(true);
    expect(resolveHblDraft245FamilyVariant(HBL_DRAFT_FORMAT_2_CODE)).toBe('2');
    expect(resolveHblDraft245FamilyVariant(HBL_DRAFT_FORMAT_4_CODE)).toBe('4');
    expect(resolveHblDraft245FamilyVariant(HBL_DRAFT_FORMAT_5_CODE)).toBe('5');
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_2_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_4_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_5_CODE)).toBe(true);
  });

  it('Format 2 MTD wraps consignors/cargo and prints container subtable', async () => {
    const blob = await generateHblDraftFormat245FamilyPdf(HBL_DRAFT_FORMAT_2_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F2-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/MULTIMODAL TRANSPORT DOCUMENT/);
    expect(text).not.toMatch(/MULTI-MODAL TRANSPORT DOCUMENT/);
    expect(text).toMatch(/Consignor/);
    expect(text).toMatch(/Consignee \(or order\)/);
    expect(text).toMatch(/Notify Address/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/WOODEN\s+CRATES/);
    expect(text).toMatch(/NO\. OF PCS/);
    expect(text).toMatch(/AS AGENTS FOR THE CARRIER/);
    expect(text).toMatch(/HBL-F2-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('Format 4 MTD prints Registered No and SHIPPER LOAD STOW', async () => {
    const blob = await generateHblDraftFormat245FamilyPdf(HBL_DRAFT_FORMAT_4_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F4-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/MULTIMODAL TRANSPORT DOCUMENT/);
    expect(text).toMatch(/Registered No/);
    expect(text).toMatch(/NO\. OF PKGS/);
    expect(text).toMatch(/SHIPPER'?S LOAD STOW/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/HBL-F4-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('Format 5 MULTI-MODAL prints Voy No and bills of lading originals', async () => {
    const blob = await generateHblDraftFormat245FamilyPdf(HBL_DRAFT_FORMAT_5_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F5-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/MULTI-MODAL TRANSPORT DOCUMENT/);
    expect(text).toMatch(/Voy No/);
    expect(text).toMatch(/Container Nos/);
    expect(text).toMatch(/Number of original bills of lading/i);
    expect(text).toMatch(/Particulars above furnished by shipper/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/HBL-F5-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });
});
