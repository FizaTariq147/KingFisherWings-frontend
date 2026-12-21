import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';

const CODE = 'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA';

type TextItem = { str: string; x: number; y: number; w: number; size: number };

async function extractItems(blob: Blob): Promise<TextItem[]> {
  const doc = await getDocument({
    data: new Uint8Array(await blob.arrayBuffer()),
  }).promise;
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  const items = content.items
    .filter((i): i is { str: string; transform: number[]; width?: number } => 'str' in i && 'transform' in i)
    .map((i) => ({
      str: i.str,
      x: i.transform[4] ?? 0,
      y: i.transform[5] ?? 0,
      w: i.width ?? 0,
      size: Math.hypot(i.transform[0] ?? 0, i.transform[1] ?? 0),
    }));
  await doc.destroy();
  return items;
}

describe('INVOICE_REPORT_FORMAT_1 Tax Invoice India overlap', () => {
  it(
    'keeps letterhead company / address / email clear of TAX INVOICE title',
    { timeout: 60000 },
    async () => {
      const logoBytes = readFileSync('public/kingfisher-logo.png');
      const logoUrl = `data:image/png;base64,${logoBytes.toString('base64')}`;
      const result = await generateOfficialMeasuredPdf(CODE, {
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub Dubai Airport Free Zone, Abu Dhabi, AE',
        companyPhone: '+971541266610',
        companyEmail: 'ops@zoyan.example',
        logoUrl,
        printedBy: 'ops@zoyan.example',
        entityBound: true,
        invoiceNumber: 'INV-1',
        billToLines: ['LIVE BILLTO'],
        shipperLines: ['LIVE SHIPPER'],
        consigneeLines: ['LIVE CONSIGNEE'],
      });
      mkdirSync('tools/tmp-invoice-f1', { recursive: true });
      writeFileSync(
        'tools/tmp-invoice-f1/letterhead.pdf',
        Buffer.from(await result.blob.arrayBuffer()),
      );
      const items = await extractItems(result.blob);
      const text = items.map((i) => i.str).join(' ');
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/TAX INVOICE/i);
      expect(text).toMatch(/Invoice No\.\/Date/i);
      expect(text).not.toMatch(/TAX INVOICE\s*-\s*INV-1/i);
      expect(text).toMatch(/QuickParcel/i);
      expect(text).toMatch(/\+971541266610/);
      expect(text).toMatch(/ops@zoyan\.example/);
      // Stray letterhead TAX INVOICE (@ y≈820) must not survive beside company.
      const letterheadTax = items.filter(
        (i) => /^TAX INVOICE$/i.test(i.str.trim()) && i.y > 800,
      );
      expect(letterheadTax.length).toBe(0);
      // Blue-bar title remains.
      const barTax = items.filter(
        (i) => /^TAX INVOICE$/i.test(i.str.trim()) && i.y > 740 && i.y < 780,
      );
      expect(barTax.length).toBeGreaterThan(0);
      // Hub / phone / email on three distinct pin baselines above letterhead rule (~780.4).
      const contact = items.filter(
        (i) =>
          i.y > 780.4 &&
          i.y < 810 &&
          i.x > 300 &&
          /QuickParcel|ops@zoyan|\+971541266610/i.test(i.str),
      );
      expect(contact.length).toBeGreaterThanOrEqual(3);
      const ys = [...new Set(contact.map((c) => Math.round(c.y * 10) / 10))];
      expect(ys.length).toBeGreaterThanOrEqual(3);
      expect(Math.min(...contact.map((c) => c.y))).toBeGreaterThan(780.4);
      // Company name once in the letterhead band (no double stamp).
      const companyHits = items.filter(
        (i) => /Zoyan Logistics/i.test(i.str) && i.y > 800,
      );
      expect(companyHits.length).toBe(1);
      // Pin company size ≈15.8.
      expect(companyHits[0]!.size).toBeGreaterThan(14.5);
    },
  );

  it(
    'keeps long live address/email on distinct letterhead baselines without overlap',
    { timeout: 60000 },
    async () => {
      const logoBytes = readFileSync('public/kingfisher-logo.png');
      const logoUrl = `data:image/png;base64,${logoBytes.toString('base64')}`;
      const longEmail = 'oliviacontentmarketing@gmail.com';
      const longAddress =
        'QuickParcel hub Dubai Airport Free Zone, Abu Dhabi, United Arab Emirates, AE';
      const result = await generateOfficialMeasuredPdf(CODE, {
        companyName: 'Zoyan Logistics',
        companyAddress: longAddress,
        companyPhone: '+971541266610',
        companyEmail: longEmail,
        logoUrl,
        printedBy: longEmail,
        entityBound: true,
        invoiceNumber: 'INV-CAT / 28-JAN-19 (CREATED)',
        jobNumber: 'JOB-CAT / 28-JAN-19',
        billToLines: [
          'Hafsa Anwaar',
          'QuickParcel hub Dubai Airport Free Zone, Abu Dhabi, AE',
          'Phone : +971541266610',
        ],
        shipperLines: ['Hafsa Anwaar'],
        consigneeLines: [
          'Hafsa Anwaar',
          'QuickParcel hub Dubai Airport Free Zone, Abu Dhabi, AE',
        ],
      });
      mkdirSync('tools/tmp-invoice-f1', { recursive: true });
      writeFileSync(
        'tools/tmp-invoice-f1/catalogue-like.pdf',
        Buffer.from(await result.blob.arrayBuffer()),
      );
      const items = await extractItems(result.blob);
      const text = items.map((i) => i.str).join(' ');
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/QuickParcel/i);
      expect(text).toMatch(/\+971541266610/);
      expect(text).toMatch(/oliviacontentmarketing/i);
      // No Fresa sample letterhead leftovers.
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies\.com/i);
      expect(text).not.toMatch(/Chennai-\s*600/i);

      const contact = items.filter(
        (i) =>
          i.str.trim().length > 0 &&
          i.y > 780.4 &&
          i.y < 810 &&
          i.x > 340 &&
          /QuickParcel|\+971541266610|oliviacontentmarketing/i.test(i.str),
      );
      expect(contact.length).toBeGreaterThanOrEqual(3);

      // Three distinct baselines — no shared Y for hub/phone/email.
      const baselined = contact.map((c) => ({
        ...c,
        yKey: Math.round(c.y * 2) / 2,
      }));
      const byY = new Map<number, TextItem[]>();
      for (const c of baselined) {
        const list = byY.get(c.yKey) || [];
        list.push(c);
        byY.set(c.yKey, list);
      }
      expect(byY.size).toBeGreaterThanOrEqual(3);

      const sortedYs = [...byY.keys()].sort((a, b) => b - a);
      for (let i = 1; i < sortedYs.length; i += 1) {
        const gap = sortedYs[i - 1]! - sortedYs[i]!;
        expect(gap, `gap ${sortedYs[i - 1]}→${sortedYs[i]}`).toBeGreaterThanOrEqual(8.5);
      }
      expect(Math.min(...sortedYs)).toBeGreaterThan(780.4);

      // Glyph boxes must not vertically overlap (size + baseline).
      const runs = contact.map((c) => ({
        top: c.y + c.size,
        bottom: c.y,
        str: c.str,
      }));
      for (let i = 0; i < runs.length; i += 1) {
        for (let j = i + 1; j < runs.length; j += 1) {
          const a = runs[i]!;
          const b = runs[j]!;
          const overlap = Math.min(a.top, b.top) - Math.max(a.bottom, b.bottom);
          expect(overlap, `${a.str} vs ${b.str}`).toBeLessThanOrEqual(0.5);
        }
      }

      // Hub is single-line clip — must not dump "United Arab Emirates" into stack.
      const hub = contact.find((c) => /QuickParcel/i.test(c.str));
      expect(hub).toBeTruthy();
      expect(hub!.str).not.toMatch(/United Arab Emirates/i);
      expect(hub!.w).toBeLessThan(230);
    },
  );

  it(
    'wraps Bill To / Consignee so they do not cross into Invoice No / Job No',
    { timeout: 60000 },
    async () => {
      const logoBytes = readFileSync('public/kingfisher-logo.png');
      const logoUrl = `data:image/png;base64,${logoBytes.toString('base64')}`;
      const result = await generateOfficialMeasuredPdf(CODE, {
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub Dubai Airport Free Zone',
        companyEmail: 'ops@zoyan.example',
        logoUrl,
        printedBy: 'ops@zoyan.example',
        entityBound: true,
        invoiceNumber: 'MAAINV1900717 / 28-JAN-19 (CREATED)',
        jobNumber: 'CEXP190148 / 28-JAN-19',
        billToLines: [
          '4G LOGISTICS INDIA PVT LTD',
          '10, DBS CENTRE, NUNGAMBAKKAM HIGH ROAD, NUNGAMBAKKAM, CHENNAI, TAMILNADU, INDIA, 600084',
        ],
        shipperLines: ['4G LOGISTICS INDIA PVT LTD'],
        consigneeLines: [
          'AL NASER TRADING COMPANY LLC',
          '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE ROUND ABOUT AL NABHA SHARJAH',
        ],
      });

      mkdirSync('tools/tmp-invoice-f1', { recursive: true });
      const pdfPath = 'tools/tmp-invoice-f1/overlap.pdf';
      writeFileSync(pdfPath, Buffer.from(await result.blob.arrayBuffer()));

      const items = await extractItems(result.blob);

      // Bill To values must stay left of Invoice No label (~301.5).
      const billToHits = items.filter(
        (i) =>
          i.y > 700 &&
          i.y < 760 &&
          i.x > 120 &&
          i.x < 300 &&
          /4G LOGISTICS|DBS CENTRE|NUNGAMBAKKAM|CHENNAI|TAMILNADU/i.test(i.str),
      );
      expect(billToHits.length).toBeGreaterThan(0);
      for (const hit of billToHits) {
        expect(hit.x, hit.str).toBeLessThan(300);
        // Single-glyph runs are fine; long runs must not start left and extend past mid.
        if (hit.str.length > 40) {
          expect(hit.str.length, hit.str).toBeLessThan(48);
        }
      }

      // Consignee must not sit on Job No column (x≈301+).
      const consigneeHits = items.filter(
        (i) =>
          Math.abs(i.y - 675.5) < 8 &&
          /AL NASER|MAKTHOOM|SHARJAH/i.test(i.str),
      );
      expect(consigneeHits.length).toBeGreaterThan(0);
      for (const hit of consigneeHits) {
        expect(hit.x, hit.str).toBeLessThan(300);
      }

      // Bill To must stay above Due Date row (~685.7).
      for (const hit of billToHits) {
        expect(hit.y, hit.str).toBeGreaterThan(688);
      }

      const text = items.map((i) => i.str).join(' ');
      expect(text).toMatch(/MAAINV1900717/);
      expect(text).toMatch(/CEXP190148/);
      expect(text).toMatch(/Zoyan Logistics/);
      // Pin narration sample must not survive on the ETA row when bound.
      expect(text).not.toMatch(/MBL NO\.\s*MBLC9878909999/i);
    },
  );
});
