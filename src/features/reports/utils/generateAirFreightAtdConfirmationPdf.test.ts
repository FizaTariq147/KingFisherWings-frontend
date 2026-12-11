import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  AIR_FREIGHT_ATD_CONFIRMATION_CODE,
  generateAirFreightAtdConfirmationPdf,
  isAirFreightAtdConfirmationCode,
} from './generateAirFreightAtdConfirmationPdf';

async function pdfTextAll(blob: Blob): Promise<{ pages: number; text: string[] }> {
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const text: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text.push(
      content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' '),
    );
  }
  return { pages: doc.numPages, text };
}

describe('generateAirFreightAtdConfirmationPdf', () => {
  it('recognises the Air Freight ATD Confirmation code', () => {
    expect(isAirFreightAtdConfirmationCode(AIR_FREIGHT_ATD_CONFIRMATION_CODE)).toBe(true);
    expect(isAirFreightAtdConfirmationCode('SHIPMENT_FREIGHT_MANIFEST_REPORT_FORMAT')).toBe(
      false,
    );
  });

  it('matches Fresa sample structure without truncating parties or title', async () => {
    const blob = await generateAirFreightAtdConfirmationPdf(
      AIR_FREIGHT_ATD_CONFIRMATION_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai, UAE',
        companyPhone: '+97140000000',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        billToName: '4G LOGISTICS INDIA PVT LTD',
        billToAddress:
          '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD\nNUNGAMBAKKAM CHENNAI TAMILNADU 600084',
        billToEmail: 'ram@example.com',
        shipperLines: [
          'BABU SECTOR PTLTD',
          '144/78B GKM TOWERS',
          'MUTHUSAMY STREET, NEAR A2B SIGNAL, NEELANKARAI',
          'CHENNAI TAMILNADU INDIA',
        ],
        consigneeLines: [
          'AL NASER TRADING COMPANY LLC',
          '30 AL MAKTHOOM BUILDING',
          'NEAR MUBARAK CENTRE ROUND ABOUT',
          'AL NABHA SHARJAH',
          'UNITED ARAB EMIRATES',
        ],
        shipmentNumber: 'B/AE/19/0112',
        jobNumber: 'CAE190028',
        hawbNo: 'MAA/DXB/1900014',
        mawbNo: '17623456882',
        invoiceDate: '20-FEB-19',
        etd: '20-FEB-19',
        pol: 'CHENNAI, INDIA',
        pod: 'DUBAI INTERNATIONAL AIRPORT, UNITED ARAB EMIRATES',
        grossWeight: '1250 K',
        measurement: '',
        commodity: 'PAPER CUPS',
        printedBy: 'ops@zoyan.example',
      },
    );
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(1_000);

    const { text } = await pdfTextAll(blob!);
    const page1 = text[0] || '';
    expect(page1).toMatch(/Air Freight ATD Confirmation/i);
    expect(page1).toMatch(/Shipment No/i);
    expect(page1).toMatch(/B\/AE\/19\/0112/);
    expect(page1).toMatch(/Client/i);
    expect(page1).toMatch(/4G LOGISTICS/i);
    expect(page1).toMatch(/Shipper/i);
    expect(page1).toMatch(/BABU SECTOR/i);
    expect(page1).toMatch(/NEELANKARAI/i);
    expect(page1).toMatch(/Consignee/i);
    expect(page1).toMatch(/AL NASER TRADING/i);
    expect(page1).toMatch(/MUBARAK\s+CENTRE/i);
    expect(page1).toMatch(/Job No/i);
    expect(page1).toMatch(/CAE190028/);
    expect(page1).toMatch(/HAWB No/i);
    expect(page1).toMatch(/MAA\/DXB\/1900014/);
    expect(page1).toMatch(/MAWB No/i);
    expect(page1).toMatch(/17623456882/);
    expect(page1).toMatch(/\bATD\b/);
    expect(page1).toMatch(/Port of Loading/i);
    expect(page1).toMatch(/CHENNAI/i);
    expect(page1).toMatch(/Port of Discharge/i);
    expect(page1).toMatch(/DUBAI INTERNATIONAL AIRPORT/i);
    expect(page1).toMatch(/Gross Weight/i);
    expect(page1).toMatch(/Volume Weight/i);
    expect(page1).toMatch(/STC:\s*PAPER CUPS/i);
    expect(page1).toMatch(/KingFisher Wings/i);
    expect(page1).not.toMatch(/FRESA DEMO|Powered by Fresa|Powered By : Fresa/i);
  }, 30_000);

  it('grows consignee / discharge cells for long text without collapsing', async () => {
    const longAddress = Array.from(
      { length: 12 },
      (_, i) => `Consignee address line ${i + 1} with more detail`,
    ).join('\n');
    const blob = await generateAirFreightAtdConfirmationPdf(
      AIR_FREIGHT_ATD_CONFIRMATION_CODE,
      {
        companyName: 'Northwind Logistics',
        billToName: 'CLIENT CO',
        shipperLines: ['SHIPPER CO', 'Shipper street 1'],
        consigneeLines: ['CONSIGNEE CO', ...longAddress.split('\n')],
        shipmentNumber: 'SHP-LONG-1',
        jobNumber: 'JOB-1',
        hawbNo: 'HAWB-1',
        mawbNo: 'MAWB-1',
        etd: '11-DEC-26',
        pol: 'ORIGIN PORT WITH A FAIRLY LONG NAME',
        pod: 'DUBAI INTERNATIONAL AIRPORT, UNITED ARAB EMIRATES, TERMINAL CARGO COMPLEX',
        commodity: 'GENERAL MERCHANDISE PARTS',
        grossWeight: '2,500.00 KGS',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const { text } = await pdfTextAll(blob!);
    const all = text.join(' ');
    expect(all).toMatch(/CONSIGNEE CO/);
    expect(all).toMatch(/Consignee address line 1/);
    expect(all).toMatch(/Consignee address line 8/);
    expect(all).toMatch(/TERMINAL\s+CARGO\s+COMPLEX/);
    expect(all).toMatch(/Air Freight ATD Confirmation/);
    expect(all).toMatch(/SHP-LONG-1/);
  }, 30_000);
});
