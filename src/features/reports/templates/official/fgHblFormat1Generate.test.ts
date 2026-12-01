import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { FG_HBL_FORMAT_1_CODE } from './fgHblFormat1/fgHblFormat1.types';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hawb-format1-388');

const LIVE = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyAddress: 'Dubai, UAE',
  companyPhone: '+971541266616',
  shipperLines: ['Hassan Ahmed', 'Faisalabad, Pakistan'],
  consigneeLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  hawbNo: 'HAWB-F1-388-001',
  jobNumber: 'JOB-AE-11-26-00024',
  pol: 'AEAUH',
  pod: 'AUABP',
  vesselFlight: 'EK123 / 16JAN',
  carrier: 'Emirates',
  pieces: '10',
  grossWeight: '100',
  measurement: '24.00',
  commodity: 'General merchandise',
  marks: 'NIL MARKS',
  incoterm: 'FREIGHT PREPAID',
  currencyCode: 'AED',
};

describe('FG_HBL_FORMAT_1 measured generate', () => {
  it('has measured face ~595x845 x1', () => {
    const face = getOfficialMeasuredFace(FG_HBL_FORMAT_1_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(Math.round(face!.heightPt)).toBe(845);
  });

  it(
    'generates live HAWB-shaped face with company chrome, no logo, and section borders',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(FG_HBL_FORMAT_1_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(4000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);
      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');
      expect(text).toMatch(/HOUSE AIR WAYBILL/i);
      expect(text).toMatch(/Shipper'?s Name and Address/i);
      expect(text).toMatch(/Hassan Ahmed/);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toContain('HAWB-F1-388-001');
      expect(text).toMatch(/AEAUH|Emirates|General merchandise/i);
      expect(text).toMatch(/Agent'?s?\s*IATA\s*Code/i);
      expect(text).toMatch(/Account\s*No/i);
      expect(text).toMatch(/Issuing\s*Carrier'?s?\s*Agent/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/AL NASER|4G LOGISTICS|VALVE MATERIALS/i);
      // Title Issued-by uses org company, not pin CMA CGM.
      expect(text).not.toMatch(/Issued by\s*CMA\s*CGM/i);

      // Pin has no logo image — generate must not paint one.
      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'no logo glyph for FG_HBL_FORMAT_1').toBe(0);

      // Section grid restroked after branding wipes (pin rpm_ref_388).
      const paths: number[][] = [];
      for (let i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.constructPath) continue;
        const args = ops.argsArray[i] as [number[], number[], number[]?];
        if (Array.isArray(args?.[1]) && args[1].length >= 4) paths.push(args[1]);
      }
      const hasRule = (a: number, b: number, c: number) =>
        paths.some((coords) => coords.includes(a) && coords.includes(b) && coords.includes(c));
      expect(hasRule(722.5, 10, 585), 'missing Consignee top / Shipper bottom').toBe(true);
      expect(hasRule(637.5, 10, 585), 'missing Agent|Accounting band top').toBe(true);
      expect(hasRule(589, 10, 291), 'missing Agent IATA floor').toBe(true);
      expect(hasRule(566, 10, 291), 'missing Agent Account floor').toBe(true);
      expect(hasRule(291.5, 496, 825), 'missing party|title divider').toBe(true);
      expect(hasRule(541.5, 10, 585), 'missing departure/routing floor').toBe(true);
      expect(hasRule(495.5, 10, 585), 'missing handling top').toBe(true);
      expect(hasRule(444.5, 10, 585), 'missing cargo header floor').toBe(true);
      expect(hasRule(63.5, 240, 445), 'missing cargo pieces|weight divider').toBe(true);
      expect(hasRule(217.5, 34, 238), 'missing charges|signature divider').toBe(true);
      await doc.destroy();
    },
  );
});
