import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { getReportBrandingSlots } from './brandingSlots';

const CODE = 'INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA';
const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format6-simple-india',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('INVOICE_REPORT_FORMAT_6 Simple Invoice India', () => {
  it('has letterhead chrome and footer wipe', () => {
    const slots = getReportBrandingSlots(CODE);
    expect(slots?.logo).toBeTruthy();
    expect(slots?.company).toBeTruthy();
    expect(slots?.company?.color?.toLowerCase()).toBe('#0f4d96');
    expect(slots?.company?.y).toBeCloseTo(811.7, 0);
    expect(slots?.addressLines?.length).toBeGreaterThanOrEqual(4);
    expect(slots?.addressLines?.[0]?.width).toBeGreaterThanOrEqual(200);
    expect(slots?.footer?.poweredByWipe).toBeTruthy();
    for (const wipe of slots?.companyWipes || []) {
      expect(wipe.y, JSON.stringify(wipe)).toBeGreaterThan(775);
    }
  });

  it(
    'LIVE Zayan: letterhead stack clear, no collapse, no Fresa identity',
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
        printedDate: '04-DEC-26 11:48AM',
        invoiceNumber: 'MAAINV1900716',
        billToLines: ['Live Bill To LLC', 'Bill To Road 1', 'Dubai, UAE'],
        shipperLines: ['Live Shipper LLC'],
        consigneeLines: ['Live Consignee LLC'],
      });
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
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

      expect(text).toMatch(/TAX INVOICE/i);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/QuickParcel hub Dubai/i);
      expect(text).toMatch(/WEB\s*:\s*www\.zoyan\.example/i);
      expect(text).toMatch(/Beneficiary Name:\s*Zoyan Logistics/i);
      expect(text).toMatch(/Live Bill To LLC/);

      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/Powered by Fresa/i);
      expect(text).not.toMatch(/YOUR COMPANY NAME/i);
      expect(text).not.toMatch(/4G\s*LOGISTICS/i);

      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 780,
      );
      expect(letterhead.length).toBeGreaterThanOrEqual(1);

      // Contact stack must stay on distinct baselines above the TAX INVOICE bar (~775.5).
      const contacts = items.filter(
        (i) =>
          i.y >= 776 &&
          i.y <= 810 &&
          i.x > 300 &&
          /QuickParcel|Dubai|Airport|WEB|zoyan|971/i.test(i.str),
      );
      expect(contacts.length).toBeGreaterThanOrEqual(2);
      for (const run of contacts) {
        expect(run.y, run.str).toBeGreaterThanOrEqual(776);
      }
      // No collapsed single-glyph leftovers from tiny measured slots.
      expect(contacts.some((c) => c.str.trim() === 'Q')).toBe(false);

      const contactYs = [...new Set(contacts.map((c) => Math.round(c.y * 10) / 10))];
      expect(contactYs.length).toBeGreaterThanOrEqual(2);

      await doc.destroy();

      try {
        execFileSync(
          'pdftoppm',
          [
            '-png',
            '-r',
            '120',
            '-singlefile',
            path.join(OUT, 'GENERATED.pdf'),
            path.join(OUT, 'gen'),
          ],
          { stdio: 'ignore' },
        );
      } catch {
        // optional
      }
    },
  );
});
