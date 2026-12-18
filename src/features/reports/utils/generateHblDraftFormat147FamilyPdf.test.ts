import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  HBL_DRAFT_FORMAT_147_CODE,
  HBL_DRAFT_FORMAT_148_CODE,
  HBL_DRAFT_FORMAT_149_CODE,
  generateHblDraftFormat147FamilyPdf,
  isHblDraft147FamilyCode,
  isHblDraftFormat147Code,
  isHblDraftFormat148Code,
  isHblDraftFormat149Code,
  resolveHblDraft147FamilyVariant,
} from './generateHblDraftFormat147FamilyPdf';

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

describe('HBL Draft Jasper 147/148/149 dedicated family', () => {
  it('matches codes and prefers dedicated client pdf', () => {
    expect(isHblDraftFormat147Code(HBL_DRAFT_FORMAT_147_CODE)).toBe(true);
    expect(isHblDraftFormat148Code(HBL_DRAFT_FORMAT_148_CODE)).toBe(true);
    expect(isHblDraftFormat149Code(HBL_DRAFT_FORMAT_149_CODE)).toBe(true);
    expect(isHblDraft147FamilyCode(HBL_DRAFT_FORMAT_147_CODE)).toBe(true);
    expect(isHblDraft147FamilyCode(HBL_DRAFT_FORMAT_148_CODE)).toBe(true);
    expect(isHblDraft147FamilyCode(HBL_DRAFT_FORMAT_149_CODE)).toBe(true);
    expect(resolveHblDraft147FamilyVariant(HBL_DRAFT_FORMAT_147_CODE)).toBe('147');
    expect(resolveHblDraft147FamilyVariant(HBL_DRAFT_FORMAT_148_CODE)).toBe('148');
    expect(resolveHblDraft147FamilyVariant(HBL_DRAFT_FORMAT_149_CODE)).toBe('149');
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_147_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_148_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_149_CODE)).toBe(true);
  });

  it('147 ocean BL wraps long shipper and commodity without Fresa leak', { timeout: 60_000 }, async () => {
    const blob = await generateHblDraftFormat147FamilyPdf(HBL_DRAFT_FORMAT_147_CODE, {
      entityBound: true,
      companyName: 'Zoyan Logistics',
      companyAddress: 'Chennai Tamil Nadu',
      printedBy: 'ops@zoyan.example',
      shipperLines: LONG_PARTY,
      consigneeLines: ['Live Consignee LLC', 'Jebel Ali Free Zone'],
      notifyLines: ['Live Notify LLC'],
      hblNo: 'HBL-F147-TEST-001',
      referenceNo: 'BK-F147-TEST',
      pol: 'CHENNAI (EX MADRAS), INDIA',
      pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
      vesselFlight: 'CMA CGM / 9887',
      pieces: '125',
      grossWeight: '18000',
      netWeight: '17000',
      measurement: '24',
      commodity: LONG_COMMODITY,
      marks: 'LOT 147 MARKS',
      containerNo: 'MSKU1470001',
      containerType: "20' DC",
      sealNo: 'SL147001',
      freightTermsNote: 'PREPAID',
      loadType: 'FCL',
      shippedOnBoardDate: '16-JAN-26',
      executedAt: 'CHENNAI',
      executedOn: '28-JAN-26',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/OCEAN BILL OF LADING/);
    expect(text).toMatch(/VERY LONG SHIPPER NAME/);
    expect(text).toMatch(/NUNGAMBAKKAM/);
    expect(text).toMatch(/WOODEN CRATES/);
    expect(text).toMatch(/DESTINATION CHARGES/);
    expect(text).toMatch(/HBL-F147-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('148 combined BL prints legal received text and long cargo', { timeout: 60_000 }, async () => {
    const blob = await generateHblDraftFormat147FamilyPdf(HBL_DRAFT_FORMAT_148_CODE, {
      entityBound: true,
      companyName: 'Zoyan Logistics',
      printedBy: 'ops@zoyan.example',
      shipperLines: LONG_PARTY,
      consigneeLines: ['Live Consignee LLC'],
      notifyLines: ['Live Notify LLC'],
      hblNo: 'HBL-F148-TEST-001',
      pol: 'CHENNAI, INDIA',
      pod: 'JEBEL ALI, UAE',
      vesselFlight: 'CMA CGM / 9887',
      commodity: LONG_COMMODITY,
      marks: 'LOT 148',
      containerNo: 'MSKU1480001',
      containerType: "20' DC",
      grossWeight: '18000',
      measurement: '24',
      freightTermsNote: 'PREPAID',
      loadType: 'FCL',
      numberOfBls: '0',
      executedAt: 'CHENNAI',
      executedOn: '28-JAN-26',
      shippedOnBoardDate: '16-JAN-26',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/BILL OF LADING/);
    expect(text).toMatch(/Combined Transport/i);
    expect(text).toMatch(/RECEIVED by the CARRIER/i);
    expect(text).toMatch(/VERY LONG SHIPPER NAME/);
    expect(text).toMatch(/WOODEN CRATES/);
    expect(text).toMatch(/HBL-F148-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('147 prints each container once when marks only echo container nos', { timeout: 60_000 }, async () => {
    const blob = await generateHblDraftFormat147FamilyPdf(HBL_DRAFT_FORMAT_147_CODE, {
      entityBound: true,
      companyName: 'Zoyan Logistics',
      printedBy: 'ops@zoyan.example',
      shipperLines: ['Live Shipper'],
      consigneeLines: ['Live Consignee'],
      hblNo: 'HBL-F147-DEDUP-001',
      marks: 'CUD89304, FCIU828705, FCIU828705',
      containerNo: 'CUD89304, FCIU828705',
      pieces: '2',
      commodity: 'machines',
      freightTermsNote: 'PREPAID',
    });
    const text = await pdfTextAll(blob!);
    expect(text.match(/CUD89304/g)?.length).toBe(1);
    expect(text.match(/FCIU828705/g)?.length).toBe(1);
    expect(text).not.toMatch(/CUD89304,\s*FCIU828705/);
  });

  it('149 multimodal BL prints taken-in-charge legal and long cargo', { timeout: 60_000 }, async () => {
    const blob = await generateHblDraftFormat147FamilyPdf(HBL_DRAFT_FORMAT_149_CODE, {
      entityBound: true,
      companyName: 'Zoyan Logistics',
      printedBy: 'ops@zoyan.example',
      shipperLines: LONG_PARTY,
      consigneeLines: ['Live Consignee LLC'],
      notifyLines: ['Live Notify LLC'],
      hblNo: 'HBL-F149-TEST-001',
      placeOfReceipt: 'CHENNAI, INDIA',
      placeOfDelivery: 'JEBEL ALI, UAE',
      pol: 'CHENNAI, INDIA',
      pod: 'JEBEL ALI, UAE',
      vesselFlight: 'CMA CGM / 9887',
      commodity: LONG_COMMODITY,
      marks: 'LOT 149',
      containerNo: 'MSKU1490001',
      containerType: "20' DC",
      grossWeight: '18000',
      measurement: '24',
      freightTermsNote: 'PREPAID',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/MULTIMODAL TRANSPORTATION/i);
    expect(text).toMatch(/Taken in charge/i);
    expect(text).toMatch(/VERY LONG SHIPPER NAME/);
    expect(text).toMatch(/WOODEN CRATES/);
    expect(text).toMatch(/HBL-F149-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });
});
