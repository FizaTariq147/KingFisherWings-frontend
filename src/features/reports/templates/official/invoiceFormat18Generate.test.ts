import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { getReportBrandingSlots } from './brandingSlots';

const CODE = 'INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE';
const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format18-land-freight',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('INVOICE_REPORT_FORMAT_18 Land Freight Transportation', () => {
  it('has Format-3-class letterhead chrome without Bill-To companyWipes', () => {
    const slots = getReportBrandingSlots(CODE);
    expect(slots?.logo).toBeTruthy();
    expect(slots?.logo?.x).toBeCloseTo(27.4, 0);
    expect(slots?.logo?.y).toBeCloseTo(784.6, 0);
    expect(slots?.company).toBeTruthy();
    expect(slots?.company?.align).toBe('right');
    expect(slots?.company?.y).toBeCloseTo(811.7, 0);
    expect(slots?.company?.size).toBeCloseTo(15.8, 0);
    expect(slots?.company?.width).toBeCloseTo(222, 0);
    expect(slots?.company?.color?.toLowerCase()).toBe('#0f4d96');
    expect(slots?.addressLines?.length).toBe(3);
    expect(slots?.addressLines?.[0]?.y).toBeCloseTo(800.4, 0);
    expect(slots?.addressLines?.[2]?.y).toBeCloseTo(782.3, 0);
    for (const wipe of slots?.companyWipes || []) {
      expect(wipe.y, JSON.stringify(wipe)).toBeGreaterThan(770);
    }
  });

  it(
    'LIVE Zayan: logo + right letterhead stack, Bill To stamped, no Fresa/4G leftovers',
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
        printedDate: '04-DEC-26 2:40PM',
        invoiceNumber: 'MAAINV1900716',
        billToLines: ['Live Bill To LLC', 'Bill To Road 1', 'Chennai, India'],
        jobNumber: 'CEXP190148',
      });
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const viewport = page.getViewport({ scale: 1 });
      expect(viewport.width).toBeCloseTo(594, 0);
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

      expect(text).toMatch(/VAT\/\s*TAX INVOICE/i);
      expect(text).toMatch(/LAND FREIGHT\/\s*TRANSPORTATION/i);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/QuickParcel hub Dubai/i);
      expect(text).toMatch(/\+971541266616|ops@zoyan\.example/i);
      expect(text).toMatch(/Live Bill To LLC/);
      expect(text).toMatch(/BILL TO/i);
      expect(text).toMatch(/MAAINV1900716/);
      expect(text).toMatch(/Beneficiary Name:\s*Zoyan Logistics/i);

      expect(text).not.toMatch(/LAND_FREIGHT__TRANSPORTATION/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/Powered by Fresa/i);
      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/DBS CENTRE/i);
      expect(text).not.toMatch(/NUNGAMBAKKAM/i);
      expect(text).not.toMatch(/YOUR COMPANY NAME/i);
      expect(text).not.toMatch(/GSTNO987/i);

      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 790,
      );
      expect(letterhead.length).toBeGreaterThanOrEqual(1);
      expect(letterhead[0]!.x).toBeGreaterThan(300);

      const contacts = items
        .filter((i) => i.x >= 350 && i.y >= 780 && i.y <= 805)
        .sort((a, b) => b.y - a.y);
      expect(contacts.length).toBeGreaterThanOrEqual(2);
      for (let i = 0; i + 1 < contacts.length; i += 1) {
        const gap = contacts[i]!.y - contacts[i + 1]!.y;
        if (gap > 0.5) expect(gap).toBeGreaterThanOrEqual(7.5);
      }
      // Header padding: last contact stays on pin WEB baseline above VAT @760.3.
      const lastContact = contacts[contacts.length - 1]!;
      expect(lastContact.y).toBeGreaterThanOrEqual(782);

      const billTo = items.filter((i) => /^Live Bill To LLC$/i.test(i.str.trim()));
      expect(billTo.length).toBe(1);
      expect(billTo[0]!.x).toBeLessThan(120);
      expect(billTo[0]!.y).toBeGreaterThan(650);
      // Customer Ref. must keep pin REFE value — not a second Bill To stamp.
      expect(
        items.some((i) => /^Live Bill To LLC$/i.test(i.str.trim()) && i.y < 640),
      ).toBe(false);

      const invoiceNo = items.find(
        (i) => /^MAAINV1900716$/i.test(i.str.trim()) && i.y > 670 && i.y < 690,
      );
      expect(invoiceNo?.x).toBeGreaterThan(450);

      const ops = await page.getOperatorList();
      expect(ops.fnArray.includes(85)).toBe(true);

      await doc.destroy();
    },
  );
});
