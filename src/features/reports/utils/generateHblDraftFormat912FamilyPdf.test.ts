import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  HBL_DRAFT_FORMAT_9_CODE,
  HBL_DRAFT_FORMAT_10_CODE,
  HBL_DRAFT_FORMAT_11_CODE,
  HBL_DRAFT_FORMAT_12_CODE,
  generateHblDraftFormat912FamilyPdf,
  isHblDraft912FamilyCode,
  isHblDraftFormat9Code,
  isHblDraftFormat10Code,
  isHblDraftFormat11Code,
  isHblDraftFormat12Code,
  resolveHblDraft912FamilyVariant,
} from './generateHblDraftFormat912FamilyPdf';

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
  referenceNo: 'BK-912-REF',
};

describe('HBL Draft Report Format 9/10/11/12 dedicated family', () => {
  it('matches codes and prefers dedicated client pdf', () => {
    expect(isHblDraftFormat9Code(HBL_DRAFT_FORMAT_9_CODE)).toBe(true);
    expect(isHblDraftFormat10Code(HBL_DRAFT_FORMAT_10_CODE)).toBe(true);
    expect(isHblDraftFormat11Code(HBL_DRAFT_FORMAT_11_CODE)).toBe(true);
    expect(isHblDraftFormat12Code(HBL_DRAFT_FORMAT_12_CODE)).toBe(true);
    expect(isHblDraft912FamilyCode(HBL_DRAFT_FORMAT_9_CODE)).toBe(true);
    expect(resolveHblDraft912FamilyVariant(HBL_DRAFT_FORMAT_9_CODE)).toBe('9');
    expect(resolveHblDraft912FamilyVariant(HBL_DRAFT_FORMAT_10_CODE)).toBe('10');
    expect(resolveHblDraft912FamilyVariant(HBL_DRAFT_FORMAT_11_CODE)).toBe('11');
    expect(resolveHblDraft912FamilyVariant(HBL_DRAFT_FORMAT_12_CODE)).toBe('12');
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_9_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_10_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_11_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_12_CODE)).toBe(true);
  });

  it('Format 9 US combined BL wraps parties and prints FORM-OCEHBL08', async () => {
    const blob = await generateHblDraftFormat912FamilyPdf(HBL_DRAFT_FORMAT_9_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F9-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/BILL OF LADING/);
    expect(text).toMatch(/FOR COMBINED TRANSPORT/);
    expect(text).toMatch(/DESTINATION AGENT/);
    expect(text).toMatch(/LOADING FIER/);
    expect(text).toMatch(/FORM-OCEHBL08/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/WOODEN\s+CRATES/);
    expect(text).toMatch(/HBL-F9-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('Format 10 MTD prints Shipper/Consignor and Conatiner strip', async () => {
    const blob = await generateHblDraftFormat912FamilyPdf(HBL_DRAFT_FORMAT_10_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F10-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/MULTI-\s*MODAL TRANSPORT DOCUMENT/);
    expect(text).toMatch(/Shipper\/Consignor/);
    expect(text).toMatch(/MTD No/);
    expect(text).toMatch(/Conatiner No/);
    expect(text).toMatch(/Authorized Signatory/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/HBL-F10-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('Format 11 MT BL prints CONSIGNEE OR ORDER and APPLICATION FOR DELIVERY', async () => {
    const blob = await generateHblDraftFormat912FamilyPdf(HBL_DRAFT_FORMAT_11_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F11-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/Bill of Lading/);
    expect(text).toMatch(/CONSIGNEE OR ORDER/);
    expect(text).toMatch(/APPLICATION FOR DELIVERY/);
    expect(text).toMatch(/As Agents for the carrier/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/HBL-F11-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('Format 12 ocean BL prints polestar legal and AS CARRIER', async () => {
    const blob = await generateHblDraftFormat912FamilyPdf(HBL_DRAFT_FORMAT_12_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F12-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/B\/L No/);
    expect(text).toMatch(/polestar/i);
    expect(text).toMatch(/Quandity/);
    expect(text).toMatch(/AS CARRIER/);
    expect(text).toMatch(/Actual Seal/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/HBL-F12-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });
});
