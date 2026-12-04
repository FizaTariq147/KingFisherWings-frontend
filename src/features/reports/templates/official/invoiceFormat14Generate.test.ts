import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { getReportBrandingSlots } from './brandingSlots';

const CODE = 'INVOICE_REPORT_FORMAT_14_INVOICE';
const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format14-invoice',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('INVOICE_REPORT_FORMAT_14 Invoice', () => {
  it('has left logo + right letterhead; no party-cell companyWipes', () => {
    const slots = getReportBrandingSlots(CODE);
    expect(slots?.logo).toBeTruthy();
    expect(slots?.logo?.x).toBeCloseTo(28, 0);
    expect(slots?.logo?.y).toBeCloseTo(770, 0);
    expect(slots?.company).toBeTruthy();
    expect(slots?.company?.align).toBe('right');
    expect(slots?.company?.y).toBeCloseTo(804, 0);
    expect(slots?.company?.width).toBeCloseTo(220, 0);
    expect(slots?.company?.color?.toLowerCase()).toBe('#0f4d96');
    expect(slots?.addressLines?.length).toBe(5);
    expect(slots?.addressLines?.[0]?.y).toBeCloseTo(793, 0);
    expect(slots?.addressLines?.[4]?.y).toBeCloseTo(753, 0);
    expect(slots?.signatureBy?.x).toBeCloseTo(429.6, 0);
    expect(slots?.headerBand).toBeTruthy();
    for (const wipe of slots?.companyWipes || []) {
      expect(wipe.y, JSON.stringify(wipe)).toBeGreaterThan(740);
    }
  });

  it(
    'LIVE Zayan: right letterhead + logo, left bill-to, For org, no Fresa/DBS leftovers',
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
        invoiceNumber: 'MAAINV1900716',
        billToLines: ['Live Bill To LLC', 'Bill To Road 1', 'Chennai, India'],
        shipperLines: ['Live Shipper LLC', 'Shipper Road'],
        consigneeLines: ['Live Consignee LLC'],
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

      expect(text).toMatch(/INVOICE MAAINV1900716/);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/QuickParcel hub Dubai/i);
      expect(text).toMatch(/Live Bill To LLC/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/CEXP190148/);
      expect(text).toMatch(/CUSTOMER ID/i);
      expect(text).toMatch(/SHIPMENT/);
      expect(text).toMatch(/INVOICE DATE/i);
      expect(text).toMatch(/28-JAN-19/);
      expect(text).toMatch(/\bCASH\b/);
      expect(text).toMatch(/Page 1 of 1/);
      expect(text).toMatch(/www\.zoyan\.example/i);
      expect(text).toMatch(/For Zoyan Logistics/);
      expect(text).toMatch(/favouring\s*"?Zoyan Logistics"?/i);
      expect(text).toMatch(/governed under Zoyan Logistics/i);

      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/Powered by Fresa/i);
      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/4GLOGIST001/i);
      expect(text).not.toMatch(/B\/EXP\/19\/0251/i);
      expect(text).not.toMatch(/DBS CENTRE/i);
      expect(text).not.toMatch(/NUNGAMBAKKAM/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/GSTNO987/i);

      // Letterhead company is RIGHT of logo.
      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 780,
      );
      expect(letterhead.length).toBeGreaterThanOrEqual(1);
      expect(letterhead[0]!.x).toBeGreaterThan(300);

      // Bill To lives in the left customer block, not CUSTOMER ID value cell.
      const billTo = items.filter((i) => /^Live Bill To LLC$/i.test(i.str.trim()));
      expect(billTo.length).toBeGreaterThanOrEqual(1);
      expect(billTo[0]!.x).toBeLessThan(100);
      expect(billTo[0]!.y).toBeGreaterThan(680);

      // Title-bar Page 1 of 1 (not only footer).
      const titlePage = items.filter(
        (i) => /^Page 1 of 1$/i.test(i.str.trim()) && i.y > 700,
      );
      expect(titlePage.length).toBeGreaterThanOrEqual(1);

      // Disclaimer sits above Printed By; footer wipe must not clip it.
      expect(text).toMatch(
        /This is a computer generated document and does not require a signature/i,
      );
      const disclaimer = items.find((i) =>
        /computer generated document/i.test(i.str),
      );
      expect(disclaimer?.y).toBeCloseTo(31.6, 0);
      expect(disclaimer?.x).toBeCloseTo(175.9, 0);

      // Meta-grid values stay in the right column (not wiped by letterhead skip).
      const invoiceDate = items.find(
        (i) => /^28-JAN-19$/i.test(i.str.trim()) && i.y > 698 && i.y < 710,
      );
      expect(invoiceDate?.x).toBeGreaterThan(380);

      // Contact baselines not collapsed under company.
      const contacts = items
        .filter((i) => i.x >= 350 && i.y >= 755 && i.y <= 800)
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
