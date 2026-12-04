import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PNG } from 'pngjs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { getReportBrandingSlots } from './brandingSlots';

const CODE = 'INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA';

describe('Format-2 Tax Invoice India letterhead/footer', () => {
  it('keeps logo inside the tall letterhead strip clear of the outer frame', () => {
    const slots = getReportBrandingSlots(CODE);
    expect(slots?.headerBand).toBeTruthy();
    expect(slots?.logo).toBeTruthy();
    expect(slots?.company?.x).toBeLessThan(
      (slots!.headerBand!.x || 0) + (slots!.headerBand!.width || 0) + 8,
    );
    const band = slots!.headerBand!;
    const logo = slots!.logo!;
    // Tall strip: logo must sit inside the band (X = landscape vertical).
    expect(logo.x).toBeGreaterThanOrEqual(band.x);
    expect(logo.x + (logo.height || 0)).toBeLessThanOrEqual(band.x + band.width + 2);
    // Origin leaves room for rotate-90 footprint toward outer left (pin ≈20).
    expect(logo.x).toBeGreaterThanOrEqual(20 + (logo.height || 26) + 2);
    // Company sits further into the strip than the logo (visually below).
    expect(slots!.company!.x).toBeGreaterThan(logo.x);
  });

  it(
    'keeps rotated letterhead chrome in the header strip, paints logo, and restrokes outer frame',
    { timeout: 90000 },
    async () => {
      const logoBytes = readFileSync('public/kingfisher-logo.png');
      const logoUrl = `data:image/png;base64,${logoBytes.toString('base64')}`;
      const result = await generateOfficialMeasuredPdf(CODE, {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai, UAE',
        companyPhone: '+971 50 000 0000',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.example.com',
        logoUrl,
        printedBy: 'ops@zoyan.example',
        invoiceNumber: 'MAAINV1900717',
      });
      expect(result.blob.size).toBeGreaterThan(8000);
      mkdirSync('tools/tmp-f2-out', { recursive: true });
      const pdfBytes = Buffer.from(await result.blob.arrayBuffer());
      const pdfPath = 'tools/tmp-f2-out/format2.pdf';
      writeFileSync(pdfPath, pdfBytes);

      const doc = await getDocument({ data: new Uint8Array(pdfBytes) }).promise;
      const page = await doc.getPage(1);
      expect(page.rotate).toBe(90);
      const ops = await page.getOperatorList();
      // pdfjs OPS.paintImageXObject === 85
      const imageOps = ops.fnArray.filter((fn) => fn === 85).length;
      expect(imageOps).toBeGreaterThanOrEqual(1);

      const content = await page.getTextContent();
      const items = content.items
        .filter((i): i is { str: string; transform: number[]; width?: number } =>
          'str' in i && 'transform' in i,
        )
        .map((i) => ({
          str: i.str,
          x: i.transform[4] ?? 0,
          y: i.transform[5] ?? 0,
          w: Number(i.width || 0),
        }));
      const companyHits = items.filter((i) => /^Zoyan Logistics$/i.test(i.str.trim()));
      expect(companyHits.length).toBeGreaterThanOrEqual(1);
      expect(companyHits.every((h) => h.x < 90)).toBe(true);
      const letterheadBaselines = new Set(
        companyHits.filter((h) => h.x < 90).map((h) => `${Math.round(h.x)}:${Math.round(h.y)}`),
      );
      expect(letterheadBaselines.size).toBe(1);

      const text = items.map((i) => i.str).join(' ');
      expect(text).toMatch(/TAX INVOICE/);
      expect(text).toMatch(/Amount \/ Qty/);
      expect(text).toMatch(/Ex\.Rate/);
      expect(text).toMatch(/FCY Amount/);
      expect(text).toMatch(/SGST %/);
      expect(text).toMatch(/Total Amount \(INR\)/);
      expect(text).toMatch(/Volume \(CBM\)/);
      expect(text).toMatch(/Bank Details/);
      expect(text).toMatch(/Beneficiary Name:\s*Zoyan Logistics/);
      // Letterhead overlap must not swallow Bank Details values (pin @y≈102).
      expect(text).toMatch(/:\s*HDFC/);
      expect(text).toMatch(/:\s*XXXXXXXXXXX/);
      expect(text).toMatch(/official receipt\./);
      expect(text).toMatch(/NONE will be accepted\./);
      // Helvetica overflow must not clip the rightmost charge header past outer H≈822.
      const totalHdr = items.find((i) => /Total Amount \(INR\)/i.test(i.str));
      expect(totalHdr).toBeTruthy();
      expect((totalHdr!.y || 0) + (totalHdr!.w || 0)).toBeLessThan(822.5);
      expect(text).not.toMatch(/Created By\s*:\s*RAM/i);
      expect(text).not.toMatch(/Powered By\s*:\s*Fresa/i);
      expect(text).not.toMatch(/YOUR COMPANY NAME/i);
      expect(text).not.toMatch(/FRESA DEMO/i);

      await doc.destroy();

      // Outer frame continuity (logo wipe must not leave a broken top edge).
      try {
        execFileSync(
          'pdftoppm',
          ['-png', '-r', '100', '-singlefile', pdfPath, 'tools/tmp-f2-out/format2-frame'],
          { stdio: 'ignore' },
        );
      } catch {
        // Poppler optional in some CI images — slot + logo/company asserts still run.
        return;
      }
      const pngPath = 'tools/tmp-f2-out/format2-frame.png';
      expect(existsSync(pngPath)).toBe(true);
      const png = PNG.sync.read(readFileSync(pngPath));
      const darkAt = (x: number, y: number) => {
        const i = (y * png.width + x) << 2;
        return png.data[i]! < 70 && png.data[i + 1]! < 70 && png.data[i + 2]! < 70;
      };
      let topY = -1;
      for (let y = 0; y < 70; y += 1) {
        if (darkAt(Math.floor(png.width / 2), y)) {
          topY = y;
          break;
        }
      }
      expect(topY).toBeGreaterThan(0);
      let missing = 0;
      for (let x = 40; x < png.width - 40; x += 1) {
        let found = false;
        for (let dy = -3; dy <= 3; dy += 1) {
          if (topY + dy >= 0 && darkAt(x, topY + dy)) {
            found = true;
            break;
          }
        }
        if (!found) missing += 1;
      }
      // Allow a few antialias misses; branding wipe gaps were dozens of px before.
      expect(missing).toBeLessThan(8);
    },
  );
});
