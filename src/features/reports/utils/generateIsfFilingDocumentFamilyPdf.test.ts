import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  ISF_FILING_DOCUMENT_REPORT_FORMAT_1_CODE,
  ISF_FILING_DOCUMENT_REPORT_FORMAT_CODE,
  generateIsfFilingDocumentFamilyPdf,
  isIsfFilingDocumentFamilyCode,
  resolveIsfFilingDocumentVariant,
} from './generateIsfFilingDocumentFamilyPdf';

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

describe('generateIsfFilingDocumentFamilyPdf', () => {
  it('matches base and Format-1 codes', () => {
    expect(resolveIsfFilingDocumentVariant(ISF_FILING_DOCUMENT_REPORT_FORMAT_CODE)).toBe('base');
    expect(resolveIsfFilingDocumentVariant(ISF_FILING_DOCUMENT_REPORT_FORMAT_1_CODE)).toBe(
      'format1',
    );
    expect(isIsfFilingDocumentFamilyCode('IMPORT_SECURITY_FILLING_JASPER_AMS_REPORT_FORMAT')).toBe(
      false,
    );
    expect(prefersDedicatedClientPdfOverPack(ISF_FILING_DOCUMENT_REPORT_FORMAT_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(ISF_FILING_DOCUMENT_REPORT_FORMAT_1_CODE)).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(
      await generateIsfFilingDocumentFamilyPdf('IMPORT_TALLY_SHEET_REPORT_FORMAT', {}),
    ).toBeNull();
  });

  it('base: prints ISF title, parties and full wrapping cargo description', async () => {
    const longDesc =
      'STC: MACHINERY PARTS FOR FACTORY ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT FREIGHT PREPAID PREPAID LCL';
    const blob = await generateIsfFilingDocumentFamilyPdf(ISF_FILING_DOCUMENT_REPORT_FORMAT_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai UAE',
      printedBy: 'ops@zoyan.example',
      shipperLines: [
        'BLUE MOON LOGISTICS FZE',
        'AL MAKTHOOM BUILDING',
        'DUBAI',
        'UNITED ARAB EMIRATES',
      ],
      consigneeLines: [
        '3WAYW LOGISTICS',
        '234 LOUITASTALL',
        'GANDHI STREET',
        'CHENNAI',
        'UNITED STATES OF AMERICA',
      ],
      notifyLines: ['SAME AS CONSIGNEE'],
      mawbNo: 'CMA987654321',
      hblNo: 'JEA/MAA/1800044',
      vesselFlight: 'CMA CGM ASHA',
      voyageNo: 'V032',
      pod: 'CHENNAI (EX MADRAS), INDIA',
      etd: '23-NOV-18',
      eta: '30-NOV-18',
      containerNo: 'MAEU9876543',
      pieces: '17',
      grossWeight: '4,500.000',
      measurement: '4.450 CBM',
      commodity: longDesc,
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/Importer Security Filing/);
    expect(text).toMatch(/Manufacturer\/Supplier/);
    expect(text).toMatch(/BLUE MOON LOGISTICS/);
    expect(text).toMatch(/3WAYW LOGISTICS/);
    expect(text).toMatch(/JEA\/MAA\/1800044/);
    for (const word of longDesc.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/SENDER/);
    expect(text).toMatch(/ISF IMPORTER/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });

  it('Format-1: same dynamic face with growing buyer/cargo text', async () => {
    const blob = await generateIsfFilingDocumentFamilyPdf(
      ISF_FILING_DOCUMENT_REPORT_FORMAT_1_CODE,
      {
        companyName: 'Zoyan Logistics',
        printedBy: 'ops@zoyan.example',
        shipperLines: [
          'VERY LONG MANUFACTURER AND SUPPLIER TRADING HOLDINGS FZE INTERNATIONAL',
          'AL MAKTHOOM BUILDING DUBAI',
        ],
        consigneeLines: [
          'VERY LONG BUYER LOGISTICS PRIVATE LIMITED INTERNATIONAL BRANCH',
          '234 LOUITASTALL GANDHI STREET CHENNAI',
        ],
        hblNo: 'JEA/MAA/1800044',
        commodity:
          'STC: MACHINERY PARTS FOR FACTORY ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT FREIGHT PREPAID LCL EXPRESS',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/Importer Security Filing/);
    expect(text).toMatch(/VERY LONG MANUFACTURER AND SUPPLIER/);
    expect(text).toMatch(/VERY LONG BUYER LOGISTICS/);
    expect(text).toMatch(/MACHINERY PARTS FOR FACTORY/);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });
});
