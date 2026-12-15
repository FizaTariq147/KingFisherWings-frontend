import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  JOB_HOUSES_RECORD_LIST_REPORT_FORMAT,
  generateJobHousesRecordListPdf,
  isJobHousesRecordListCode,
} from './generateJobHousesRecordListPdf';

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

describe('generateJobHousesRecordListPdf', () => {
  it('recognises Job Houses Record List code', () => {
    expect(isJobHousesRecordListCode(JOB_HOUSES_RECORD_LIST_REPORT_FORMAT)).toBe(true);
    expect(isJobHousesRecordListCode('JOB_HOUSE_RECORD_LIST_REPORT_FORMAT')).toBe(true);
    expect(isJobHousesRecordListCode('DELIVERY_ORDER_REPORT_FORMAT_2')).toBe(false);
  });

  it('matches sample structure with org letterhead and house table', async () => {
    const blob = await generateJobHousesRecordListPdf(JOB_HOUSES_RECORD_LIST_REPORT_FORMAT, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai Logistics Free Zone Building 7',
      companyWeb: 'www.zoyan.example',
      jobNumber: 'CCDXBSI18000060',
      invoiceDate: '10-FEB-19',
      billToName: '4G LOGISTICS INDIA PVT LTD',
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(1200);

    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/JOB HOUSES\s*\/\s*RECORD LIST/i);
    expect(text).toMatch(/CCDXBSI18000060/);
    expect(text).toMatch(/House B\/L/i);
    expect(text).toMatch(/PLMAAJEA00080/);
    expect(text).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(text).toMatch(/KingFisher Wings/i);
    expect(text).not.toMatch(/FRESA DEMO|Powered by Fresa|Powered By : Fresa/i);
  }, 30_000);

  it('entity-bound does not leak layout demo rows', async () => {
    const blob = await generateJobHousesRecordListPdf(JOB_HOUSES_RECORD_LIST_REPORT_FORMAT, {
      companyName: 'Northwind Logistics',
      jobNumber: 'JOB-ONLY-1',
      tableHeaders: ['House B/L', 'Shipper', 'Consignee', 'PP/CC', 'POF', 'Forwarder', 'Pkgs', 'Weight', 'Volume'],
      tableRows: [
        [
          'HBL-X-001',
          'Shipper One',
          'Consignee One',
          'PP',
          'Prepaid',
          'Agent',
          '10',
          '1,000.000',
          '2.000',
        ],
      ],
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/HBL-X-001/);
    expect(text).not.toMatch(/PLMAAJEA00080/);
    expect(text).not.toMatch(/AL NASER TRADING/i);
  }, 30_000);
});