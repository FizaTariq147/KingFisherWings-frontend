import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  SAILING_CONFIRMATION_REPORT_FORMAT_CODE,
  generateSailingConfirmationReportFormatPdf,
  isSailingConfirmationReportFormatCode,
} from './generateSailingConfirmationReportFormatPdf';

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

describe('generateSailingConfirmationReportFormatPdf', () => {
  it('matches Sailing Confirmation code', () => {
    expect(isSailingConfirmationReportFormatCode(SAILING_CONFIRMATION_REPORT_FORMAT_CODE)).toBe(
      true,
    );
    expect(isSailingConfirmationReportFormatCode('PICKUP_CONFIRMATION_REPORT_FORMAT')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(SAILING_CONFIRMATION_REPORT_FORMAT_CODE)).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(
      await generateSailingConfirmationReportFormatPdf('PICKUP_CONFIRMATION_REPORT_FORMAT', {}),
    ).toBeNull();
  });

  it('prints intact title band, full meta ports and wrapping sailing letter', async () => {
    const blob = await generateSailingConfirmationReportFormatPdf(
      SAILING_CONFIRMATION_REPORT_FORMAT_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai Logistics Free Zone',
        printedBy: 'ops@zoyan.example',
        mawbNo: 'MBLNO12347890',
        hblNo: 'PLMAAJEA00044',
        eta: '25-FEB-19',
        etd: '08-FEB-19',
        containerNo: 'TCNU9876577',
        vesselFlight: 'MSC MARINA',
        voyageNo: '987W',
        shipmentNumber: 'B/EXP/19/0257',
        jobNumber: 'CEXP190152',
        placeOfReceipt: 'CHENNAI',
        pol: 'CHENNAI (EX MADRAS), INDIA',
        pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
        placeOfDelivery: 'JEBEL ALI, UNITED ARAB EMIRATES',
        carrier: 'SAFMARINE',
        loadType: 'LCL',
        freightTermsNote: 'PREPAID',
        invoiceDate: '07-FEB-19',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/SAILING CONFIRMATION \/ BL NO - PLMAAJEA00044/);
    expect(text).not.toMatch(/SAILING CONFIRMA\s+TION|SAILING\s+CONFIRMATIO\s+N/);
    expect(text).toMatch(/MBL No/);
    expect(text).toMatch(/MBLNO12347890/);
    expect(text).toMatch(/HBL No/);
    expect(text).toMatch(/PLMAAJEA00044/);
    expect(text).toMatch(/Container/);
    expect(text).toMatch(/TCNU9876577/);
    expect(text).toMatch(/Vessel \/ Voyage/);
    expect(text).toMatch(/Port of Loading/);
    expect(text).toMatch(/CHENNAI/);
    expect(text).toMatch(/JEBEL ALI/);
    expect(text).toMatch(/Dear Sir/);
    expect(text).toMatch(/pleased to advice|dispatch of your shipment/i);
    expect(text).toMatch(/Sailed onboard|expected to arrive/i);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });
});
