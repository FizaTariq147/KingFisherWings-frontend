import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  SURRENDERED_LETTER_REPORT_FORMAT_CODE,
  generateSurrenderedLetterReportFormatPdf,
  isSurrenderedLetterReportFormatCode,
} from './generateSurrenderedLetterReportFormatPdf';
import {
  TERMINAL_DEPARTURE_REPORT_TDR_REPORT_FORMAT_CODE,
  generateTerminalDepartureReportTdrPdf,
  isTerminalDepartureReportTdrCode,
} from './generateTerminalDepartureReportTdrPdf';
import {
  TRUCK_CARGO_PICKUP_REQUEST_REPORT_FORMAT_CODE,
  generateTruckCargoPickupRequestReportFormatPdf,
  isTruckCargoPickupRequestReportFormatCode,
} from './generateTruckCargoPickupRequestReportFormatPdf';

async function pdfTextAll(blob: Blob): Promise<{ text: string; width: number; height: number }> {
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const text: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text.push(content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' '));
  }
  const page1 = await doc.getPage(1);
  const vp = page1.getViewport({ scale: 1 });
  const out = { text: text.join(' '), width: vp.width, height: vp.height };
  await doc.destroy();
  return out;
}

describe('Surrendered Letter / TDR / Truck Cargo Pickup dedicated faces', () => {
  it('matches codes and prefers dedicated client pdf', () => {
    expect(isSurrenderedLetterReportFormatCode(SURRENDERED_LETTER_REPORT_FORMAT_CODE)).toBe(true);
    expect(isTerminalDepartureReportTdrCode(TERMINAL_DEPARTURE_REPORT_TDR_REPORT_FORMAT_CODE)).toBe(
      true,
    );
    expect(
      isTruckCargoPickupRequestReportFormatCode(TRUCK_CARGO_PICKUP_REQUEST_REPORT_FORMAT_CODE),
    ).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(SURRENDERED_LETTER_REPORT_FORMAT_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(TERMINAL_DEPARTURE_REPORT_TDR_REPORT_FORMAT_CODE)).toBe(
      true,
    );
    expect(
      prefersDedicatedClientPdfOverPack(TRUCK_CARGO_PICKUP_REQUEST_REPORT_FORMAT_CODE),
    ).toBe(true);
  });

  it('prints Surrendered Letter with intact title and full terms', async () => {
    const blob = await generateSurrenderedLetterReportFormatPdf(
      SURRENDERED_LETTER_REPORT_FORMAT_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai Logistics Free Zone',
        printedBy: 'ops@zoyan.example',
        shipperLines: [
          'ABC CORP LTD DXB WITH VERY LONG SHIPPER ADDRESS LINE',
          'AL MAKTHOOM BUILDING NEAR NAIF ROAD DEIRA DUBAI UAE',
        ],
        consigneeLines: ['TEAM SHIPPING CO LLC', 'DUBAI'],
        jobNumber: 'CCDXBSI18000060',
        mawbNo: '98000001',
        hblNo: '50013805264',
        placeOfReceipt: 'CHENNAI',
        pol: 'CHENNAI (EX MADRAS), INDIA',
        pod: 'JEBEL ALI, UAE',
        placeOfDelivery: 'JEBEL ALI, UAE',
        etd: '17-NOV-18',
        eta: '23-NOV-18',
        vesselFlight: 'MAERSK CHARLIE / V033',
        loadType: 'LCL',
        freightTermsNote: 'PREPAID',
        invoiceDate: '23-NOV-18',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const { text, width, height } = await pdfTextAll(blob!);
    expect(width).toBeLessThan(height);
    expect(text).toMatch(/SURRENDER NOTICE/);
    expect(text).not.toMatch(/SURRENDER NOT\s+ICE|SURRENDE\s+R NOTICE/);
    expect(text).toContain('CCDXBSI18000060');
    expect(text).toMatch(/Shipper/);
    expect(text).toMatch(/Consignee/);
    expect(text).toMatch(/VERY LONG SHIPPER/);
    expect(text).toMatch(/TEAM SHIPPING/);
    expect(text).toMatch(/HBL SURRENDER COPY/);
    expect(text).toMatch(/ACKNOWLEDGE RECEIPT/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });

  it('prints landscape TDR with growing commodity', async () => {
    const longCommodity =
      '1x20 GP CONSOLE CONTAINERS TO CHENNAI INCLUDING ASSORTED SPARE PARTS AND PACKING MATERIALS';
    const blob = await generateTerminalDepartureReportTdrPdf(
      TERMINAL_DEPARTURE_REPORT_TDR_REPORT_FORMAT_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai Logistics Free Zone',
        printedBy: 'ops@zoyan.example',
        consigneeLines: ['ZOYAN PRINCIPAL LLC'],
        hblNo: '50013805264',
        pol: 'JEBEL ALI, UAE',
        pod: 'CHENNAI (EX MADRAS), INDIA',
        placeOfDelivery: 'CHENNAI (EX MADRAS), INDIA',
        etd: '23-NOV-18',
        vesselFlight: 'CMA CGM ASHA / V032',
        loadType: 'LCL',
        containerNo: 'MAEU9876543',
        containerType: "20' STANDARD",
        commodity: longCommodity,
        carrier: 'MAEU',
        remarks: 'CONSOLE CONTAINERS TO CHENNAI',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const { text, width, height } = await pdfTextAll(blob!);
    expect(width).toBeGreaterThan(height);
    expect(text).toMatch(/TERMINAL DEPARTURE REPORT/);
    expect(text).not.toMatch(/TERMINAL DEPARTUR\s+E|DEPARTURE REPOR\s+T/);
    expect(text).toMatch(/Principal/);
    expect(text).toMatch(/TDR No/);
    expect(text).toContain('50013805264');
    expect(text).toMatch(/Container Details/);
    expect(text).toMatch(/MAEU9876543/);
    for (const word of longCommodity.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/Thanks & Regards/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });

  it('prints landscape Truck Cargo Pickup Request with full description', async () => {
    const longDesc =
      'STC: 16 PACKAGE(S) 16 PACKAGES(S) SEC MOBILE EQUIPMENT WITH ACCESSORIES AND MANUALS';
    const blob = await generateTruckCargoPickupRequestReportFormatPdf(
      TRUCK_CARGO_PICKUP_REQUEST_REPORT_FORMAT_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai Logistics Free Zone',
        printedBy: 'ops@zoyan.example',
        consigneeLines: ['AL NABHA DUBAI', 'PHONE: 04-233456'],
        notifyLines: ['3A LOGISTICS', '60 DUBAI UNITED ARAB EMIRATES'],
        shipperLines: ['VERY LONG SHIPPER TRADING LLC', 'CHENNAI INDIA'],
        jobNumber: 'CCDXBSI18000061',
        mawbNo: 'NSA.JEA.18/26917',
        hblNo: '50013805264',
        placeOfReceipt: 'NHAVASHEVA',
        pol: 'NHAVA SHEVA (JAWAHARLAL NEHRU), INDIA',
        pod: 'JEBEL ALI, UAE',
        placeOfDelivery: 'DUBAI',
        etd: '12-OCT-18',
        eta: '24-OCT-18',
        carrier: 'MAERSK LINE',
        vesselFlight: 'NORTHERN GENERAL / 0068',
        loadType: 'LCL',
        freightTermsNote: 'PREPAID',
        containerNo: 'TEMU6105051',
        containerType: "40' HC",
        pieces: '16',
        grossWeight: '989.00',
        measurement: '3.04',
        commodity: longDesc,
        marks: 'SEC MOBILE P/O:5228040109',
        remarks: 'NOT SURRENDERED',
        invoiceDate: '27-NOV-18',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const { text, width, height } = await pdfTextAll(blob!);
    expect(width).toBeGreaterThan(height);
    expect(text).toMatch(/Truck - Cargo Pickup Request/);
    expect(text).not.toMatch(/Truck - Cargo Picku\s+p|Pickup Reques\s+t/);
    expect(text).toContain('CCDXBSI18000061');
    expect(text).toMatch(/Consignee/);
    expect(text).toMatch(/Origin Agent/);
    expect(text).toMatch(/Delivery Agent/);
    expect(text).toMatch(/TEMU6105051/);
    expect(text).toMatch(/NOT SURRENDERED/);
    for (const word of longDesc.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });
});
