import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { getReportBrandingSlots } from './brandingSlots';

const CODE = 'PURCHASE_INVOICE_REPORT_FORMAT_1';
const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/purchase-invoice-format1',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('PURCHASE_INVOICE_REPORT_FORMAT_1', () => {
  it('has Format-14-class letterhead chrome above PURCHASE INVOICE title', () => {
    const slots = getReportBrandingSlots(CODE);
    expect(slots?.logo).toBeTruthy();
    expect(slots?.logo?.x).toBeCloseTo(28, 0);
    expect(slots?.logo?.y).toBeCloseTo(770, 0);
    expect(slots?.company).toBeTruthy();
    expect(slots?.company?.align).toBe('right');
    expect(slots?.company?.y).toBeCloseTo(804, 0);
    expect(slots?.company?.size).toBeCloseTo(12, 0);
    expect(slots?.company?.width).toBeCloseTo(220, 0);
    expect(slots?.company?.color?.toLowerCase()).toBe('#0f4d96');
    expect(slots?.addressLines?.length).toBe(4);
    expect(slots?.addressLines?.[0]?.y).toBeCloseTo(792, 0);
    expect(slots?.addressLines?.[3]?.y).toBeCloseTo(759, 0);
    expect(slots?.addressLines?.[0]?.width).toBeGreaterThanOrEqual(200);
    expect(slots?.footer?.poweredByWipe).toBeTruthy();
    for (const wipe of slots?.companyWipes || []) {
      expect(wipe.y, JSON.stringify(wipe)).toBeGreaterThan(750);
      expect(wipe.x, JSON.stringify(wipe)).toBeGreaterThan(300);
    }
  });

  it(
    'LIVE Zayan: logo + letterhead, PURCHASE INVOICE title, no Fresa/collapse',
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
        printedDate: '04-DEC-26 3:15PM',
        invoiceNumber: 'MAAPI1900248',
        billToLines: ['Live Client LLC', 'Client Road 1', 'Chennai, India'],
        jobNumber: 'CEXP190148',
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

      expect(text).toMatch(/PURCHASE INVOICE/i);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/QuickParcel hub Dubai/i);
      expect(text).toMatch(/\+971541266616/);
      expect(text).toMatch(/ops@zoyan\.example/i);
      expect(text).toMatch(/PI No/i);
      expect(text).toMatch(/MAAPI1900248|Live Client LLC/);

      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/Powered by Fresa|Powered By\s*:\s*Fresa/i);
      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/PROFORMA INVOICE/i);

      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 790,
      );
      expect(letterhead.length).toBeGreaterThanOrEqual(1);
      expect(letterhead[0]!.x).toBeGreaterThan(300);

      const contacts = items
        .filter((i) => i.x >= 300 && i.y >= 755 && i.y <= 800)
        .sort((a, b) => b.y - a.y);
      expect(contacts.length).toBeGreaterThanOrEqual(2);
      for (let i = 0; i + 1 < contacts.length; i += 1) {
        const gap = contacts[i]!.y - contacts[i + 1]!.y;
        if (gap > 0.5) expect(gap).toBeGreaterThanOrEqual(7.5);
      }
      const lastContact = contacts[contacts.length - 1]!;
      expect(lastContact.y).toBeGreaterThanOrEqual(759);

      const title = items.find(
        (i) => /^PURCHASE INVOICE$/i.test(i.str.trim()) && i.y > 720 && i.y < 750,
      );
      expect(title).toBeTruthy();
      expect(title!.y).toBeLessThan(lastContact.y);

      const ops = await page.getOperatorList();
      expect(ops.fnArray.includes(85)).toBe(true);

      await doc.destroy();
    },
  );
});
