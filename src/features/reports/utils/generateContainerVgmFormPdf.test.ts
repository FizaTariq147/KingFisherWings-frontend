import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  CONTAINER_VGM_FORM_CODE,
  generateContainerVgmFormPdf,
  isContainerVgmFormCode,
} from './generateContainerVgmFormPdf';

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

describe('generateContainerVgmFormPdf', () => {
  it('recognises only the Container VGM Form code', () => {
    expect(isContainerVgmFormCode(CONTAINER_VGM_FORM_CODE)).toBe(true);
    expect(isContainerVgmFormCode('container_vgm_form_report_format')).toBe(true);
    expect(isContainerVgmFormCode('CONTAINER_VGM_FORM_REPORT_FORMAT_2')).toBe(false);
    expect(isContainerVgmFormCode('CONTAINER_MOVEMENT_FACILITATION_CELL_NOTE_REPORT_FORMAT')).toBe(false);
  });

  it('returns null for another code', async () => {
    expect(await generateContainerVgmFormPdf('CARGO_MANIFEST_REPORT_FORMAT', {})).toBeNull();
  });

  it('prints rows 1*-16, VGM breakdown, mandatory note and signature block', async () => {
    const blob = await generateContainerVgmFormPdf(CONTAINER_VGM_FORM_CODE, {
      bookingNo: 'BDXBSE180055',
      shipperLines: ['CLARION SHIPPING SERVICES LLC', 'PO BOX 12345 JEBEL ALI FREE ZONE', 'DUBAI UAE'],
      containerNo: 'MAEU9876543',
      containerType: 'TEU',
      grossWeight: '18000 KGS',
      invoiceDate: '01/25/2019',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);
    const { text, pages } = await pdfTextAll(blob!);
    expect(pages).toBe(1);
    expect(text).toMatch(/INFORMATION ABOUT VERIFIED GROSS MASS OF CONTAINER/);
    expect(text).not.toMatch(/INFORMATION ABOUT VERIFIED GROSS MASS OF CONTAIN(?!ER)/);
    expect(text).toContain('Sr.No');
    expect(text).toContain('Details of Information');
    expect(text).toContain('Particulars');
    for (const sr of ['1*', '2*', '3*', '4*', '5*', '6*', '7*', '8*', '9*', '10*', '11*', '12*', '13*', '14*', '15', '16']) {
      expect(text).toContain(sr);
    }
    const flat = text.replace(/\s+/g, ' ');
    for (const label of [
      'Booking No',
      'Name of the Shipper',
      'Shipper Registration / License No (IEC No / CIN No)',
      'Name & Designation of the Official of the Shipper authorized to Sign document',
      '24 x 7 Contact details of Authorized official of Shipper',
      'Container No',
      'Container Size (TEU/FUE/Others)',
      'Maximum permissible weight of container as per the CSC Plate',
      'Weighbridge registration no & address of weighbridge',
      'Weighing Method (Method-1 /Method-2)',
      'Verified Gross Mass of the Container',
      'Unit Of Measure (KG / MT / LBS)',
      'Date & Time of Weighing',
      'Weighing Slip No.',
      'Type (Normal / Reefer / Hazardous / Others)',
      'If Hazardous, UN No, IMDG Class',
    ]) {
      expect(flat).toContain(label);
    }
    expect(text).toMatch(/BDXBSE180055/);
    expect(text).toMatch(/CLARION SHIPPING SERVICES LLC/);
    expect(text).toMatch(/JEBEL ALI FREE ZONE/);
    expect(text).toMatch(/MAEU9876543/);
    expect(text).toMatch(/TEU/);
    expect(text).toMatch(/CARGO WT: 18,000\.000/);
    expect(text).toMatch(/CONTAINER TARE WT:/);
    expect(text).toMatch(/VGM WEIGHT:/);
    expect(text).toMatch(/KGS/);
    expect(text).toMatch(/\*Mandatory Fields/);
    expect(text).toMatch(/Signature & Seal of Authorised person of shipper/);
    expect(text).toMatch(/AUTH\. SIGNATORY/);
    expect(text).toMatch(/01\/25\/2019/);
    expect(text).not.toMatch(/fresa|KingFisher|Powered by/i);
  }, 30_000);

  it('wraps long shipper text in the cell and makes one form per container', async () => {
    const blob = await generateContainerVgmFormPdf(CONTAINER_VGM_FORM_CODE, {
      bookingNo: 'B/AE/26/9999',
      shipperLines: [
        'NORTHWIND SHIPPER PRIVATE LIMITED WITH EXTENDED ADDRESS LINE FOR WRAPPING WITHOUT CLIPPING',
        'INDUSTRIAL ESTATE PHASE TWO BLOCK C UNIT 14 MUMBAI MAHARASHTRA INDIA 400001',
      ],
      tableHeaders: ['Container No.', 'Type', 'Seal', 'Pkgs', 'Weight', 'Volume'],
      tableRows: [
        ['ABCU9877666', "20' DC", 'SL1', '125', '18,000.000', '24.000'],
        ['XYZU1234567', "40' HC", 'SL2', '75', '9,250.500', '30.000'],
      ],
      entityBound: true,
    });
    const { text, pages } = await pdfTextAll(blob!);
    expect(pages).toBeGreaterThanOrEqual(2);
    expect((text.match(/INFORMATION ABOUT VERIFIED GROSS MASS OF CONTAINER/g) || []).length).toBeGreaterThanOrEqual(2);
    expect(text).toMatch(/EXTENDED\s+ADDRESS\s+LINE/);
    expect(text).toMatch(/WITHOUT\s+CLIPPING/);
    expect(text).toMatch(/MAHARASHTRA\s+INDIA\s+400001/);
    expect(text).toMatch(/ABCU9877666/);
    expect(text).toMatch(/XYZU1234567/);
    expect(text).toMatch(/9,250\.500/);
  }, 30_000);
});
