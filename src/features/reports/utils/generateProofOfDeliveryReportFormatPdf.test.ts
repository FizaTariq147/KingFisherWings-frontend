import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  PROOF_OF_DELIVERY_REPORT_FORMAT_CODE,
  PROOF_OF_DELIVERY_RPM_REF_275_CODE,
  PROOF_OF_DELIVERY_RPM_SAMPLE_CODE,
  generateProofOfDeliveryReportFormatPdf,
  isProofOfDeliveryReportFormatCode,
} from './generateProofOfDeliveryReportFormatPdf';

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

describe('generateProofOfDeliveryReportFormatPdf', () => {
  it('matches Proof Of Delivery (+ FG / hidden RPM aliases)', () => {
    expect(isProofOfDeliveryReportFormatCode(PROOF_OF_DELIVERY_REPORT_FORMAT_CODE)).toBe(true);
    expect(isProofOfDeliveryReportFormatCode('FG_PROOF_OF_DELIVERY')).toBe(true);
    expect(isProofOfDeliveryReportFormatCode(PROOF_OF_DELIVERY_RPM_REF_275_CODE)).toBe(true);
    expect(isProofOfDeliveryReportFormatCode(PROOF_OF_DELIVERY_RPM_SAMPLE_CODE)).toBe(true);
    expect(isProofOfDeliveryReportFormatCode('PREALERT_USA_JASPER_REPORT_FORMAT')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(PROOF_OF_DELIVERY_REPORT_FORMAT_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack('FG_PROOF_OF_DELIVERY')).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(
      await generateProofOfDeliveryReportFormatPdf('PREALERT_USA_JASPER_REPORT_FORMAT', {}),
    ).toBeNull();
  });

  it(
    'prints PROOF OF DELIVERY band, parties and full wrapping description',
    async () => {
    const longDesc =
      'STC: FISHING NET PARTS WITH PROPELLER FREIGHT PREPAID ALL CHARGES ARE CONSIGNEE ACCOUNT';
    const blob = await generateProofOfDeliveryReportFormatPdf(PROOF_OF_DELIVERY_REPORT_FORMAT_CODE, {
      companyName: 'Zoyan Logistics',
      printedBy: 'ops@zoyan.example',
      consigneeLines: [
        'BABU SECTOR PTLTD',
        '760/14 RS CENTER ADYAR NEAR RIVER ROAD SIGNAL',
        'CHENNAI TAMILNADU INDIA',
      ],
      shipperLines: [
        'VERY LONG SHIPPER TRADING AL JUNAID FISHES TOOLS INTERNATIONAL',
        'BLOCK 216 BUILDING 3015 KUWAIT',
      ],
      hblNo: 'B/SI/19/0038',
      jobNumber: 'CSI190007',
      mawbNo: 'MAEU9812678888',
      boeNo: 'BOE987777',
      etd: '01-FEB-19',
      eta: '10-FEB-19',
      carrier: 'SAFMARINE',
      vesselFlight: 'MSC MARINA',
      voyageNo: '982W',
      pol: 'JEBEL ALI, UNITED ARAB EMIRATES',
      pod: 'CHENNAI (EX MADRAS), INDIA',
      placeOfDelivery: 'CHENNAI',
      containerNo: 'CUD89304, FCIU828705, FCIU828705',
      containerType: "20' DC",
      pieces: '28.00',
      measurement: '9.23',
      netWeight: '8,502.00',
      grossWeight: '8,790.00',
      commodity: longDesc,
      remarks: 'BOXES WITH BROWN SHADE',
      invoiceDate: '10-FEB-19',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/PROOF OF DELIVERY \/ HBL NO - B\/SI\/19\/0038/);
    expect(text).not.toMatch(/PROOF OF DELIVER\s+Y|PROOF\s+OF DELIVER Y/);
    expect(text).toMatch(/Client/);
    expect(text).toMatch(/Consignee/);
    expect(text).toMatch(/Shipper/);
    expect(text).toMatch(/BABU SECTOR/);
    expect(text).toMatch(/VERY LONG SHIPPER TRADING/);
    expect(text).toMatch(/CUD89304/);
    expect(text).toMatch(/FCIU828705/);
    expect(text.match(/CUD89304/g)?.length).toBe(1);
    expect(text.match(/FCIU828705/g)?.length).toBe(1);
    for (const word of longDesc.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/Received the above goods/);
    expect(text).toMatch(/Delivered By/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  },
    20_000,
  );
});
