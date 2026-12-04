import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { getReportBrandingSlots } from './brandingSlots';

const CODE = 'INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA';
const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format13-usa',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('INVOICE_REPORT_FORMAT_13 Standard Invoice USA', () => {
  it('has left letterhead + top-right logo; no BILL TO companyWipes', () => {
    const slots = getReportBrandingSlots(CODE);
    expect(slots?.logo).toBeTruthy();
    expect(slots?.logo?.x).toBeCloseTo(492.6, 0);
    expect(slots?.logo?.y).toBeCloseTo(781.8, 0);
    expect(slots?.company).toBeTruthy();
    expect(slots?.company?.x).toBeCloseTo(16.6, 0);
    expect(slots?.company?.y).toBeCloseTo(807.2, 0);
    expect(slots?.company?.align).toBe('left');
    expect(slots?.company?.width).toBeGreaterThanOrEqual(220);
    expect(slots?.addressLines?.length).toBe(4);
    expect(slots?.addressLines?.[0]?.x).toBeCloseTo(16.6, 0);
    expect(slots?.addressLines?.[0]?.y).toBeCloseTo(786.9, 0);
    expect(slots?.headerBand).toBeTruthy();
    for (const wipe of slots?.companyWipes || []) {
      expect(wipe.y, JSON.stringify(wipe)).toBeGreaterThan(740);
      expect(wipe.x, JSON.stringify(wipe)).toBeLessThan(100);
    }
  });

  it(
    'LIVE Zayan: left letterhead + logo, BILL TO stamped, no Fresa/DUBAI leftovers, no collapse',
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
        printedDate: '04-DEC-26 1:00PM',
        invoiceNumber: 'INV1800564',
        jobNumber: 'CCDXBSI18000061',
        billToLines: ['Live Bill To LLC', 'Bill To Road 1', 'Dubai, UAE'],
      });
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const viewport = page.getViewport({ scale: 1 });
      expect(viewport.width).toBeCloseTo(594, 0);
      expect(viewport.height).toBeCloseTo(841.9, 0);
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

      expect(text).toMatch(/INVOICE/);
      expect(text).toMatch(/BILL TO/i);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/QuickParcel hub Dubai/i);
      expect(text).toMatch(/Live Bill To LLC/);
      expect(text).toMatch(/INV1800564/);
      expect(text).toMatch(/AWB\s*\/\s*HBL\s*\/\s*CONTR/i);
      expect(text).toMatch(/CCDXBSI18000061/);

      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/Powered by Fresa/i);
      expect(text).not.toMatch(/AL NABHA/i);
      expect(text).not.toMatch(/Phone\s*:\s*04-233/i);

      // Company letterhead is LEFT (not under the top-right logo) — once only.
      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 780,
      );
      expect(letterhead.length).toBe(1);
      expect(letterhead[0]!.x).toBeLessThan(100);

      // No bare pin DUBAI crumbs left in the letterhead band.
      const dubaiCrumbs = items.filter(
        (i) => /^DUBAI$/i.test(i.str.trim()) && i.y > 750 && i.x < 100,
      );
      expect(dubaiCrumbs.length).toBe(0);

      // Contact baselines not collapsed under company.
      const contacts = items
        .filter((i) => i.x < 300 && i.y >= 755 && i.y <= 800)
        .sort((a, b) => b.y - a.y);
      if (contacts.length >= 2) {
        for (let i = 0; i + 1 < contacts.length; i += 1) {
          const gap = contacts[i]!.y - contacts[i + 1]!.y;
          if (gap > 0.5) expect(gap).toBeGreaterThanOrEqual(7.5);
        }
      }

      const ops = await page.getOperatorList();
      expect(ops.fnArray.includes(85)).toBe(true);

      await doc.destroy();
    },
  );
});
