import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getReportBrandingSlots } from './brandingSlots';
import { getOfficialMeasuredFace } from './officialFaceRegistry';

const CODE = 'HBL_DRAFT_REPORT_FORMAT_29';
const OUT = 'tools/tmp-f29-hkg';

describe('HBL_DRAFT_REPORT_FORMAT_29 catalogue generate (overlap)', () => {
  it('uses pin Grace image box as org logo (not barcode / not title-row company)', () => {
    const face = getOfficialMeasuredFace(CODE);
    expect(face).toBeTruthy();
    const slots = getReportBrandingSlots(CODE);
    expect(slots).toBeTruthy();
    expect(slots?.logo).toBeTruthy();
    expect(slots!.logo!.x).toBeGreaterThan(300);
    expect(slots!.logo!.y).toBeGreaterThan(700);
    expect(slots!.logo!.width).toBeGreaterThan(120);
    expect(slots?.barcode).toBeNull();
    expect(slots?.company).toBeNull();
  });

  it(
    'paints org logo in Grace band; address under logo; no title-row company / barcode / Grace leftovers',
    { timeout: 90000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const logoBytes = readFileSync('public/kingfisher-logo.png');
      const logoUrl = `data:image/png;base64,${logoBytes.toString('base64')}`;
      const generated = await generateCatalogLayoutPdf(
        CODE,
        {
          companyName: 'Zoyan Logistics',
          companyAddress:
            'QUICK TRANSPORT SERVICES LLC, ABU DHABI, UAE, QuickParcel hub Dubai Airport Free Zone',
          companyPhone: '+971541266616',
          companyEmail: 'ops@zoyan.example',
          logoUrl,
          printedBy: 'ops@zoyan.example',
          entityBound: false,
        },
        { logoUrl, purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(4000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      writeFileSync(`${OUT}/${CODE}.pdf`, bytes);

      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const ops = await page.getOperatorList();
      // Org logo must be embedded (pin Grace mark was an image; we must not leave this empty).
      let imageOps = 0;
      for (const fn of ops.fnArray) {
        if (fn === 85 || fn === 82 || fn === 84) imageOps += 1;
      }
      expect(imageOps).toBeGreaterThan(0);

      const content = await page.getTextContent();
      const items = content.items.filter((i) => 'str' in i && String(i.str).trim()) as Array<{
        str: string;
        transform: number[];
      }>;

      const contact = items.filter(
        (i) =>
          /QUICK\s*TRANSPORT|Tel:\s*\+|Email:\s*/i.test(i.str) &&
          (i.transform[4] || 0) > 300,
      );
      expect(contact.length).toBeGreaterThanOrEqual(2);
      // Org contact under logo, clear of Job-row rule at y≈671.8.
      for (const run of contact) {
        const x = run.transform[4] || 0;
        const y = run.transform[5] || 0;
        expect(x, `org glyph "${run.str}" x=${x}`).toBeGreaterThan(300);
        expect(y, `org glyph "${run.str}" y=${y}`).toBeLessThan(720);
        expect(y, `org glyph "${run.str}" on cell floor`).toBeGreaterThan(678);
      }
      const email = contact.find((i) => /^Email:/i.test(i.str));
      expect(email).toBeTruthy();
      expect(email!.transform[5]).toBeGreaterThan(678);

      // Title row must stay MULTIMODAL / DRAFT — no company name at y≈812.
      const titleCompany = items.filter(
        (i) => /Zoyan Logistics/i.test(i.str) && (i.transform[5] || 0) > 800,
      );
      expect(titleCompany.length).toBe(0);

      const text = items.map((i) => i.str).join(' ');
      expect(text).not.toMatch(/--BL_SERVICE_TYPE--|~BL_SERVICE_TYPE~/i);
      expect(text).not.toMatch(/GRACE\s*WORLDWIDE/i);
      expect(text).toMatch(/FOR\s+Zoyan Logistics/i);
      expect(text.toLowerCase()).not.toContain('fresa');

      // Outer page box must be present (pin has continuous frame; extract does not).
      writeFileSync(`${OUT}/${CODE}.pdf`, bytes);
      await doc.destroy();
    },
  );

  it(
    'strokes a continuous outer page border matching the pin frame',
    { timeout: 90000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const logoBytes = readFileSync('public/kingfisher-logo.png');
      const logoUrl = `data:image/png;base64,${logoBytes.toString('base64')}`;
      const generated = await generateCatalogLayoutPdf(
        CODE,
        {
          companyName: 'Zoyan Logistics',
          companyAddress: 'QuickParcel hub, Dubai',
          companyPhone: '+971541266616',
          companyEmail: 'ops@zoyan.example',
          logoUrl,
          printedBy: 'ops@zoyan.example',
          entityBound: false,
        },
        { logoUrl, purpose: 'generate' },
      );
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      writeFileSync(`${OUT}/${CODE}-border.pdf`, bytes);

      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      // pdf-lib drawLine → pdfjs constructPath with absolute coords in args[1].
      const pathCoords: number[][] = [];
      for (let i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.constructPath) continue;
        const args = ops.argsArray[i] as [number[], number[], number[]?];
        if (Array.isArray(args?.[1]) && args[1].length >= 4) pathCoords.push(args[1]);
      }
      const hasSeg = (x1: number, y1: number, x2: number, y2: number) =>
        pathCoords.some((c) => {
          const vals = c;
          // Typical line: [x1,y1, x1,y1, x2,y2] after move+line.
          return (
            vals.includes(x1) &&
            vals.includes(y1) &&
            vals.includes(x2) &&
            vals.includes(y2)
          );
        });
      expect(hasSeg(15.5, 827, 583, 827), 'missing outer top').toBe(true);
      expect(hasSeg(15.5, 21, 583, 21), 'missing outer bottom').toBe(true);
      expect(hasSeg(15.5, 21, 15.5, 827), 'missing outer left').toBe(true);
      expect(hasSeg(583, 21, 583, 827), 'missing outer right').toBe(true);
      await doc.destroy();
    },
  );
});
