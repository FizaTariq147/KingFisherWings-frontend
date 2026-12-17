import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  AIR_QUOTATION_REPORT_FORMAT_CODE,
  AIR_QUOTATION_WITH_AIRLINE_REPORT_FORMAT_CODE,
  FCL_QUOTATION_REPORT_FORMAT_CODE,
  QUOTATION_FLOW_1_CODE,
  generateNamedCommercialQuotationFormatsPdf,
  isNamedCommercialQuotationFormatCode,
  resolveNamedCommercialQuotationVariant,
} from './generateNamedCommercialQuotationFormatsPdf';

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

const longCharge =
  'FREIGHT CHARGE ALL-IN INCLUDING ORIGIN HANDLING DOCUMENTATION AND DESTINATION DELIVERY ORDER FEE';

const bound = {
  companyName: 'Zoyan Logistics',
  printedBy: 'sales@zoyan.example',
  quotationNumber: 'QTN-COMM-99',
  invoiceDate: '10-MAR-26',
  validUntil: '10-APR-26',
  billToName: 'BLUE OCEAN IMPORTS LLC',
  billToAddress: 'WAREHOUSE 14 MUSSAFAH INDUSTRIAL ABU DHABI UAE',
  shipperLines: ['VERY LONG SHIPPER TRADING INTERNATIONAL KUWAIT'],
  consigneeLines: ['BLUE OCEAN IMPORTS LLC', 'ABU DHABI UAE'],
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
  placeOfDelivery: 'JEBEL ALI',
  loadType: 'FCL',
  incoterm: 'PREPAID',
  currencyCode: 'USD',
  commodity: 'GENERAL CARGO FISHING NET PARTS WITH PROPELLER',
  pieces: '28',
  grossWeight: '8,790.00',
  measurement: '9.23',
  carrier: 'EMIRATES SKYCARGO',
  vesselFlight: 'EK0987',
  lines: [
    {
      description: longCharge,
      qty: '1',
      rate: '1,250.00',
      amount: '1,250.00',
    },
  ],
  total: '1,250.00',
  entityBound: true as const,
};

describe('generateNamedCommercialQuotationFormatsPdf', () => {
  it('matches the four named commercial quotation codes', () => {
    expect(isNamedCommercialQuotationFormatCode(FCL_QUOTATION_REPORT_FORMAT_CODE)).toBe(true);
    expect(isNamedCommercialQuotationFormatCode(AIR_QUOTATION_REPORT_FORMAT_CODE)).toBe(true);
    expect(
      isNamedCommercialQuotationFormatCode(AIR_QUOTATION_WITH_AIRLINE_REPORT_FORMAT_CODE),
    ).toBe(true);
    expect(isNamedCommercialQuotationFormatCode(QUOTATION_FLOW_1_CODE)).toBe(true);
    expect(isNamedCommercialQuotationFormatCode('QUOTATION_REPORT_FORMAT_1')).toBe(false);
    expect(resolveNamedCommercialQuotationVariant(FCL_QUOTATION_REPORT_FORMAT_CODE)).toBe('fcl');
    expect(
      resolveNamedCommercialQuotationVariant(AIR_QUOTATION_WITH_AIRLINE_REPORT_FORMAT_CODE),
    ).toBe('air_airline');
    expect(prefersDedicatedClientPdfOverPack(FCL_QUOTATION_REPORT_FORMAT_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(AIR_QUOTATION_REPORT_FORMAT_CODE)).toBe(true);
    expect(
      prefersDedicatedClientPdfOverPack(AIR_QUOTATION_WITH_AIRLINE_REPORT_FORMAT_CODE),
    ).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(QUOTATION_FLOW_1_CODE)).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(await generateNamedCommercialQuotationFormatsPdf('QUOTATION_REPORT_FORMAT_1', {})).toBeNull();
  });

  it(
    'FCL Quotation prints title, To, wrapping charge and full terms',
    async () => {
      const blob = await generateNamedCommercialQuotationFormatsPdf(
        FCL_QUOTATION_REPORT_FORMAT_CODE,
        bound,
      );
      expect(blob).toBeTruthy();
      const text = await pdfTextAll(blob!);
      expect(text).toMatch(/FCL QUOTATION/);
      expect(text).toMatch(/QTN-COMM-99/);
      expect(text).toMatch(/To/);
      expect(text).toMatch(/BLUE OCEAN IMPORTS/);
      expect(text).toMatch(/Port of Loading/);
      expect(text).toMatch(/Container Details/);
      expect(text).toMatch(/Charges/);
      for (const word of longCharge.split(/\s+/)) expect(text).toContain(word);
      expect(text).toMatch(/Terms & Conditions/);
      expect(text).toMatch(/Prevailing Market Conditions/);
      expect(text).toMatch(/Thanks & Regards/);
      expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
      expect(text).toMatch(/Powered by KingFisher Wings/i);
    },
    20_000,
  );

  it(
    'Air Quotation and Air With Airline are distinct and wrap long text',
    async () => {
      const air = await pdfTextAll(
        (await generateNamedCommercialQuotationFormatsPdf(AIR_QUOTATION_REPORT_FORMAT_CODE, {
          ...bound,
          loadType: 'AIR',
        }))!,
      );
      expect(air).toMatch(/AIR QUOTATION/);
      expect(air).not.toMatch(/WITH AIRLINE/);
      expect(air).toMatch(/Consignment Details/);
      expect(air).toMatch(/Exchange rate will be confirmed/);
      for (const word of longCharge.split(/\s+/)) expect(air).toContain(word);

      const airline = await pdfTextAll(
        (await generateNamedCommercialQuotationFormatsPdf(
          AIR_QUOTATION_WITH_AIRLINE_REPORT_FORMAT_CODE,
          { ...bound, loadType: 'CLEARANCE' },
        ))!,
      );
      expect(airline).toMatch(/AIR QUOTATION WITH AIRLINE/);
      expect(airline).toMatch(/Airline \/ Carrier/);
      expect(airline).toMatch(/EMIRATES SKYCARGO/);
      expect(airline).toMatch(/Shipper/);
      expect(airline).toMatch(/VERY LONG SHIPPER/);
      expect(airline).not.toMatch(/Fresa Technologies/i);
    },
    25_000,
  );

  it(
    'Quotation flow layout prints offer, simple charges, bank and dual signatures',
    async () => {
      const blob = await generateNamedCommercialQuotationFormatsPdf(QUOTATION_FLOW_1_CODE, bound);
      expect(blob).toBeTruthy();
      const text = await pdfTextAll(blob!);
      expect(text).toMatch(/QUOTATION/);
      expect(text).toMatch(/Offer to/);
      expect(text).toMatch(/Description/);
      expect(text).toMatch(/Sales consultant/);
      expect(text).toMatch(/Customer acceptance/);
      expect(text).toMatch(/Bank settlement/);
      for (const word of longCharge.split(/\s+/)) expect(text).toContain(word);
      expect(text).not.toMatch(/Fresa Technologies|AL NASER TRADING/i);
      expect(text).toMatch(/Powered by KingFisher Wings/i);
    },
    20_000,
  );
});
