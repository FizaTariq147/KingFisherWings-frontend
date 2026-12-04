import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { getReportBrandingSlots } from './brandingSlots';

const CODE = 'INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE';
const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format21-warehouse',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('INVOICE_REPORT_FORMAT_21 Warehouse Invoice', () => {
  it('has Format-3-family letterhead chrome without Client samples in companyWipes', () => {
    const slots = getReportBrandingSlots(CODE);
    expect(slots?.logo).toBeTruthy();
    expect(slots?.logo?.x).toBeCloseTo(27.4, 0);
    expect(slots?.company).toBeTruthy();
    expect(slots?.company?.align).toBe('right');
    expect(slots?.company?.y).toBeCloseTo(811.7, 0);
    expect(slots?.company?.size).toBeCloseTo(15.8, 0);
    expect(slots?.company?.width).toBeCloseTo(257, 0);
    expect(slots?.company?.color?.toLowerCase()).toBe('#0f4d96');
    expect(slots?.addressLines?.length).toBe(5);
    expect(slots?.addressLines?.[0]?.y).toBeCloseTo(800.4, 0);
    expect(slots?.addressLines?.[4]?.y).toBeCloseTo(764.3, 0);
    expect(slots?.addressLines?.[0]?.width).toBeGreaterThanOrEqual(200);
    expect(slots?.footer?.poweredByWipe).toBeTruthy();
    expect(slots?.footer?.printedByLabel).toBeFalsy();
    for (const wipe of slots?.companyWipes || []) {
      expect(wipe.y, JSON.stringify(wipe)).toBeGreaterThan(750);
      expect(wipe.x, JSON.stringify(wipe)).toBeGreaterThan(300);
    }
  });

  it(
    'LIVE Zayan: logo + 5-line letterhead, Client/bank live, no Fresa/top chrome/collapse',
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
        printedDate: '04-DEC-26 3:10PM',
        invoiceNumber: 'INV1800564',
        billToLines: ['Live Client LLC', 'Client Road 1', 'Dubai, UAE'],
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

      expect(text).toMatch(/INVOICE/i);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/QuickParcel hub Dubai/i);
      expect(text).toMatch(/\+971541266616/);
      expect(text).toMatch(/ops@zoyan\.example|www\.zoyan\.example/i);
      expect(text).toMatch(/Live Client LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/INV1800564/);
      expect(text).toMatch(/ACCOUNT/i);

      expect(text).not.toMatch(/Standard\s*Invoice-/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/Powered by Fresa/i);
      expect(text).not.toMatch(/473A|SAI SHAHI/i);
      expect(text).not.toMatch(/AL NABHA/i);

      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 790,
      );
      expect(letterhead.length).toBeGreaterThanOrEqual(1);
      expect(letterhead[0]!.x).toBeGreaterThan(300);

      const contacts = items
        .filter((i) => i.x >= 300 && i.y >= 760 && i.y <= 805)
        .sort((a, b) => b.y - a.y);
      expect(contacts.length).toBeGreaterThanOrEqual(3);
      for (let i = 0; i + 1 < contacts.length; i += 1) {
        const gap = contacts[i]!.y - contacts[i + 1]!.y;
        if (gap > 0.5) expect(gap).toBeGreaterThanOrEqual(7.5);
      }
      const lastContact = contacts[contacts.length - 1]!;
      expect(lastContact.y).toBeGreaterThanOrEqual(764);

      const invoiceTitle = items.find(
        (i) => /INVOICE/i.test(i.str) && i.y > 720 && i.y < 745,
      );
      expect(invoiceTitle).toBeTruthy();

      const client = items.find(
        (i) =>
          /^Live Client LLC$/i.test(i.str.trim()) && i.y > 680 && i.y < 720,
      );
      expect(client?.x).toBeGreaterThan(100);
      expect(client?.x).toBeLessThan(250);

      const bankOrg = items.find(
        (i) =>
          /Zoyan Logistics/i.test(i.str) && i.y > 380 && i.y < 410 && i.x < 150,
      );
      expect(bankOrg).toBeTruthy();

      const ops = await page.getOperatorList();
      expect(ops.fnArray.includes(85)).toBe(true);

      await doc.destroy();
    },
  );
});
