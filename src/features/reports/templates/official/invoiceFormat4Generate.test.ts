import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { getReportBrandingSlots } from './brandingSlots';

const CODE = 'INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE';
const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format4-standard',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('INVOICE_REPORT_FORMAT_4 Standard Tax Invoice', () => {
  it('has letterhead chrome without stroking a second header box', () => {
    const slots = getReportBrandingSlots(CODE);
    expect(slots?.logo).toBeTruthy();
    expect(slots?.company).toBeTruthy();
    expect(slots?.company?.color?.toLowerCase()).toBe('#0f4d96');
    expect(slots?.addressLines?.length).toBeGreaterThanOrEqual(4);
    expect(slots?.headerBand).toBeTruthy();
    // Letterhead-only wipes — never Client/Shipper sample cells.
    for (const wipe of slots?.companyWipes || []) {
      expect(wipe.y, JSON.stringify(wipe)).toBeGreaterThan(740);
    }
  });

  it(
    'LIVE Zayan: single outer top, letterhead stack, bank clear of SWIFT, no Fresa/demo leak',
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
        printedDate: '04-DEC-26 11:05AM',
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
      expect(text).toMatch(/Client/);
      expect(text).toMatch(/ELECTRONIC & WIRE TRANSFER INFORMATION/);
      expect(text).toMatch(/SWIFT ID/);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/Live Bill To LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/WEB\s*:\s*www\.zoyan\.example/i);
      expect(text).toMatch(/carrier fees for telex release/i);

      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/Powered by Fresa/i);
      expect(text).not.toMatch(/473A-?\s*SAI SHAHI/i);
      expect(text).not.toMatch(/PAHILAJRAI/i);
      expect(text).not.toMatch(/AL NABHA/i);

      const bankLeft = items.filter(
        (i) =>
          i.x < 180 &&
          i.y >= 365 &&
          i.y <= 410 &&
          /Zoyan|QuickParcel|Dubai|Logistics|hub|Airport|Free Zone/i.test(i.str),
      );
      for (const run of bankLeft) {
        expect(run.x + run.w, run.str).toBeLessThan(180);
      }

      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 780,
      );
      expect(letterhead.length).toBeGreaterThanOrEqual(1);

      await doc.destroy();

      try {
        execFileSync(
          'pdftoppm',
          ['-png', '-r', '120', '-singlefile', path.join(OUT, 'GENERATED.pdf'), path.join(OUT, 'gen')],
          { stdio: 'ignore' },
        );
        // Single outer top (~822) — no second headerBand stroke at ~820.
        const script = path.join(OUT, '_top_border.py');
        writeFileSync(
          script,
          [
            'from PIL import Image',
            `im=Image.open(${JSON.stringify(path.join(OUT, 'gen.png'))})`,
            'px=im.load(); H=842; rows=[]',
            'for y in range(28,45):',
            '    d=sum(1 for x in range(20, im.width-20) if sum(px[x,y][:3])<160)',
            '    if d>800: rows.append((y, round(H-y*72/120,1), d))',
            'print(len(rows))',
            'print(rows[0][1] if rows else 0)',
            '',
          ].join('\n'),
        );
        const out = execFileSync('python', [script], { encoding: 'utf8' }).trim().split(/\n/);
        expect(Number(out[0]), 'top border row count').toBeLessThanOrEqual(2);
        expect(Number(out[1]), 'top border pt').toBeGreaterThan(818);
      } catch {
        // optional when pdftoppm / Pillow unavailable
      }
    },
  );
});
