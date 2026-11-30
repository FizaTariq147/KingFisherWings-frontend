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
    'generates live HAWB-shaped face with KingFisher branding and no Fresa demo',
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
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/AL NASER|4G LOGISTICS|VALVE MATERIALS/i);
      await doc.destroy();
    },
  );
});
