import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  STUFFING_REPORT_FORMAT_CODE,
  STUFFING_REPORT_JASPER_REPORT_FORMAT_CODE,
  generateStuffingReportFamilyPdf,
  isStuffingReportFamilyCode,
  resolveStuffingReportVariant,
} from './generateStuffingReportFamilyPdf';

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

const LIVE = {
  companyName: 'Zoyan Logistics',
  companyAddress: 'Dubai Logistics Free Zone',
  companyPhone: '+971541266616',
  printedBy: 'ops@zoyan.example',
  shipperLines: [
    'VERY LONG SHIPPER TRADING AND LOGISTICS HOLDINGS LLC',
    'CHENNAI TAMIL NADU INDIA',
  ],
  consigneeLines: [
    'MOONSTAR LOGISTICS DUBAI LLC',
    'DUB UNITED ARAB EMIRATES',
    'MOBILE:971 50 3190752',
  ],
  notifyLines: ['SAME AS CONSIGNEE'],
  jobNumber: 'CCDXBSI18000060',
  mawbNo: '98000001',
  hblNo: 'MAA/JEA/1800006',
  placeOfReceipt: 'CHENNAI',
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
  pieces: '17',
  measurement: '4.6',
  grossWeight: '4500',
  commodity:
    'STC: DUST TEA BAGS WITH COMFORT PACKING EXPRESS RELEASE FREIGHT PREPAID INCLUDING ASSORTED CARTONS',
  marks: 'NO MARKS',
  invoiceDate: '23-NOV-18',
  entityBound: true,
};

describe('generateStuffingReportFamilyPdf', () => {
  it('resolves base and jasper variants', () => {
    expect(resolveStuffingReportVariant(STUFFING_REPORT_FORMAT_CODE)).toBe('base');
    expect(resolveStuffingReportVariant(STUFFING_REPORT_JASPER_REPORT_FORMAT_CODE)).toBe('jasper');
    expect(isStuffingReportFamilyCode(STUFFING_REPORT_FORMAT_CODE)).toBe(true);
    expect(isStuffingReportFamilyCode(STUFFING_REPORT_JASPER_REPORT_FORMAT_CODE)).toBe(true);
    expect(isStuffingReportFamilyCode('SHIPPING_INSTRUCTION_REPORT_FORMAT')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(STUFFING_REPORT_FORMAT_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(STUFFING_REPORT_JASPER_REPORT_FORMAT_CODE)).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(await generateStuffingReportFamilyPdf('SHIPPING_INSTRUCTION_REPORT_FORMAT', {})).toBeNull();
  });

  it('prints portrait Stuffing Report with growing parties and full commodity', async () => {
    const blob = await generateStuffingReportFamilyPdf(STUFFING_REPORT_FORMAT_CODE, LIVE);
    expect(blob).toBeTruthy();
    const { text, width, height } = await pdfTextAll(blob!);
    expect(width).toBeLessThan(height); // portrait
    expect(text).toMatch(/STUFFING REPORT/);
    expect(text).not.toMatch(/STUFFING REP\s+ORT|STUFFIN\s+G REPORT/);
    expect(text).toContain('CCDXBSI18000060');
    expect(text).toMatch(/Client/);
    expect(text).toMatch(/Agent/);
    expect(text).toMatch(/MOONSTAR LOGISTICS/);
    expect(text).toMatch(/VERY LONG SHIPPER/);
    expect(text).toMatch(/MAEU9876543/);
    expect(text).toMatch(/Commodity Description|Shipper \/ Consignee/);
    for (const word of LIVE.commodity.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/BL Draft immediately/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });

  it('prints landscape Stuffing Report Jasper with shipper/consignee columns', async () => {
    const blob = await generateStuffingReportFamilyPdf(
      STUFFING_REPORT_JASPER_REPORT_FORMAT_CODE,
      LIVE,
    );
    expect(blob).toBeTruthy();
    const { text, width, height } = await pdfTextAll(blob!);
    expect(width).toBeGreaterThan(height); // landscape
    expect(text).toMatch(/STUFFING REPORT/);
    expect(text).toContain('CCDXBSI18000060');
    expect(text).toMatch(/Container No/);
    expect(text).toMatch(/Seal No/);
    expect(text).toMatch(/MAEU9876543/);
    expect(text).toMatch(/Shipper & Address/);
    expect(text).toMatch(/Consignee & Address/);
    expect(text).toMatch(/VERY LONG SHIPPER/);
    expect(text).toMatch(/MOONSTAR LOGISTICS/);
    for (const word of LIVE.commodity.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });
});
