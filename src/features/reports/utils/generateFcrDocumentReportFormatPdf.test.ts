import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  FCR_DOCUMENT_REPORT_FORMAT_CODE,
  generateFcrDocumentReportFormatPdf,
  isFcrDocumentReportFormatCode,
} from './generateFcrDocumentReportFormatPdf';

async function pdfTextAll(blob: Blob): Promise<{ text: string; pages: number }> {
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const text: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text.push(content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' '));
  }
  return { text: text.join(' '), pages: doc.numPages };
}

describe('generateFcrDocumentReportFormatPdf', () => {
  it('recognises only the FCR Document Report Format code', () => {
    expect(isFcrDocumentReportFormatCode(FCR_DOCUMENT_REPORT_FORMAT_CODE)).toBe(true);
    expect(isFcrDocumentReportFormatCode('fcr_document_report_format')).toBe(true);
    expect(isFcrDocumentReportFormatCode('EXCHANGE_LETTER_TO_CARRIER_AGENT_REPORT_FORMAT')).toBe(
      false,
    );
  });

  it('returns null for another code', async () => {
    expect(
      await generateFcrDocumentReportFormatPdf('EXCHANGE_LETTER_TO_CARRIER_AGENT_REPORT_FORMAT', {}),
    ).toBeNull();
  });

  it('prints intact FCR title and key sections without shredding', async () => {
    const blob = await generateFcrDocumentReportFormatPdf(FCR_DOCUMENT_REPORT_FORMAT_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai Logistics Free Zone Building 7',
      printedBy: 'ops@zoyan.example',
      hblNo: 'JEA/MAA/1800033',
      shipperLines: [
        'CLARION SHIPPING SERVICES LLC',
        'PALACE TOWER 1 OFFICE 1802 DUBAI ACADEMIC CITY RD',
        'UNITED ARAB EMIRATES',
      ],
      consigneeLines: ['BLUEMAX SHIPPING SERVICES PVT LTD', 'CHENNAI INDIA'],
      notifyLines: ['BLUEMAX SHIPPING SERVICES PVT LTD', 'CHENNAI INDIA'],
      vesselFlight: 'MAERSK BLUE MOON',
      voyageNo: 'V032',
      placeOfReceipt: 'JEBEL ALI, DUBAI',
      pol: 'JEBEL ALI',
      pod: 'CHENNAI (EX MADRAS)',
      placeOfDelivery: 'CHENNAI',
      freightTermsNote: 'PREPAID',
      containerNo: 'MAEU9876543',
      containerType: "20' STANDARD",
      sealNo: 'SL001234',
      pieces: '150',
      grossWeight: '18,000.000 KGS',
      measurement: '18.000 CBM',
      commodity: 'STC: PRINTING PRESS MATERIALS HS CODE 9600000 EXPRESS RELEASE',
      invoiceDate: '19-NOV-18',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);
    const { text } = await pdfTextAll(blob!);
    expect(text).toMatch(/FORWARDERS CARGO RECEIPT\s*\(FCR\)/i);
    // Mid-word shred patterns only (do not treat intact "CARGO" as failure).
    expect(text).not.toMatch(/FORWARDERS\s+CARG(?!O)|RECEIP\s+T\s*\(FCR\)/);
    expect(text).toMatch(/FCR NO\s*:\s*JEA\/MAA\/1800033/);
    expect(text).toMatch(/BENEFICIARY/);
    expect(text).toMatch(/CONSIGNED TO/);
    expect(text).toMatch(/NOTIFY ADDRESS/);
    expect(text).toMatch(/AGENT AT DESTINATION/);
    expect(text).toMatch(/CLARION SHIPPING/);
    expect(text).toMatch(/BLUEMAX SHIPPING/);
    expect(text).toMatch(/MAERSK BLUE MOON/);
    expect(text).toMatch(/PRINTING PRESS MATERIALS/);
    expect(text).toMatch(/Shipper Load stow and Count/i);
    expect(text).toMatch(/PLACE AND DATE OF ISSUE/i);
    expect(text).toMatch(/AS AGENTS FOR THE CARRIER/i);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });

  it('keeps every word of long beneficiary and cargo description (no truncation)', async () => {
    const longCommodity =
      'STC VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT EXPRESS RELEASE NON STACKABLE';
    const blob = await generateFcrDocumentReportFormatPdf(FCR_DOCUMENT_REPORT_FORMAT_CODE, {
      companyName: 'Zoyan Logistics',
      hblNo: 'LONG-FCR-99001',
      shipperLines: [
        'VERY LONG BENEFICIARY TRADING AND LOGISTICS HOLDINGS PRIVATE LIMITED',
        'BLOCK A FLOOR 12 INDUSTRIAL PARK ROAD NEAR METRO STATION CHENNAI TAMIL NADU INDIA',
      ],
      consigneeLines: [
        'VERY LONG CONSIGNEE DISTRIBUTION COMPANY LLC INTERNATIONAL BRANCH OFFICE',
        'BUILDING THIRTY AL MAKTHOOM ROUND ABOUT AL NABHA SHARJAH UAE',
      ],
      commodity: longCommodity,
      pol: 'CHENNAI EX MADRAS INTERNATIONAL CONTAINER TERMINAL COMPLEX',
      pod: 'JEBEL ALI UNITED ARAB EMIRATES FREEZONE SOUTH GATE',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const { text } = await pdfTextAll(blob!);
    expect(text).toMatch(/FORWARDERS CARGO RECEIPT/i);
    expect(text).toMatch(/VERY LONG BENEFICIARY TRADING/);
    expect(text).toMatch(/INDUSTRIAL PARK ROAD/);
    expect(text).toMatch(/VERY LONG CONSIGNEE DISTRIBUTION/);
    for (const word of longCommodity.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/INTERNATIONAL CONTAINER TERMINAL/);
    expect(text).toMatch(/FREEZONE SOUTH GATE/);
  });
});
