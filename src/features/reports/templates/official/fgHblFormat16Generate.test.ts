import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { FG_HBL_FORMAT_16_CODE } from './fgHblFormat16/fgHblFormat16.types';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format16-556',
);

const LIVE = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyAddress: 'Dubai, UAE',
  companyPhone: '+971541266616',
  shipperLines: ['Hassan Ahmed', 'Faisalabad, Pakistan'],
  consigneeLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  notifyLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  hblNo: 'HBL-F16-556-001',
  referenceNo: 'REF-F16-556',
  jobNumber: 'JOB-AE-11-26-00024',
  pol: 'AEAUH',
  pod: 'AUABP',
  placeOfReceipt: 'AEAUH',
  portOfLoading: 'AEAUH',
  placeOfDelivery: 'AUABP',
  portOfDischarge: 'AUABP',
  pieces: '10',
  grossWeight: '100',
  measurement: '24.00',
  commodity: 'General merchandise',
  marks: 'NIL MARKS',
  executedAt: 'Dubai',
};

describe('FG_HBL_FORMAT_16 measured generate', () => {
  it('has measured face 595x842 x1', () => {
    const face = getOfficialMeasuredFace(FG_HBL_FORMAT_16_CODE);
    expect(face).toBeTruthy();
    expect(face!.code).toBe(FG_HBL_FORMAT_16_CODE);
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(Math.round(face!.heightPt)).toBe(842);
  });

  it(
    'restores freight footer bottom borders after signature wipe',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(FG_HBL_FORMAT_16_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob).toBeTruthy();
      expect(generated!.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      expect(String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3])).toBe('%PDF');
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/Freight Amount/i);
      expect(text).toMatch(/Freight Payable at/i);
      expect(text).toMatch(/Number of Original MTD\(s\)/i);
      expect(text).toMatch(/Place and Date of issue/i);
      expect(text).toMatch(/By Zoyan Logistics/);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');

      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const paths: number[][] = [];
      for (let i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.constructPath) continue;
        const args = ops.argsArray[i] as [number[], number[], number[]?];
        if (Array.isArray(args?.[1]) && args[1].length >= 4) paths.push(args[1]);
      }
      const hasRule = (a: number, b: number, c: number) =>
        paths.some((coords) => coords.includes(a) && coords.includes(b) && coords.includes(c));

      // Pin freight footer floor + right-cell framing (signature wipe must not erase these).
      expect(hasRule(108.5, 19, 574), 'missing freight floor H 108.5').toBe(true);
      expect(hasRule(140, 20, 575), 'missing freight top H 140').toBe(true);
      expect(hasRule(298.5, 108.5, 140), 'missing Payable|Original V 298.5').toBe(true);
      expect(hasRule(437.5, 108.5, 140), 'missing Original|Place V 437.5').toBe(true);
      expect(hasRule(575, 108.5, 140), 'missing Place right V 575').toBe(true);

      await doc.destroy();
    },
  );
});
