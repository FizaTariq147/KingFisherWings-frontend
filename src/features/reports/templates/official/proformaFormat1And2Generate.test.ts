import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { getReportBrandingSlots } from './brandingSlots';

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const CASES = [
  {
    code: 'PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES',
    out: 'reports/qa/fresa-multi-format/proforma-format1-all-charges',
    footerY: 236.8,
    hasUserStrip: true,
  },
  {
    code: 'PROFORMA_INVOICE_REPORT_FORMAT_2_PROFORMA_INVOICE_ALL_CHARGES',
    out: 'reports/qa/fresa-multi-format/proforma-format2-all-charges',
    footerY: 416.0 as number | null,
    hasUserStrip: true,
  },
] as const;

describe.each(CASES)('$code', ({ code, out, footerY, hasUserStrip }) => {
  const OUT = path.resolve(process.cwd(), out);

  it('has Format-1-family letterhead without Bill To wipes / tiny crumbs', () => {
    const slots = getReportBrandingSlots(code);
    expect(slots?.logo).toBeTruthy();
    expect(slots?.company).toBeTruthy();
    expect(slots?.company?.align).toBe('right');
    expect(slots?.company?.y).toBeCloseTo(811.7, 0);
    expect(slots?.company?.size).toBeCloseTo(15.8, 0);
    expect(slots?.company?.width).toBeCloseTo(222, 0);
    expect(slots?.addressLines?.length).toBe(3);
    expect(slots?.addressLines?.[0]?.y).toBeCloseTo(800.4, 0);
    expect(slots?.addressLines?.[2]?.y).toBeCloseTo(782.3, 0);
    expect(slots?.addressLines?.[0]?.width).toBeGreaterThanOrEqual(200);
    for (const wipe of slots?.companyWipes || []) {
      expect(wipe.y, JSON.stringify(wipe)).toBeGreaterThan(770);
      expect(wipe.x, JSON.stringify(wipe)).toBeGreaterThan(300);
    }
    if (hasUserStrip && footerY != null) {
      expect(slots?.footer?.printedByLabel?.y).toBeCloseTo(footerY, 0);
      expect(slots?.footer?.printedByLabel?.color?.toLowerCase()).toBe('#ffffff');
    } else {
      expect(slots?.footer?.printedByLabel).toBeFalsy();
      expect(slots?.footer?.printedByValue).toBeFalsy();
    }
  });

  it(
    'LIVE Zayan: logo + letterhead, no Q-clip / overlap / Fresa / top chrome',
    { timeout: 120000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const logoBytes = existsSync('public/kingfisher-logo.png')
        ? readFileSync('public/kingfisher-logo.png')
        : null;
      const logoUrl = logoBytes
        ? `data:image/png;base64,${logoBytes.toString('base64')}`
        : TINY_PNG;

      const result = await generateOfficialMeasuredPdf(code, {
        entityBound: true,
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub Dubai, Dubai Airport Free Zone, Dubai, UAE',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        logoUrl,
        printedBy: 'ops@zoyan.example',
        printedDate: '04-DEC-26 3:40PM',
        invoiceNumber: 'CSI190007',
        billToLines: ['Live Bill To LLC', 'Bill To Road 1', 'Chennai, India'],
        shipperLines: ['Live Shipper LLC'],
        consigneeLines: ['Live Consignee LLC'],
        jobNumber: 'CSI190007',
      });
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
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

      expect(text).toMatch(/PROFORMA INVOICE/i);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/QuickParcel hub Dubai/i);
      expect(text).toMatch(/\+971541266616/);
      expect(text).toMatch(/ops@zoyan\.example/i);
      expect(text).toMatch(/Live Bill To LLC/);

      expect(text).not.toMatch(/(^|\s)Q(\s|$)/);
      expect(text).not.toMatch(/Proforma\s*Invoice-/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/Powered by Fresa|Powered By\s*:\s*Fresa/i);
      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/Chennai-\s*600\s*100/i);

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
      const lastContact = contacts[contacts.length - 1]!;
      expect(lastContact.y).toBeGreaterThanOrEqual(782);

      const title = items.find(
        (i) => /PROFORMA INVOICE/i.test(i.str) && i.y > 740 && i.y < 770,
      );
      expect(title).toBeTruthy();
      expect(title!.y).toBeLessThan(lastContact.y);

      if (hasUserStrip && footerY != null) {
        const footerBy = items.find(
          (i) => /Printed By/i.test(i.str) && Math.abs(i.y - footerY) < 2,
        );
        expect(footerBy).toBeTruthy();
        expect(items.some((i) => /Printed By/i.test(i.str) && i.y < 40)).toBe(
          false,
        );
      } else {
        expect(items.some((i) => /Printed By/i.test(i.str))).toBe(false);
      }

      const ops = await page.getOperatorList();
      expect(ops.fnArray.includes(85)).toBe(true);

      await doc.destroy();
    },
  );
});
