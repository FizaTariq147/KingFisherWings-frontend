import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import {
  getReportBrandingSlots,
  isFgRpmMeasuredInvoiceCode,
} from './brandingSlots';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/fg-rpm-invoice-30-94',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

/** Representative sample across S.No 30–94 clusters. */
const SAMPLE_CODES = [
  'FG_INVOICE_FORMAT12_RPM_REF_1199',
  'FG_INVOICE_SINGAPORE_RPM_REF_1069',
  'FG_SIMPLE_INVOICE_INDIA_RPM_REF_862',
  'FG_STANDARD_INVOICE_RPM_REF_217',
  'FG_STANDARD_TAX_INVOICE_RPM_REF_385',
  'FG_TAX_INVOICE_INDIA_FORMAT3_RPM_REF_977',
  'FG_STANDARD_INVOICE_ARABIC_RPM_REF_464',
  'LAND_FREIGHT_TRANSPORTATION_INVOICE_RPM_REF_525',
  'PROFORMA_INVOICE_FORMAT_1_RPM_REF_815',
  'FG_TAX_INVOICE_INDIA_FORMAT5_RPM_REF_1009',
] as const;

const liveData = () => {
  const logoBytes = existsSync('public/kingfisher-logo.png')
    ? readFileSync('public/kingfisher-logo.png')
    : null;
  const logoUrl = logoBytes
    ? `data:image/png;base64,${logoBytes.toString('base64')}`
    : TINY_PNG;
  return {
    entityBound: true as const,
    companyName: 'Zoyan Logistics',
    companyAddress: 'QuickParcel hub Dubai, Dubai Airport Free Zone, Dubai, UAE',
    companyPhone: '+971541266616',
    companyEmail: 'ops@zoyan.example',
    companyWeb: 'www.zoyan.example',
    logoUrl,
    printedBy: 'ops@zoyan.example',
    printedDate: '05-DEC-26 10:00AM',
    invoiceNumber: 'MAAINV1900716',
    billToLines: ['Live Bill To LLC', 'Bill To Road 1', 'Chennai, India'],
    shipperLines: ['Live Shipper LLC'],
    consigneeLines: ['Live Consignee LLC'],
    jobNumber: 'CEXP190148',
  };
};

describe('FG RPM Invoice Formats ~30–94 branding catch-all', () => {
  it('isFgRpmMeasuredInvoiceCode covers FG / land-freight / outstanding / proforma RPM', () => {
    expect(isFgRpmMeasuredInvoiceCode('FG_STANDARD_INVOICE_RPM_REF_217')).toBe(true);
    expect(isFgRpmMeasuredInvoiceCode('LAND_FREIGHT_TRANSPORTATION_INVOICE_RPM_REF_525')).toBe(
      true,
    );
    expect(
      isFgRpmMeasuredInvoiceCode(
        'OUTSTANDING_LETTER_REPORT_FORMAT_5_OUTSTANDING_LETTER_WITH_INVOICES',
      ),
    ).toBe(true);
    expect(isFgRpmMeasuredInvoiceCode('INVOICE_REPORT_FORMAT_14_INVOICE')).toBe(false);
    expect(isFgRpmMeasuredInvoiceCode('SIMPLE_INVOICE_RPM_REF_325')).toBe(false);
    expect(isFgRpmMeasuredInvoiceCode('WAREHOUSE_INVOICE_RPM_REF_201')).toBe(false);
  });

  it('sample codes get letterhead addressLines + letterhead-only companyWipes', () => {
    for (const code of SAMPLE_CODES) {
      const slots = getReportBrandingSlots(code);
      expect(slots, code).toBeTruthy();
      expect(slots?.logo, code).toBeTruthy();
      expect(slots?.company, code).toBeTruthy();
      expect((slots?.addressLines || []).length, code).toBeGreaterThanOrEqual(3);
      expect(slots?.company?.align, code).toBe('right');
      expect(slots?.company?.width || 0, code).toBeGreaterThanOrEqual(200);
      for (const wipe of slots?.companyWipes || []) {
        expect(wipe.y, `${code} ${JSON.stringify(wipe)}`).toBeGreaterThan(700);
      }
    }
  });

  it(
    'LIVE Zayan: Format12 + Standard Invoice + Land Freight — org letterhead, no Fresa',
    { timeout: 180000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const codes = [
        'FG_INVOICE_FORMAT12_RPM_REF_1199',
        'FG_STANDARD_INVOICE_RPM_REF_217',
        'LAND_FREIGHT_TRANSPORTATION_INVOICE_RPM_REF_525',
      ] as const;

      for (const code of codes) {
        const result = await generateOfficialMeasuredPdf(code, liveData());
        expect(result.blob.size, code).toBeGreaterThan(5000);
        const bytes = Buffer.from(await result.blob.arrayBuffer());
        writeFileSync(path.join(OUT, `${code}_GENERATED.pdf`), bytes);

        const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
        const page = await doc.getPage(1);
        const content = await page.getTextContent();
        const text = content.items
          .filter((i): i is { str: string } => Boolean(i && 'str' in i && i.str))
          .map((i) => String(i.str))
          .join(' ');

        expect(text, code).toMatch(/Zoyan Logistics/);
        expect(text, code).not.toMatch(/FRESA DEMO/i);
        expect(text, code).not.toMatch(/fresatechnologies\.com/i);
        expect(text, code).not.toMatch(/Powered [Bb]y\s*:?\s*Fresa/i);
        await doc.destroy();
      }
    },
  );
});
