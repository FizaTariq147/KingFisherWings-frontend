import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  PREALERT_USA_JASPER_REPORT_FORMAT_CODE,
  generatePrealertUsaJasperReportFormatPdf,
  isPrealertUsaJasperReportFormatCode,
} from './generatePrealertUsaJasperReportFormatPdf';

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

describe('generatePrealertUsaJasperReportFormatPdf', () => {
  it('matches Prealert USA Jasper code', () => {
    expect(isPrealertUsaJasperReportFormatCode(PREALERT_USA_JASPER_REPORT_FORMAT_CODE)).toBe(true);
    expect(isPrealertUsaJasperReportFormatCode('PROOF_OF_DELIVERY_REPORT_FORMAT')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(PREALERT_USA_JASPER_REPORT_FORMAT_CODE)).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(
      await generatePrealertUsaJasperReportFormatPdf('PROOF_OF_DELIVERY_REPORT_FORMAT', {}),
    ).toBeNull();
  });

  it('prints PRE ALERT with growing TO/Shipper and full commodity description', async () => {
    const longDesc =
      'STC: PRINTING PRESS MATERIALS HS CODE: 9600000 EXPRESS RELEASE ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT FREIGHT PREPAID';
    const blob = await generatePrealertUsaJasperReportFormatPdf(
      PREALERT_USA_JASPER_REPORT_FORMAT_CODE,
      {
        companyName: 'Zoyan Logistics',
        printedBy: 'ops@zoyan.example',
        consigneeLines: [
          'VERY LONG CONSIGNEE TRADING COMPANY LLC INTERNATIONAL',
          'CHENNAI INDIA',
        ],
        shipperLines: [
          'CLARION SHIPPING SERVICES LLC',
          'PALACE TOWER 1 DUBAI UNITED ARAB EMIRATES',
        ],
        notifyLines: ['SAME AS CONSIGNEE'],
        hblNo: 'JEA/MAA/1800033',
        jobNumber: 'CCDXBSE18000045',
        shipmentNumber: 'BDXBSE180055',
        mawbNo: '987877777',
        carrier: 'MAERSK LINE',
        vesselFlight: 'MAERSK BLUE MOON',
        voyageNo: 'V032',
        pol: 'JEBEL ALI',
        placeOfReceipt: 'JEBEL ALI, DUBAI',
        pod: 'CHENNAI (EX MADRAS)',
        placeOfDelivery: 'CHENNAI',
        eta: '30-NOV-18',
        loadType: 'FCL',
        containerNo: 'MAEU9876543',
        containerType: "20' STANDARD",
        sealNo: 'SL001234',
        pieces: '150',
        grossWeight: '18,000.000',
        measurement: '18.000',
        commodity: longDesc,
        remarks: 'SURRENDER BL REQUIRED',
        freightTermsNote: 'Freight PREPAID',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/PRE ALERT/);
    expect(text).toMatch(/\bTO\b/);
    expect(text).toMatch(/VERY LONG CONSIGNEE TRADING/);
    expect(text).toMatch(/SHIPPER/);
    expect(text).toMatch(/CLARION SHIPPING/);
    expect(text).toMatch(/HOUSE B\/L NO/);
    expect(text).toMatch(/JEA\/MAA\/1800033/);
    expect(text).toMatch(/Commodity Desc/);
    for (const word of longDesc.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/Total/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });
});
