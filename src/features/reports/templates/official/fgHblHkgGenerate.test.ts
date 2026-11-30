import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { FG_HBL_HKG_CODE } from './fgHblHkg/fgHblHkg.types';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hbl-hkg-245');

const LIVE = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyAddress: 'Dubai, UAE',
  companyPhone: '+971541266616',
  shipperLines: ['Hassan Ahmed', 'Faisalabad, Pakistan'],
  consigneeLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  notifyLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  hblNo: 'HBL-HKG-245-001',
  jobNumber: 'JOB-AE-11-26-00024',
  pol: 'AEAUH',
  pod: 'AUABP',
  placeOfReceipt: 'AEAUH',
  portOfLoading: 'AEAUH',
  placeOfDelivery: 'AUABP',
  portOfDischarge: 'AUABP',
  numberOfBls: '1(ONE)',
  vesselFlight: 'CMA CGM / 9887',
  carrier: 'CMA CGM',
  pieces: '10',
  grossWeight: '100',
  measurement: '24.00',
  commodity: 'General merchandise',
  containerNo: 'ABCD1234567',
  sealNo: 'SL998877',
  containerType: "20' DC",
  marks: 'NIL MARKS',
  containersInWords: "ONE(1X20' DC) CONTAINER ONLY",
  incoterm: 'PREPAID',
  executedOn: '16-JAN-26',
  executedAt: 'AEAUH',
};

describe('FG_HBL_HKG measured generate', () => {
  it('has measured face 595x842 x1', () => {
    const face = getOfficialMeasuredFace(FG_HBL_HKG_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(Math.round(face!.heightPt)).toBe(842);
  });

  it(
    'generates live HBL with KingFisher branding and no Fresa demo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(FG_HBL_HKG_CODE, LIVE, {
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
      expect(text).toMatch(/BILL OF LADING/i);
      expect(text).toMatch(/Hassan Ahmed/);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toContain('HBL-HKG-245-001');
      expect(text).toMatch(/Job ref:\s*JOB-AE-11-26-00024/);
      expect(text).toMatch(/ABCD1234567/);
      expect(text).toMatch(/DRAFT/);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/AL NASER|4G LOGISTICS|CEXP190150|VALVE MATERIALS/i);
      await doc.destroy();
    },
  );
});
