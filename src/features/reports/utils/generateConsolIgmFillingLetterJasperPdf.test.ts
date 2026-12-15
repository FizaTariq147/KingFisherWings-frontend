import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  CONSOL_IGM_FILLING_LETTER_JASPER_CODE,
  generateConsolIgmFillingLetterJasperPdf,
  isConsolIgmFillingLetterJasperCode,
} from './generateConsolIgmFillingLetterJasperPdf';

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

describe('generateConsolIgmFillingLetterJasperPdf', () => {
  it('recognises only the Consol IGM Filling Letter code', () => {
    expect(isConsolIgmFillingLetterJasperCode(CONSOL_IGM_FILLING_LETTER_JASPER_CODE)).toBe(true);
    expect(isConsolIgmFillingLetterJasperCode('consol_igm_filling_letter_jasper_report_format')).toBe(true);
    expect(isConsolIgmFillingLetterJasperCode('CONSOL_IGM_FILLING_LETTER_JASPER_REPORT_FORMAT_2')).toBe(false);
    expect(isConsolIgmFillingLetterJasperCode('CARGO_MANIFEST_REPORT_FORMAT')).toBe(false);
  });

  it('returns null for another code', async () => {
    expect(await generateConsolIgmFillingLetterJasperPdf('CARGO_MANIFEST_REPORT_FORMAT', {})).toBeNull();
  });

  it('prints the full letter with intact title, meta grid, table and legal text', async () => {
    const blob = await generateConsolIgmFillingLetterJasperPdf(CONSOL_IGM_FILLING_LETTER_JASPER_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai Logistics Free Zone Building 7',
      printedBy: 'ops@zoyan.example',
      igmNo: '9876778 / 11-JAN-19',
      eta: '11-JAN-19',
      mawbNo: '987877777',
      hblNo: 'JEA/MAA/180003',
      vesselFlight: 'MAERSK BLUR MOON',
      voyageNo: 'V032',
      containerNo: 'MAEU9876543',
      containerType: "20' STANDARD",
      pieces: '150',
      grossWeight: '18000',
      invoiceDate: '17-NOV-18',
      consigneeLines: ['BLUEMAX SHIPPING SERVICES PVT. LTD.'],
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);
    const { text } = await pdfTextAll(blob!);
    expect(text).toMatch(/CONSOL IGM FILLING LETTER/);
    expect(text).not.toMatch(/CONSOL IGM FILLING LETT(?!ER)/);
    expect(text).toMatch(/Assistant Commissioner of Customs/);
    expect(text).toMatch(/Nhava Sheva/);
    for (const label of [
      'ARRIVED VSL M.V',
      'VOY',
      'IGM NO. & DATE',
      'ETA',
      'MBL NO',
      'MBL DATE',
      'ITEM NO',
      'IMO NO',
      'VESSEL CALL SIGN',
      'CARNO',
    ]) {
      expect(text).toContain(label);
    }
    expect(text).toMatch(/MAERSK BLUR MOON/);
    expect(text).toMatch(/V032/);
    expect(text).toMatch(/9876778 \/ 11-JAN-19/);
    expect(text).toMatch(/Enclosed herewith Please find a copy of MBL and HBL/);
    expect(text).toMatch(/CONTAINER NO & SIZE:/);
    expect(text).toMatch(/MAEU9876543\/20' STANDARD/);
    for (const h of ['S.No.', 'Consignee', 'HBL No.', 'DATE', 'Qty', 'Gr. Wt. Type']) {
      expect(text).toContain(h);
    }
    expect(text).toMatch(/BLUEMAX SHIPPING SERVICES PVT\. LTD\./);
    expect(text).toMatch(/JEA\/MAA\/180003/);
    expect(text).toMatch(/Sub Total/);
    expect(text).toMatch(/18,000\.000/);
    expect(text).toMatch(/Kindly file the manifest/);
    expect(text).toMatch(/Kindly issue the Examination order/);
    expect(text).toMatch(/We hereby indemnify you/);
    expect(text).toMatch(/Yours Faithfully/);
    expect(text).toMatch(/For ZOYAN LOGISTICS/);
    expect(text).toMatch(/Printed By : ops@zoyan\.example/);
    expect(text).toMatch(/Printed Date/);
    expect(text).toMatch(/Powered by KingFisher Wings/);
    expect(text).toMatch(/Page 1 of 1/);
    expect(text).not.toMatch(/FRESA DEMO|Powered By : Fresa/i);
  }, 30_000);

  it('grows consignee and meta cells for long live text', async () => {
    const blob = await generateConsolIgmFillingLetterJasperPdf(CONSOL_IGM_FILLING_LETTER_JASPER_CODE, {
      companyName: 'Northwind Logistics',
      vesselFlight: 'MSC EXTRAORDINARILY LONG VESSEL NAME WITH SUPPLEMENTARY DESIGNATION',
      voyageNo: 'FA123W',
      igmNo: '1234567 / 01-JAN-26 EXTENDED REFERENCE',
      mawbNo: 'MBLNUMBERTHATISSURPRISINGLYLONGANDHASNOSPACESATALL0123456789',
      hblNo: 'HBL/MAA/26/000999',
      consigneeLines: [
        'GULF CONSIGNEE TRADING LLC WITH EXTENDED NAME THAT MUST WRAP WITHOUT CLIPPING',
        'WAREHOUSE 12 AL QUOZ INDUSTRIAL AREA DUBAI UNITED ARAB EMIRATES',
      ],
      tableHeaders: ['Container No.', 'Type', 'Seal', 'Pkgs', 'Weight', 'Volume'],
      tableRows: [
        ['ABCU9877666', "20' DC", 'SL1', '125', '18,000.000', '24.000'],
        ['XYZU1234567', "40' HC", 'SL2', '75', '9,250.500', '30.000'],
      ],
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const { text } = await pdfTextAll(blob!);
    expect(text).toMatch(/CONSOL IGM FILLING LETTER/);
    expect(text).toMatch(/EXTRAORDINARILY\s+LONG\s+VESSEL/);
    expect(text).toMatch(/SUPPLEMENTARY\s+DESIGNATION/);
    expect(text).toMatch(/EXTENDED\s+REFERENCE/);
    expect(text).toMatch(/WITHOUT\s+CLIPPING/);
    expect(text).toMatch(/UNITED\s+ARAB\s+EMIRATES/);
    // Hard-broken long token: every character present across lines.
    expect(text.replace(/\s+/g, '')).toContain('MBLNUMBERTHATISSURPRISINGLYLONGANDHASNOSPACESATALL0123456789');
    expect(text).toMatch(/ABCU9877666\/20' DC/);
    expect(text).toMatch(/XYZU1234567\/40' HC/);
    expect(text).toMatch(/9,250\.500/);
    expect((text.match(/Sub Total/g) || []).length).toBe(2);
  }, 30_000);

  it('page-breaks many containers with Page N of M and no title shred', async () => {
    const rows = Array.from({ length: 30 }, (_, i) => [
      `CONT${String(1000000 + i)}`,
      "20' DC",
      `SL${i}`,
      '10',
      '1,000.000',
      '2.000',
    ]);
    const blob = await generateConsolIgmFillingLetterJasperPdf(CONSOL_IGM_FILLING_LETTER_JASPER_CODE, {
      companyName: 'Northwind Logistics',
      consigneeLines: ['LONG CONSIGNEE LLC'],
      tableHeaders: ['Container No.', 'Type', 'Seal', 'Pkgs', 'Weight', 'Volume'],
      tableRows: rows,
      entityBound: true,
    });
    const { text, pages } = await pdfTextAll(blob!);
    expect(pages).toBeGreaterThan(1);
    expect(text).toMatch(new RegExp(`Page ${pages} of ${pages}`));
    expect(text).toMatch(/CONT1000029/);
    expect(text).toMatch(/Yours Faithfully/);
  }, 30_000);
});
