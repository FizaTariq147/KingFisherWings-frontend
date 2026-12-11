import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  BOOKING_CONFIRMATION_AIR_CODE,
  generateBookingConfirmationAirPdf,
  isBookingConfirmationAirCode,
} from './generateBookingConfirmationAirPdf';

async function pdfTextAll(blob: Blob): Promise<string> {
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
  return text.join(' ');
}

describe('generateBookingConfirmationAirPdf', () => {
  it('recognises Booking Confirmation Air code and aliases', () => {
    expect(isBookingConfirmationAirCode(BOOKING_CONFIRMATION_AIR_CODE)).toBe(true);
    expect(isBookingConfirmationAirCode('BOOKING_CONFIRMATION_AIR_REPORT_20FORMAT')).toBe(
      true,
    );
    expect(isBookingConfirmationAirCode('CARGO_MANIFEST_AIR_HOUSE_REPORT_FORMAT')).toBe(
      false,
    );
  });

  it('shows full BOOKING CONFIRMATION title and unclipped consignments', async () => {
    const blob = await generateBookingConfirmationAirPdf(BOOKING_CONFIRMATION_AIR_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone Building 7',
      companyPhone: '+97140000000',
      companyEmail: 'ops@zoyan.example',
      companyWeb: 'www.zoyan.example',
      shipmentNumber: 'B/AE/19/0112',
      jobNumber: 'CAE190028',
      hawbNo: 'MAA/DXB/1900014',
      mawbNo: '17623456882',
      invoiceDate: '18-FEB-19',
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
      placeOfReceipt: 'CHENNAI',
      pol: 'CHENNAI, INDIA',
      pod: 'DUBAI INTERNATIONAL AIRPORT, UNITED ARAB EMIRATES',
      placeOfDelivery: 'DUBAI',
      etd: '20-FEB-19',
      eta: '20-FEB-19',
      vesselFlight: 'EK9876 / EK9876',
      freightTermsNote: 'PREPAID',
      commodity: 'PAPER CUPS',
      pieces: '100',
      grossWeight: '1,250.000 K',
      measurement: '1,250.000 KGS',
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);

    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/BOOKING CONFIRMATION\s*-\s*Shipment No/i);
    expect(page1).not.toMatch(/BOOKING CONFIRMA(?!TION)/i);
    expect(page1).toMatch(/B\/AE\/19\/0112/);
    expect(page1).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(page1).toMatch(/Shipper/i);
    expect(page1).toMatch(/BABU SECTOR/i);
    expect(page1).toMatch(/NEELANKARAI/);
    expect(page1).toMatch(/Consignee/i);
    expect(page1).toMatch(/AL NASER TRADING/i);
    expect(page1).toMatch(/Shipment No/i);
    expect(page1).toMatch(/Job No/i);
    expect(page1).toMatch(/MAWB No/i);
    expect(page1).toMatch(/17623456882/);
    expect(page1).toMatch(/HAWB No/i);
    expect(page1).toMatch(/MAA\/DXB\/1900014/);
    expect(page1).toMatch(/Place of Receipt/i);
    expect(page1).toMatch(/Port of Departure/i);
    expect(page1).toMatch(/Port of Arrival/i);
    expect(page1).toMatch(/DUBAI INTERNATIONAL AIRPORT/i);
    expect(page1).toMatch(/Place of Delivery/i);
    expect(page1).toMatch(/Flight Name/i);
    expect(page1).toMatch(/Flight No/i);
    expect(page1).toMatch(/EK9876/);
    expect(page1).toMatch(/Movement Type/i);
    expect(page1).toMatch(/\bAIR\b/);
    expect(page1).toMatch(/PP\/CC/i);
    expect(page1).toMatch(/PREPAID/i);
    expect(page1).toMatch(/Booking Consignment/i);
    expect(page1).toMatch(/Actual Consignment/i);
    expect(page1).toMatch(/Description/i);
    expect(page1).toMatch(/No of Pcs/i);
    expect(page1).toMatch(/Gross Weight/i);
    expect(page1).toMatch(/Volume Weight/i);
    expect(page1).toMatch(/STC:\s*PAPER CUPS/i);
    expect(page1).toMatch(/100\s+PACKAGES/i);
    expect(page1).toMatch(/1,250\.000/);
    expect(page1).toMatch(/Terms and Conditions/i);
    expect(page1).toMatch(/pleased to confirm your booking/i);
    expect(page1).toMatch(/only a booking information/i);
    expect(page1).toMatch(/KingFisher Wings/i);
    expect(page1).not.toMatch(/FRESA DEMO|Powered by Fresa|Powered By : Fresa/i);
  }, 30_000);

  it('grows shipper and consignment cells for long live text', async () => {
    const blob = await generateBookingConfirmationAirPdf(BOOKING_CONFIRMATION_AIR_CODE, {
      companyName: 'Northwind Logistics',
      shipmentNumber: 'B/AE/26/9999',
      shipperLines: [
        'NORTHWIND SHIPPER PRIVATE LIMITED WITH EXTENDED ADDRESS LINE FOR WRAPPING',
        'INDUSTRIAL ESTATE PHASE TWO BLOCK C UNIT 14',
        'MUMBAI MAHARASHTRA INDIA 400001',
      ],
      consigneeLines: [
        'GULF CONSIGNEE TRADING LLC WITH EXTENDED NAME THAT MUST WRAP WITHOUT CLIPPING',
        'WAREHOUSE 12 AL QUOZ INDUSTRIAL AREA',
        'DUBAI UNITED ARAB EMIRATES',
      ],
      commodity:
        'STC: ASSORTED PAPER PRODUCTS INCLUDING CUPS PLATES AND PACKAGING MATERIALS',
      pieces: '250',
      grossWeight: '3,450.750 K',
      measurement: '3,800.000 KGS',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/BOOKING CONFIRMATION/i);
    expect(text).toMatch(/EXTENDED ADDRESS LINE/i);
    expect(text).toMatch(/WITHOUT\s+CLIPPING/i);
    expect(text).toMatch(/ASSORTED\s+PAPER\s+PRODUCTS/i);
    expect(text).toMatch(/3,450\.750/);
    expect(text).toMatch(/\b250\b/);
  }, 30_000);
});
