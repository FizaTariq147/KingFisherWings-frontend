import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  IMPORT_TALLY_SHEET_REPORT_FORMAT_CODE,
  generateImportTallySheetReportFormatPdf,
  isImportTallySheetReportFormatCode,
} from './generateImportTallySheetReportFormatPdf';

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

describe('generateImportTallySheetReportFormatPdf', () => {
  it('matches Import Tally Sheet code', () => {
    expect(isImportTallySheetReportFormatCode(IMPORT_TALLY_SHEET_REPORT_FORMAT_CODE)).toBe(true);
    expect(
      isImportTallySheetReportFormatCode('IMPORT_SECURITY_FILLING_JASPER_AMS_REPORT_FORMAT'),
    ).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(IMPORT_TALLY_SHEET_REPORT_FORMAT_CODE)).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(
      await generateImportTallySheetReportFormatPdf(
        'IMPORT_SECURITY_FILLING_JASPER_AMS_REPORT_FORMAT',
        {},
      ),
    ).toBeNull();
  });

  it('prints IMPORT TALLY SHEET with meta, container and wrapping remarks', async () => {
    const longRemark = 'CARGO OKAY PACKAGE DAMAGE CONDITION INFORM TO CUSTOMER EXPRESS NOTE';
    const blob = await generateImportTallySheetReportFormatPdf(
      IMPORT_TALLY_SHEET_REPORT_FORMAT_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai Logistics Free Zone',
        printedBy: 'ops@zoyan.example',
        mawbNo: 'MAEU9812678888',
        jobNumber: 'CSI190007',
        pol: 'JEBEL ALI, UNITED ARAB EMIRATES',
        pod: 'CHENNAI (EX MADRAS), INDIA',
        vesselFlight: 'MSC MARINA',
        voyageNo: '982W',
        eta: '10-FEB-19',
        invoiceDate: '08-FEB-19',
        containerNo: 'TTNU1982735',
        containerType: "20' DC",
        sealNo: 'SL9878999',
        tableRows: [
          ['JEAMAA20190201', 'NO MARKS', '20', 'PACKAGES', '20', 'PACKAGES', 'GOOD CONDITION'],
          ['B/SI/19/0037', 'CHILLERS', '33', 'PIECES', '33', 'PIECES', '30 + 3 SMALL PIECES'],
          ['DMMMAA20190202', 'BROWN WRAP BAGS', '5', 'CARTONS', '5', 'CARTONS', longRemark],
        ],
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/IMPORT TALLY SHEET/);
    expect(text).not.toMatch(/IMPORT\s+TALL\s+Y|IMPORT TALLY SHEE\s+T/);
    expect(text).toMatch(/MBL No/);
    expect(text).toMatch(/MAEU9812678888/);
    expect(text).toMatch(/Job No/);
    expect(text).toMatch(/CSI190007/);
    expect(text).toMatch(/Vessel \/ Voyage/);
    expect(text).toMatch(/Container No/);
    expect(text).toMatch(/TTNU1982735/);
    expect(text).toMatch(/Seal No/);
    expect(text).toMatch(/Marks & No|NO MARKS/);
    expect(text).toMatch(/Manifested/);
    expect(text).toMatch(/Received/);
    expect(text).toMatch(/Remarks/);
    for (const word of longRemark.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/Total/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });
});
