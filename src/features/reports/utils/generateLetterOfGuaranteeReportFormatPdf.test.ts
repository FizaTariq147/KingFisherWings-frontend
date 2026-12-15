import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  LETTER_OF_GUARANTEE_REPORT_FORMAT_CODE,
  generateLetterOfGuaranteeReportFormatPdf,
  isLetterOfGuaranteeReportFormatCode,
} from './generateLetterOfGuaranteeReportFormatPdf';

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

describe('generateLetterOfGuaranteeReportFormatPdf', () => {
  it('matches Letter Of Guarantee code', () => {
    expect(isLetterOfGuaranteeReportFormatCode(LETTER_OF_GUARANTEE_REPORT_FORMAT_CODE)).toBe(true);
    expect(isLetterOfGuaranteeReportFormatCode('PICKUP_CONFIRMATION_REPORT_FORMAT')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(LETTER_OF_GUARANTEE_REPORT_FORMAT_CODE)).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(
      await generateLetterOfGuaranteeReportFormatPdf('PICKUP_CONFIRMATION_REPORT_FORMAT', {}),
    ).toBeNull();
  });

  it('prints title, To block, indemnity text and wrapping cargo description', async () => {
    const longDesc =
      'STC: PRINTING PRESS MATERIALS HS CODE: 9600000 EXPRESS RELEASE ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT FREIGHT PREPAID';
    const blob = await generateLetterOfGuaranteeReportFormatPdf(
      LETTER_OF_GUARANTEE_REPORT_FORMAT_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai Logistics Free Zone Building 7',
        companyPhone: '+971 55 5355 286',
        companyEmail: 'ops@zoyan.example',
        printedBy: 'ops@zoyan.example',
        shipperLines: ['CLARION SHIPPING SERVICES LLC'],
        vesselFlight: 'MAERSK BLUE MOON',
        eta: '30-NOV-2018 12:05PM',
        pol: 'JEBEL ALI',
        hblNo: 'JEA/MAA/1800033',
        marks: 'N/M',
        pieces: '150.00',
        commodity: longDesc,
        containerNo: 'MAEU9876543',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/LETTER OF GURANTEE/);
    expect(text).toMatch(/Dear Sirs/);
    expect(text).toMatch(/indemnify\s+you\s+in\s+full/i);
    expect(text).toMatch(/Zoyan Logistics|ZOYAN LOGISTICS/i);
    expect(text).toMatch(/Vessel \/ Voyage/);
    expect(text).toMatch(/SUBJECT TO CARGO ON BOARD/);
    expect(text).toMatch(/JEA\/MAA\/1800033/);
    for (const word of longDesc.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/Banker's Endorsement|Bankers Endorsement/);
    expect(text).toMatch(/Consignee/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });
});
