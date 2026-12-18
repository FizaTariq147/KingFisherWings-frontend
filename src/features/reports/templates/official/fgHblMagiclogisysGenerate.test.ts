import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { FG_HBL_MAGICLOGISYS_CODE } from './fgHblMagiclogisys/fgHblMagiclogisys.types';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/mtd-magiclogisys-405');
const PIN = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/_refs/fg_hbl_magiclogisys_rpm_ref_405.pdf',
);

const LIVE = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyAddress:
    'Office 1204, Business Bay Tower, Sheikh Zayed Road, Dubai, United Arab Emirates',
  companyPhone: '+971541266616',
  shipperLines: [
    'Hassan Ahmed',
    'house no a33, street 06, block colony, Faisalabad, Punjab, Pakistan',
  ],
  consigneeLines: [
    'Hafsa Anwaar',
    'office 12, industrial area, Faisalabad, PK',
  ],
  notifyLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  hblNo: 'MTD-MAGIC-405-001',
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
  containerNo: 'CUD89304, FCIU828705',
  containerType: "20' DC",
  sealNo: 'SL998877',
  // Job hydrate often echoes containers into marks — must not double-print.
  marks: 'CUD89304, FCIU828705, FCIU828705',
  incoterm: 'PREPAID',
  executedAt: 'Dubai',
};

describe('FG_HBL_MAGICLOGISYS measured generate', () => {
  it('pin is complete 1-page A4 (~CDN size)', () => {
    const st = fs.statSync(PIN);
    expect(st.size).toBeGreaterThan(5000);
    expect(st.size).toBeLessThan(20000);
    const face = getOfficialMeasuredFace(FG_HBL_MAGICLOGISYS_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(Math.round(face!.heightPt)).toBe(842);
  });

  it(
    'generates live MTD with KingFisher branding and no Fresa demo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(FG_HBL_MAGICLOGISYS_CODE, LIVE, {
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
      expect(text).toMatch(/Consignor\s*:/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Port of Discharge/i);
      expect(text).toMatch(/Vessel\s*&\s*Voyage/i);
      expect(text).toMatch(/Container No/i);
      expect(text).toMatch(/Hassan Ahmed/);
      expect(text).toMatch(/house no a33/i);
      expect(text).toMatch(/Zoyan Logistics/);
      // Company name must survive under the logo (not wiped by the address band).
      expect(text.match(/Zoyan Logistics/g)?.length).toBeGreaterThanOrEqual(1);
      // Full org address under logo — not hub-only / first-comma clip.
      expect(text).toMatch(/Business Bay Tower/i);
      expect(text).toMatch(/Sheikh Zayed Road/i);
      expect(text).toMatch(/United Arab Emirates/i);
      expect(text).not.toMatch(/Business Ba[^y]|United Ara[^b]|Sheikh Zaye[^d]/i);
      expect(text).toContain('MTD-MAGIC-405-001');
      expect(text).toMatch(/CMA CGM\s*\/\s*9887/);
      expect(text).toMatch(/CUD89304/);
      expect(text).toMatch(/FCIU828705/);
      expect(text.match(/CUD89304/g)?.length).toBe(1);
      expect(text.match(/FCIU828705/g)?.length).toBe(1);
      expect(text).not.toMatch(/CUD89304,\s*FCIU828705/);
      expect(text).toMatch(/20'\s*DC/);
      expect(text).toMatch(/SEAL\s*NO\.?\s*:?\s*SL998877/i);
      // No dual-paint collapse: party value appears once in the Consignor band.
      expect(text.match(/Hassan Ahmed/g)?.length).toBe(1);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/DEMO-SHIPPER|DEMO STEEL|NSAJED85630124277/i);
      await doc.destroy();
    },
  );
});
