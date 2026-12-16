import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  FG_HBL_ORIGINAL_FORMAT_87_CODE,
  HBL_DRAFT_FORMAT_19_CODE,
  HBL_DRAFT_FORMAT_20_CODE,
  HBL_DRAFT_FORMAT_33_CODE,
  HBL_DRAFT_FORMAT_JASPER_CODE,
  generateHblDraftFormat1920JasperOriginalFamilyPdf,
  isFgHblOriginalFormat87Code,
  isHblDraft1920JasperOriginalFamilyCode,
  isHblDraftFormat19Code,
  isHblDraftFormat20Code,
  isHblDraftFormat33Code,
  isHblDraftFormatJasperDedicatedCode,
  resolveHblDraft1920JasperOriginalVariant,
} from './generateHblDraftFormat1920JasperOriginalFamilyPdf';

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
  referenceNo: 'BK-1920-REF',
  jobNumber: 'JOB-1920',
  carrier: 'CMA CGM',
};

describe('HBL Draft 19/20/Jasper + Original 33/87 dedicated family', () => {
  it('matches codes and prefers dedicated client pdf', () => {
    expect(isHblDraftFormat19Code(HBL_DRAFT_FORMAT_19_CODE)).toBe(true);
    expect(isHblDraftFormat20Code(HBL_DRAFT_FORMAT_20_CODE)).toBe(true);
    expect(isHblDraftFormatJasperDedicatedCode(HBL_DRAFT_FORMAT_JASPER_CODE)).toBe(true);
    expect(isHblDraftFormat33Code(HBL_DRAFT_FORMAT_33_CODE)).toBe(true);
    expect(isFgHblOriginalFormat87Code(FG_HBL_ORIGINAL_FORMAT_87_CODE)).toBe(true);
    expect(isHblDraft1920JasperOriginalFamilyCode(HBL_DRAFT_FORMAT_19_CODE)).toBe(true);
    expect(resolveHblDraft1920JasperOriginalVariant(HBL_DRAFT_FORMAT_19_CODE)).toBe('19');
    expect(resolveHblDraft1920JasperOriginalVariant(HBL_DRAFT_FORMAT_20_CODE)).toBe('20');
    expect(resolveHblDraft1920JasperOriginalVariant(HBL_DRAFT_FORMAT_JASPER_CODE)).toBe('jasper');
    expect(resolveHblDraft1920JasperOriginalVariant(HBL_DRAFT_FORMAT_33_CODE)).toBe('33');
    expect(resolveHblDraft1920JasperOriginalVariant(FG_HBL_ORIGINAL_FORMAT_87_CODE)).toBe('87');
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_19_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_20_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_JASPER_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HBL_DRAFT_FORMAT_33_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(FG_HBL_ORIGINAL_FORMAT_87_CODE)).toBe(true);
  });

  it('Format 19 CTBL prints BOOKING, Agent at Destination, UAE jurisdiction', async () => {
    const blob = await generateHblDraftFormat1920JasperOriginalFamilyPdf(HBL_DRAFT_FORMAT_19_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F19-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/Combined Transport or Port to Port/);
    expect(text).toMatch(/BOOKING NO/);
    expect(text).toMatch(/Bill of Lading No/);
    expect(text).toMatch(/Agent at Destination/);
    expect(text).toMatch(/UAE and no other Court/);
    expect(text).toMatch(/Authorise Signatory/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/WOODEN\s+CRATES/);
    expect(text).toMatch(/HBL-F19-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('Format 20 prints RECEVEID, Destination Agent, carriage-by-sea disclaimer', async () => {
    const blob = await generateHblDraftFormat1920JasperOriginalFamilyPdf(HBL_DRAFT_FORMAT_20_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F20-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/RECEVEID by the Carrier/);
    expect(text).toMatch(/Destination Agent/);
    expect(text).toMatch(/All Destination Charges Including Applicable Surcharges/);
    expect(text).toMatch(/Empty container to be returned/);
    expect(text).toMatch(/PARTICULARS OF GOODS AS DECLARED BY SHIPPER/);
    expect(text).toMatch(/carriage by sea/);
    expect(text).toMatch(/Bill of Lading Number/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/HBL-F20-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('Jasper draft prints F/Agent, Prepared By, AS AGENT FOR THE CARRIER', async () => {
    const blob = await generateHblDraftFormat1920JasperOriginalFamilyPdf(
      HBL_DRAFT_FORMAT_JASPER_CODE,
      { ...LIVE_BASE, hblNo: 'HBL-JASPER-TEST-001' },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/NOT NEGOTIABLE UNLESS CONSIGNED/);
    expect(text).toMatch(/F\/Agent Name & Ref/);
    expect(text).toMatch(/Notify Party/);
    expect(text).toMatch(/Prepared By/);
    expect(text).toMatch(/No\.of Bills of Lading/);
    expect(text).toMatch(/AS AGENT FOR THE CARRIER/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/HBL-JASPER-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('Original 33 prints SAID TO WEIGHT & MEASUREMENT and Seal', async () => {
    const blob = await generateHblDraftFormat1920JasperOriginalFamilyPdf(HBL_DRAFT_FORMAT_33_CODE, {
      ...LIVE_BASE,
      hblNo: 'HBL-F33-TEST-001',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/SAID TO WEIGHT\s*&\s*MEASUREMENT/);
    expect(text).toMatch(/Seal :/);
    expect(text).toMatch(/NET WEIGHT/);
    expect(text).toMatch(/ALL\s+DESTINATION CHARGES ARE CONSIGNEE/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/HBL-F33-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });

  it('Original Jasper 87 prints CNTR NO and A/C/M/L seal lines', async () => {
    const blob = await generateHblDraftFormat1920JasperOriginalFamilyPdf(
      FG_HBL_ORIGINAL_FORMAT_87_CODE,
      { ...LIVE_BASE, hblNo: 'HBL-F87-TEST-001' },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/CNTR NO:/);
    expect(text).toMatch(/A\/SEAL NO:/);
    expect(text).toMatch(/C\/SEAL NO:/);
    expect(text).toMatch(/M\/SEAL NO:/);
    expect(text).toMatch(/L\/SEAL NO:/);
    expect(text).toMatch(/Net Weight/);
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/HBL-F87-TEST-001/);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text.toLowerCase()).not.toContain('fresa');
  });
});
