import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  SHIPMENT_STATUS_CONFIRMATION_REPORT_FORMAT_CODE,
  generateShipmentStatusConfirmationReportFormatPdf,
  isShipmentStatusConfirmationReportFormatCode,
} from './generateShipmentStatusConfirmationReportFormatPdf';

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

describe('generateShipmentStatusConfirmationReportFormatPdf', () => {
  it('matches Shipment Status Confirmation code', () => {
    expect(
      isShipmentStatusConfirmationReportFormatCode(SHIPMENT_STATUS_CONFIRMATION_REPORT_FORMAT_CODE),
    ).toBe(true);
    expect(isShipmentStatusConfirmationReportFormatCode('SHIPPING_INSTRUCTION_REPORT_FORMAT')).toBe(
      false,
    );
    expect(
      prefersDedicatedClientPdfOverPack(SHIPMENT_STATUS_CONFIRMATION_REPORT_FORMAT_CODE),
    ).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(
      await generateShipmentStatusConfirmationReportFormatPdf(
        'SHIPPING_INSTRUCTION_REPORT_FORMAT',
        {},
      ),
    ).toBeNull();
  });

  it('prints status information with growing parties and full description', async () => {
    const longDesc =
      'STC: CLOTHES HS CODE: 9678900 INCLUDING ASSORTED GARMENTS FOR EXPORT DISTRIBUTION';
    const blob = await generateShipmentStatusConfirmationReportFormatPdf(
      SHIPMENT_STATUS_CONFIRMATION_REPORT_FORMAT_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai Logistics Free Zone',
        printedBy: 'ops@zoyan.example',
        shipperLines: [
          'OECL SHIPPING AND LOGISTICS PVT LTD',
          '2 ANGAPPA NAICKEN ST MANNADY GEORGE TOWN CHENNAI TAMIL NADU 600001 INDIA',
          'PHONE: 044 4560 5500',
        ],
        consigneeLines: [
          'TITAN INTERNATIONAL SHIPPING LLC',
          'DUBAI UNITED ARAB EMIRATES',
          'EMAIL: titanuser@titanshipping.net',
        ],
        shipmentNumber: 'BDXBSFI180130',
        pol: 'CHENNAI (EX MADRAS), INDIA',
        pod: 'JEBEL ALI, UAE',
        etd: '17-NOV-18',
        eta: '23-NOV-18',
        vesselFlight: 'EMMA MAERSK / E850',
        incoterm: 'CFR',
        containerNo: 'MAEU9876543',
        containerType: "20' STANDARD",
        pieces: '97',
        grossWeight: '23,000.000',
        measurement: '24.800',
        netWeight: '21,000.000',
        commodity: longDesc,
        invoiceDate: '17-NOV-18',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/SHIPMENT STATUS INFORMATION/);
    expect(text).not.toMatch(/SHIPMENT ST\s+ATUS|INFORMA\s+TION/);
    expect(text).toContain('BDXBSFI180130');
    expect(text).toMatch(/Shipper/);
    expect(text).toMatch(/Consignee/);
    expect(text).toMatch(/OECL SHIPPING/);
    expect(text).toMatch(/TITAN INTERNATIONAL/);
    expect(text).toMatch(/Actual Container/);
    expect(text).toMatch(/Booking Container/);
    expect(text).toMatch(/MAEU9876543/);
    for (const word of longDesc.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/customer service 4 days prior/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });
});
