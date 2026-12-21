import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { getReportBrandingSlots } from './brandingSlots';

const CODE = 'INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED';
const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format16-preprinted',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('INVOICE_REPORT_FORMAT_16 Standard Tax Invoice Preprinted', () => {
  it('has letterhead chrome without party-cell companyWipes', () => {
    const slots = getReportBrandingSlots(CODE);
    expect(slots?.logo).toBeTruthy();
    expect(slots?.logo?.x).toBeCloseTo(24, 0);
    expect(slots?.logo?.y).toBeCloseTo(786, 0);
    expect(slots?.company).toBeTruthy();
    expect(slots?.company?.y).toBeCloseTo(820, 0);
    expect(slots?.company?.width).toBeGreaterThanOrEqual(200);
    expect(slots?.company?.color?.toLowerCase()).toBe('#0f4d96');
    expect(slots?.addressLines?.length).toBeGreaterThanOrEqual(4);
    expect(slots?.footer?.printedByLabel?.y).toBeCloseTo(84.1, 0);
    for (const wipe of slots?.companyWipes || []) {
      expect(wipe.y, JSON.stringify(wipe)).toBeGreaterThan(700);
    }
  });

  it(
    'LIVE Zayan: letterhead + Client/shipper/bank clear of FRESA, footer @84',
    { timeout: 120000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const logoBytes = existsSync('public/kingfisher-logo.png')
        ? readFileSync('public/kingfisher-logo.png')
        : null;
      const logoUrl = logoBytes
        ? `data:image/png;base64,${logoBytes.toString('base64')}`
        : TINY_PNG;

      const result = await generateOfficialMeasuredPdf(CODE, {
        entityBound: true,
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub Dubai, Dubai Airport Free Zone, Dubai, UAE',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        logoUrl,
        printedBy: 'ops@zoyan.example',
        printedDate: '04-DEC-26 2:18PM',
        invoiceNumber: 'INV1800564',
        billToLines: ['Live Bill To LLC', 'Bill To Road 1', 'Dubai, UAE'],
        shipperLines: ['Live Shipper LLC'],
        consigneeLines: ['Live Consignee LLC'],
        jobNumber: 'CCDXBSI18000061',
      });
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const viewport = page.getViewport({ scale: 1 });
      expect(viewport.width).toBeCloseTo(595, 0);
      expect(viewport.height).toBeCloseTo(842, 0);
      const content = await page.getTextContent();
      const items = content.items
        .filter((i): i is { str: string; transform: number[]; width?: number } =>
          Boolean(i && 'str' in i && i.str),
        )
        .map((i) => ({
          str: String(i.str),
          x: Number(i.transform[4] || 0),
          y: Number(i.transform[5] || 0),
          w: Number(i.width || 0),
        }));
      const text = items.map((i) => i.str).join(' ');
      writeFileSync(
        path.join(OUT, 'GEN_TEXT_XY.txt'),
        items
          .slice()
          .sort((a, b) => b.y - a.y || a.x - b.x)
          .map(
            (i) =>
              `${i.y.toFixed(1).padStart(6)} ${i.x.toFixed(1).padStart(6)} | ${i.str}`,
          )
          .join('\n'),
      );

      expect(text).toMatch(/TAX INVOICE/i);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/QuickParcel hub Dubai/i);
      expect(text).toMatch(/Live Bill To LLC/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/ELECTRONIC & WIRE TRANSFER INFORMATION/i);
      expect(text).toMatch(/ops@zoyan\.example/);
      expect(text).toMatch(
        /Telex Released issued in USA: Please note that a local service charge of \$50 applies, in addition to any carrier fees for telex/i,
      );
      expect(text).toMatch(
        /This is a computer generated document and does not require a signature/i,
      );

      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/Powered By\s*:?\s*Fresa/i);
      expect(text).not.toMatch(/AL NABHA/i);
      expect(text).not.toMatch(/Phone\s*:\s*04-233/i);
      expect(text).not.toMatch(/473A-?\s*SAI SHAHI/i);

      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 780,
      );
      expect(letterhead.length).toBeGreaterThanOrEqual(1);
      expect(letterhead[0]!.x).toBeGreaterThan(300);

      const client = items.filter((i) => /^Live Bill To LLC\b/i.test(i.str.trim()));
      expect(client.length).toBeGreaterThanOrEqual(1);
      expect(client[0]!.x).toBeLessThan(200);
      expect(client[0]!.y).toBeGreaterThan(660);

      const printedBy = items.find((i) => /^Printed By/i.test(i.str.trim()));
      expect(printedBy?.y).toBeCloseTo(84.1, 0);

      const disclaimer = items.find((i) =>
        /computer generated document/i.test(i.str),
      );
      expect(disclaimer?.y).toBeCloseTo(99.7, 0);

      const ops = await page.getOperatorList();
      expect(ops.fnArray.includes(85)).toBe(true);

      await doc.destroy();
    },
  );
});
