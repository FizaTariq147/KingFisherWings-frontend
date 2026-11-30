import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { FG_HBL_FORMAT_14_CODE } from './fgHblFormat14/fgHblFormat14.types';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/mtd-format14-505');

const LIVE = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyAddress: 'Dubai, UAE',
  companyPhone: '+971541266616',
  shipperLines: ['Hassan Ahmed', 'Faisalabad, Pakistan'],
  consigneeLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  notifyLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  hblNo: 'MTD-F14-505-001',
  referenceNo: 'REF-F14-505',
  jobNumber: 'JOB-AE-11-26-00024',
  pol: 'AEAUH',
  pod: 'AUABP',
  placeOfReceipt: 'AEAUH',
  portOfLoading: 'AEAUH',
  placeOfDelivery: 'AUABP',
  portOfDischarge: 'AUABP',
  preCarriage: 'TRUCK',
  numberOfBls: '1(ONE)',
  vesselFlight: 'CMA CGM / 9887',
  carrier: 'CMA CGM',
  pieces: '10',
  grossWeight: '100',
  measurement: '24.00',
  commodity: 'General merchandise',
  containerNo: 'ABCD1234567',
  containerType: "20' DC",
  marks: 'NIL MARKS',
  incoterm: 'COLLECT',
  executedAt: 'Dubai',
};

describe('FG_HBL_FORMAT_14 measured generate', () => {
  it('has measured face 595x842 x1 (not HBL_DRAFT_REPORT_FORMAT_14)', () => {
    const face = getOfficialMeasuredFace(FG_HBL_FORMAT_14_CODE);
    expect(face).toBeTruthy();
    expect(face!.code).toBe(FG_HBL_FORMAT_14_CODE);
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(Math.round(face!.heightPt)).toBe(842);
  });

  it(
    'generates live MTD with KingFisher branding and no Fresa demo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(FG_HBL_FORMAT_14_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(3000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);
      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');
      expect(text).toMatch(/MULTIMODAL TRANSPORT DOCUMENT/i);
      expect(text).toMatch(/Hassan Ahmed/);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toContain('MTD-F14-505-001');
      expect(text).toMatch(/REF-F14-505|MTD Number|Shipment Reference/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/DEMO-SHIPPER|CAP SAN JUAN|TTNU0712894|NHAVA SHEVA|NSAJED85630124277/i);
      await doc.destroy();
    },
  );
});
