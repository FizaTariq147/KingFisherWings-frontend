import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { getReportBrandingSlots } from './brandingSlots';

const CODE = 'INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED';
const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format12-preprinted',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('INVOICE_REPORT_FORMAT_12 Standard Invoice Preprinted', () => {
  it('has letterhead chrome without party-cell companyWipes', () => {
    const slots = getReportBrandingSlots(CODE);
    expect(slots?.logo).toBeTruthy();
    expect(slots?.logo?.x).toBeCloseTo(24, 0);
    expect(slots?.logo?.y).toBeCloseTo(737, 0);
    expect(slots?.company).toBeTruthy();
    expect(slots?.company?.y).toBeCloseTo(771, 0);
    expect(slots?.company?.width).toBeCloseTo(220, 0);
    expect(slots?.company?.color?.toLowerCase()).toBe('#0f4d96');
    expect(slots?.addressLines?.length).toBe(5);
    expect(slots?.addressLines?.[0]?.y).toBeCloseTo(758, 0);
    expect(slots?.addressLines?.[4]?.y).toBeCloseTo(714, 0);
    expect(slots?.headerBand).toBeTruthy();
    for (const wipe of slots?.companyWipes || []) {
      expect(wipe.y, JSON.stringify(wipe)).toBeGreaterThan(700);
    }
  });

  it(
    'LIVE Zayan: letterhead + logo + bank left clear of SWIFT, party stamped, no Fresa',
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
        printedDate: '04-DEC-26 12:55PM',
        invoiceNumber: 'INV1800564',
        billToLines: ['Live Bill To LLC', 'Bill To Road 1', 'Dubai, UAE'],
      });
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      expect(page.rotate).toBe(0);
      const viewport = page.getViewport({ scale: 1 });
      expect(viewport.width).toBeCloseTo(615, 0);
      expect(viewport.height).toBeCloseTo(793, 0);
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

      expect(text).toMatch(/Invoice No/);
      expect(text).toMatch(/ELECTRONIC & WIRE TRANSFER INFORMATION/);
      expect(text).toMatch(/SWIFT ID/);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/QuickParcel hub Dubai/i);
      expect(text).toMatch(/Live Bill To LLC/);
      expect(text).toMatch(/\+971541266616|ops@zoyan\.example|WEB\s*:\s*www\.zoyan\.example/i);

      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/473A-?\s*SAI SHAHI/i);
      expect(text).not.toMatch(/AL NABHA/i);
      expect(text).not.toMatch(/Phone\s*:\s*04-233/i);

      // Bank left must stay clear of SWIFT column (x≥180).
      const bankLeft = items.filter(
        (i) =>
          i.x < 175 &&
          i.y >= 70 &&
          i.y <= 125 &&
          /Zoyan|QuickParcel|Dubai|Logistics|hub|Airport|Free Zone/i.test(i.str),
      );
      expect(bankLeft.length).toBeGreaterThanOrEqual(1);
      for (const run of bankLeft) {
        expect(run.x + run.w, run.str).toBeLessThan(178);
      }

      // Letterhead company in top-right band.
      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 740,
      );
      expect(letterhead.length).toBeGreaterThanOrEqual(1);

      // Contact baselines not collapsed.
      const contacts = items
        .filter((i) => i.x >= 350 && i.y >= 710 && i.y <= 770)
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
