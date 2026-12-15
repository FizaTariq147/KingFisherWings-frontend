import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  PICKUP_CONFIRMATION_REPORT_FORMAT_CODE,
  generatePickupConfirmationReportFormatPdf,
  isPickupConfirmationReportFormatCode,
} from './generatePickupConfirmationReportFormatPdf';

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

describe('generatePickupConfirmationReportFormatPdf', () => {
  it('matches Pickup Confirmation code', () => {
    expect(isPickupConfirmationReportFormatCode(PICKUP_CONFIRMATION_REPORT_FORMAT_CODE)).toBe(
      true,
    );
    expect(isPickupConfirmationReportFormatCode('LETTER_OF_GUARANTEE_REPORT_FORMAT')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(PICKUP_CONFIRMATION_REPORT_FORMAT_CODE)).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(
      await generatePickupConfirmationReportFormatPdf('LETTER_OF_GUARANTEE_REPORT_FORMAT', {}),
    ).toBeNull();
  });

  it('prints Pickup Confirmation with growing parties and full container description', async () => {
    const longDesc =
      'STC: PRINTING PRESS MATERIALS HS CODE: 9600000 EXPRESS RELEASE ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT FREIGHT PREPAID';
    const blob = await generatePickupConfirmationReportFormatPdf(
      PICKUP_CONFIRMATION_REPORT_FORMAT_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai Logistics Free Zone',
        printedBy: 'ops@zoyan.example',
        shipperLines: [
          'VERY LONG SHIPPER TRADING AND LOGISTICS HOLDINGS LLC',
          'PALACE TOWER 1 OFFICE 1802 DUBAI UNITED ARAB EMIRATES',
        ],
        consigneeLines: [
          'BLUEMAX SHIPPING SERVICES PVT LTD',
          'CHENNAI INDIA',
          'PHONE: 4556785445',
        ],
        shipmentNumber: 'BDXBSE180055',
        jobNumber: 'CCDXBSE18000045',
        mawbNo: '987877777',
        hblNo: 'JEA/MAA/1800033',
        placeOfReceipt: 'JEBEL ALI, DUBAI',
        pol: 'JEBEL ALI',
        pod: 'CHENNAI (EX MADRAS)',
        placeOfDelivery: 'CHENNAI',
        etd: '23-NOV-18',
        eta: '30-NOV-18',
        carrier: 'MAERSK LINE',
        vesselFlight: 'MAERSK BLUE MOON',
        voyageNo: 'V032',
        loadType: 'FCL',
        freightTermsNote: 'PREPAID',
        containerNo: 'MAEU9876543',
        containerType: "20' STANDARD",
        pieces: '150',
        grossWeight: '18,000.000',
        measurement: '18.000',
        commodity: longDesc,
        invoiceDate: '17-NOV-18',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/Pickup Confirmation/);
    expect(text).not.toMatch(/Picku\s+p Confirmation|Pickup Confirmatio\s+n/);
    expect(text).toMatch(/Shipper/);
    expect(text).toMatch(/Consignee/);
    expect(text).toMatch(/VERY LONG SHIPPER TRADING/);
    expect(text).toMatch(/BLUEMAX SHIPPING/);
    expect(text).toMatch(/Shipment No/);
    expect(text).toMatch(/BDXBSE180055/);
    expect(text).toMatch(/Routing Details/);
    expect(text).toMatch(/Actual Container/);
    expect(text).toMatch(/MAEU9876543/);
    for (const word of longDesc.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });
});
