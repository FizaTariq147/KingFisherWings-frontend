import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';

const CODE = 'HBL_DRAFT_REPORT_FORMAT_23';
const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hbl-draft-23');

const LIVE = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyAddress: 'Dubai, UAE',
  companyPhone: '+971541266616',
  shipperLines: [
    'Hassan Ahmed',
    'house no a33, street 06, block colony, Faisalabad, Punjab, Pakistan',
  ],
  consigneeLines: ['Hafsa Anwaar', 'office 12, industrial area, Faisalabad, PK'],
  notifyLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  hblNo: 'XYZ98630',
  jobNumber: 'JOB-AE-11-26-00024',
  placeOfReceipt: 'AEAMU',
  portOfLoading: 'AEAMU',
  placeOfDelivery: 'ATFG7',
  portOfDischarge: 'ATFG7',
  vesselFlight: 'LIBRA / 12W',
  carrier: 'LIBRA',
  pieces: '2',
  grossWeight: '200',
  measurement: '0.66',
  netWeight: '180',
  commodity: 'machines',
  containerNo: 'CUD89304, FCIU828705',
  containerType: "20' DC",
  sealNo: 'SL112233',
  marks: 'NIL MARKS',
  incoterm: 'CIF',
  numberOfBls: '3(THREE)',
  executedAt: 'AEAMU',
};

describe('HBL_DRAFT_REPORT_FORMAT_23 (Jasper 23)', () => {
  it('measured face is 2-page A4', () => {
    const face = getOfficialMeasuredFace(CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(Math.round(face!.heightPt)).toBe(842);
  });

  it(
    'fills job data without Fresa demo, overlap, or truncated containers',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(CODE, LIVE, { purpose: 'generate' });
      expect(generated?.blob.size).toBeGreaterThan(3000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);
      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(2);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/BILL OF LADING/i);
      expect(text).toMatch(/Shipper\/Consignor/i);
      expect(text).toMatch(/MTD No/i);
      expect(text).toContain('XYZ98630');
      expect(text).toMatch(/Hassan Ahmed/);
      expect(text).toMatch(/house no a33/i);
      expect(text).toMatch(/Hafsa Anwaar/);
      expect(text).toMatch(/LIBRA/);
      expect(text).toMatch(/AEAMU/);
      expect(text).toMatch(/ATFG7/);
      expect(text).toMatch(/CUD89304/);
      expect(text).toMatch(/FCIU828705/);
      expect(text).toMatch(/20'\s*DC/);
      expect(text).toMatch(/SL112233/);
      expect(text).toMatch(/machines/i);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/FREIGHT CIF|CIF/i);
      // No dual-paint / Fresa demo leftovers.
      expect(text.match(/Hassan Ahmed/g)?.length).toBe(1);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/DEMO-SHIPPER|4G LOGISTICS|AL NASER|PLMAAJEA00081|ABCU9877666/i);
      // Tiny conditions contamination must not remain on page 1 left grid.
      expect(text).not.toMatch(/whom or on whose behalf the goods covered by such contract/i);
      await doc.destroy();
    },
  );
});
