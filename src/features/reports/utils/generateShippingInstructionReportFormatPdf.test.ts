import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  SHIPPING_INSTRUCTION_REPORT_FORMAT_CODE,
  generateShippingInstructionReportFormatPdf,
  isShippingInstructionReportFormatCode,
} from './generateShippingInstructionReportFormatPdf';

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

describe('generateShippingInstructionReportFormatPdf', () => {
  it('matches Shipping Instruction code', () => {
    expect(isShippingInstructionReportFormatCode(SHIPPING_INSTRUCTION_REPORT_FORMAT_CODE)).toBe(
      true,
    );
    expect(
      isShippingInstructionReportFormatCode('SHIPMENT_STATUS_CONFIRMATION_REPORT_FORMAT'),
    ).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(SHIPPING_INSTRUCTION_REPORT_FORMAT_CODE)).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(
      await generateShippingInstructionReportFormatPdf(
        'SHIPMENT_STATUS_CONFIRMATION_REPORT_FORMAT',
        {},
      ),
    ).toBeNull();
  });

  it('prints shipping instruction with growing parties, full note, and container description', async () => {
    const longDesc =
      'CONSOLE CONTAINER WITH INDUSTRIAL EQUIPMENT AND SPARE PARTS FOR TESTING PURPOSE ONLY';
    const blob = await generateShippingInstructionReportFormatPdf(
      SHIPPING_INSTRUCTION_REPORT_FORMAT_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai Logistics Free Zone',
        companyPhone: '+971541266616',
        printedBy: 'ops@zoyan.example',
        shipperLines: [
          'VERY LONG SHIPPER TRADING COMPANY LIMITED',
          '473A SAI SHAHI 10TH STREET KAMAKOTTI NAGAR PALLIKARANAI CHENNAI TAMIL NADU 600100',
        ],
        consigneeLines: ['TEAM SHIPPING CO LLC', 'DUBAI'],
        notifyLines: ['TEAM SHIPPING CO LLC', 'DUBAI'],
        jobNumber: 'CCDXBSI18000060',
        mawbNo: '98000001',
        hblNo: '50013805264',
        pol: 'CHENNAI (EX MADRAS), INDIA',
        pod: 'JEBEL ALI, UAE',
        placeOfDelivery: 'JEBEL ALI, UAE',
        etd: '17-NOV-18',
        eta: '23-NOV-18',
        carrier: 'CMA CGM & ANL LLC',
        vesselFlight: 'MAERSK CHARLIE / V033',
        loadType: 'LCL',
        freightTermsNote: 'PREPAID',
        containerNo: 'MAEU9876543',
        containerType: "20' STANDARD",
        sealNo: 'SL001234',
        pieces: '95',
        measurement: '25.100',
        grossWeight: '24,000.000',
        commodity: longDesc,
        invoiceDate: '23-NOV-18',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/SHIPPING INSTRUCTION/);
    expect(text).not.toMatch(/SHIPPING INSTRUC\s+TION|INSTRUC\s+TION/);
    expect(text).toContain('CCDXBSI18000060');
    expect(text).toMatch(/Shipper/);
    expect(text).toMatch(/Consignee/);
    expect(text).toMatch(/Notify Party/);
    expect(text).toMatch(/VERY LONG SHIPPER/);
    expect(text).toMatch(/TEAM SHIPPING/);
    expect(text).toMatch(/SAME AS CONSIGNEE/);
    expect(text).toMatch(/MAEU9876543/);
    expect(text).toMatch(/Actual Seal/);
    expect(text).toMatch(/Volume Weight/);
    for (const word of longDesc.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/EXPRESS BILL OF LADING/);
    expect(text).toMatch(/COMMERCIAL INVOICE & PACKING LIST MUST BE ATTACHED/);
    expect(text).toMatch(/NO COMMERCIAL VALUE/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });
});
