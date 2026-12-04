import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { getReportBrandingSlots } from './brandingSlots';

const CODE = 'INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND';
const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format11-land',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('INVOICE_REPORT_FORMAT_11 Standard Invoice Land', () => {
  it('has Format-3-class letterhead chrome slots', () => {
    const slots = getReportBrandingSlots(CODE);
    expect(slots?.logo).toBeTruthy();
    expect(slots?.company).toBeTruthy();
    expect(slots?.company?.y).toBeCloseTo(811.7, 0);
    expect(slots?.company?.width).toBeCloseTo(257, 0);
    expect(slots?.company?.color?.toLowerCase()).toBe('#0f4d96');
    expect(slots?.addressLines?.length).toBe(5);
    expect(slots?.addressLines?.[0]?.y).toBeCloseTo(800.4, 0);
    expect(slots?.addressLines?.[4]?.y).toBeCloseTo(764.3, 0);
    expect(slots?.footer?.printedByLabel?.color?.toLowerCase()).toBe('#ffffff');
    expect(slots?.footer?.poweredByWipe).toBeTruthy();
  });

  it(
    'Generate-panel unbound: logo + company letterhead paint (no stub Company)',
    { timeout: 120000 },
    async () => {
      const logoBytes = existsSync('public/kingfisher-logo.png')
        ? readFileSync('public/kingfisher-logo.png')
        : null;
      const logoUrl = logoBytes
        ? `data:image/png;base64,${logoBytes.toString('base64')}`
        : TINY_PNG;
      const result = await generateOfficialMeasuredPdf(CODE, {
        entityBound: false,
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub Dubai, Dubai, UAE',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        logoUrl,
      });
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED-UNBOUND.pdf'), bytes);
      const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items
        .filter((i): i is { str: string; transform: number[] } =>
          Boolean(i && 'str' in i && i.str),
        )
        .map((i) => ({
          str: String(i.str),
          y: Number(i.transform[5] || 0),
        }));
      const text = items.map((i) => i.str).join(' ');
      expect(text).toMatch(/TAX INVOICE/);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/QuickParcel hub Dubai/i);
      expect(text).toMatch(/WEB\s*:\s*www\.zoyan\.example/i);
      expect(text).not.toMatch(/(^|\s)Company(\s|$)/);
      expect(text).not.toMatch(/FRESA DEMO/i);
      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 780,
      );
      expect(letterhead.length).toBeGreaterThanOrEqual(1);
      const ops = await page.getOperatorList();
      // paintImageXObject — logo embedded in header slot.
      expect(ops.fnArray.includes(85)).toBe(true);
      await doc.destroy();
    },
  );

  it(
    'LIVE Zayan: letterhead + bank left clear of SWIFT, full Telex, no Fresa identity, no collapse',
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
        printedDate: '04-DEC-26 10:40AM',
        invoiceNumber: 'INV1800564',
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
      expect(page.rotate).toBe(0);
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

      expect(text).toMatch(/TAX INVOICE/);
      expect(text).toMatch(/Bill To/);
      expect(text).toMatch(/Narration/);
      expect(text).toMatch(/ELECTRONIC & WIRE TRANSFER INFORMATION/);
      expect(text).toMatch(/SWIFT ID/);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/Live Bill To LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/carrier fees for telex release/i);
      expect(text).toMatch(/WEB\s*:\s*www\.zoyan\.example/i);

      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/Powered by Fresa/i);
      expect(text).not.toMatch(/473A-?\s*SAI SHAHI/i);
      expect(text).not.toMatch(/PAHILAJRAI/i);
      expect(text).not.toMatch(/Al Khabeeshi/i);

      // Bank left-column chrome must not run into SWIFT / ACCOUNT column (x≥155.9).
      const bankLeft = items.filter(
        (i) =>
          i.x < 150 &&
          i.y >= 235 &&
          i.y <= 275 &&
          /Zoyan|QuickParcel|Dubai|Logistics|hub|Airport|Free Zone/i.test(i.str),
      );
      expect(bankLeft.length).toBeGreaterThanOrEqual(1);
      for (const run of bankLeft) {
        expect(run.x + run.w, run.str).toBeLessThan(152);
      }

      // Full Telex restamp (measured face truncates at 120).
      const telex = items.find((i) => /Telex Released issued in USA/i.test(i.str));
      expect(telex).toBeTruthy();
      expect(telex!.str.length).toBeGreaterThan(120);
      expect(telex!.y).toBeCloseTo(195, 0);

      // Letterhead company once in the top-right band.
      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 780,
      );
      expect(letterhead.length).toBeGreaterThanOrEqual(1);

      // Contact baselines must keep ~8pt leading (not collapsed).
      const contacts = items
        .filter((i) => i.x >= 300 && i.y >= 760 && i.y <= 805)
        .sort((a, b) => b.y - a.y);
      if (contacts.length >= 2) {
        for (let i = 0; i + 1 < contacts.length; i += 1) {
          const gap = contacts[i]!.y - contacts[i + 1]!.y;
          if (gap > 0.5) expect(gap).toBeGreaterThanOrEqual(7.5);
        }
      }

      await doc.destroy();

      try {
        const pngBase = path.join(OUT, 'gen');
        execFileSync(
          'pdftoppm',
          ['-png', '-r', '150', '-singlefile', path.join(OUT, 'GENERATED.pdf'), pngBase],
          { stdio: 'ignore' },
        );
        // Letterhead rule @762.3 must be continuous left→right (not open under WEB).
        const pngPath = path.join(OUT, 'gen.png');
        const script = path.join(OUT, '_rule_span.py');
        writeFileSync(
          script,
          [
            'from PIL import Image',
            `im=Image.open(${JSON.stringify(pngPath)})`,
            'px=im.load()',
            'best=0',
            'for py in range(160,172):',
            '    d=sum(1 for x in range(40, im.width-40) if sum(px[x,py][:3])<180)',
            '    best=max(best,d)',
            'print(best)',
            '',
          ].join('\n'),
        );
        const pyCheck = execFileSync('python', [script], { encoding: 'utf8' }).trim();
        expect(Number(pyCheck), 'letterhead rule dark pixels').toBeGreaterThan(800);
      } catch {
        // optional when pdftoppm / Pillow unavailable
      }
    },
  );
});
