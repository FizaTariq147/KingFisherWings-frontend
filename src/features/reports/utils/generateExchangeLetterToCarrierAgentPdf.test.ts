import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  EXCHANGE_LETTER_TO_CARRIER_AGENT_CODE,
  generateExchangeLetterToCarrierAgentPdf,
  isExchangeLetterToCarrierAgentCode,
} from './generateExchangeLetterToCarrierAgentPdf';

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

describe('generateExchangeLetterToCarrierAgentPdf', () => {
  it('recognises only the Exchange Letter To Carrier Agent code', () => {
    expect(isExchangeLetterToCarrierAgentCode(EXCHANGE_LETTER_TO_CARRIER_AGENT_CODE)).toBe(true);
    expect(isExchangeLetterToCarrierAgentCode('exchange_letter_to_carrier_agent_report_format')).toBe(
      true,
    );
    expect(isExchangeLetterToCarrierAgentCode('CONSOL_IGM_FILLING_LETTER_JASPER_REPORT_FORMAT')).toBe(
      false,
    );
    expect(isExchangeLetterToCarrierAgentCode('DELIVERY_CONFIRMATION_REPORT_FORMAT')).toBe(false);
  });

  it('returns null for another code', async () => {
    expect(await generateExchangeLetterToCarrierAgentPdf('DELIVERY_CONFIRMATION_REPORT_FORMAT', {})).toBeNull();
  });

  it('prints intact EXCHANGE LETTER title and full letter body without shredding', async () => {
    const blob = await generateExchangeLetterToCarrierAgentPdf(EXCHANGE_LETTER_TO_CARRIER_AGENT_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai Logistics Free Zone Building 7',
      printedBy: 'ops@zoyan.example',
      hblNo: 'MAA/JEA/1800003A',
      invoiceDate: '11-JAN-19',
      carrier: 'SAFMARINE LINE AGENCY LLC',
      consigneeLines: [
        'AL NASER TRADING COMPANY LLC',
        '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE',
        'AL NABHA SHARJAH UAE',
      ],
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);
    const { text } = await pdfTextAll(blob!);
    expect(text).toMatch(/EXCHANGE LETTER/);
    expect(text).not.toMatch(/EXCHANG\s+E|EXCHANGE\s+LETT(?!ER)|LETT\s+ER/);
    expect(text).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Date:\s*11-JAN-19/);
    expect(text).toMatch(/Ref:\s*Request for issuance of delivery order/i);
    expect(text).toMatch(/Bill of Lading No:/i);
    expect(text).toMatch(/MAA\/JEA\/1800003A/);
    expect(text).toMatch(/consigned to/i);
    expect(text).toMatch(/delivery order in the name of/i);
    expect(text).toMatch(/AL NASER TRADING COMPANY/);
    expect(text).toMatch(/unreservedly undertake to indemnify/i);
    expect(text).toMatch(/Sincerely/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });

  it('keeps every word of long BL and consignee text (no truncation)', async () => {
    const longBl =
      'VERYLONGHOUSEBILLOFLADINGNUMBER-MAA-JEA-1800003A-EXTENDED-SUFFIX-FOR-WRAP-TEST';
    const blob = await generateExchangeLetterToCarrierAgentPdf(EXCHANGE_LETTER_TO_CARRIER_AGENT_CODE, {
      companyName: 'Zoyan International Freight And Logistics Holdings Private Limited',
      hblNo: longBl,
      consigneeLines: [
        'VERY LONG CONSIGNEE TRADING AND DISTRIBUTION COMPANY LLC INTERNATIONAL BRANCH',
        'BUILDING NUMBER THIRTY AL MAKTHOOM ROUND ABOUT AL NABHA SHARJAH UNITED ARAB EMIRATES',
      ],
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const { text } = await pdfTextAll(blob!);
    expect(text).toMatch(/EXCHANGE LETTER/);
    expect(text).not.toMatch(/EXCHANG\s+E\s+LETTER/);
    for (const word of longBl.split(/[-/]/).filter(Boolean)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/VERY LONG CONSIGNEE TRADING/);
    expect(text).toMatch(/UNITED ARAB EMIRATES/);
    expect(text).toMatch(/Zoyan International Freight|ZOYAN INTERNATIONAL FREIGHT/i);
  });
});
