import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { FG_HBL_FORMAT_1_CODE } from './fgHblFormat1/fgHblFormat1.types';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hbl-format1-jasper');

const LIVE = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyAddress: 'Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@zoyan.example',
  shipperLines: [
    'Hassan Ahmed Trading & Engineering Company Limited',
    'Plot 12 Industrial Estate Phase II',
    'Faisalabad, Punjab, Pakistan',
  ],
  consigneeLines: [
    'Hafsa Anwaar International Distribution Services LLC',
    'Warehouse Zone B, Gate 4',
    'Faisalabad, PK',
  ],
  notifyLines: [
    'Hafsa Anwaar International Distribution Services LLC',
    'Warehouse Zone B, Gate 4',
    'Faisalabad, PK',
  ],
  hblNo: 'HBL-F1-JASPER-001',
  referenceNo: 'REF-F1-VERY-LONG-BOOKING-REFERENCE',
  jobNumber: 'JOB-AE-11-26-00024',
  pol: 'Abu Dhabi, United Arab Emirates (AEAUH)',
  pod: 'Port Adelaide, Australia (AUABP)',
  placeOfReceipt: 'Abu Dhabi, United Arab Emirates (AEAUH)',
  portOfLoading: 'Abu Dhabi, United Arab Emirates (AEAUH)',
  placeOfDelivery: 'Port Adelaide, Australia (AUABP)',
  portOfDischarge: 'Port Adelaide, Australia (AUABP)',
  preCarriage: 'TRUCK FROM INLAND DEPOT',
  numberOfBls: '1(ONE)',
  vesselFlight: 'CMA CGM JACQUES SAADE / 9887W',
  carrier: 'CMA CGM',
  pieces: '10',
  grossWeight: '100',
  measurement: '24.00',
  commodity:
    'General merchandise including industrial spare parts, sealed cartons and wooden crates as declared by shipper',
  containerNo: 'ABCD1234567',
  containerType: "20' DC",
  sealNo: 'SL998877',
  marks: 'NIL MARKS — HANDLE WITH CARE',
  incoterm: 'PREPAID',
  loadType: 'FCL',
  executedAt: 'Dubai',
  executedOn: '16-DEC-26',
  shippedOnBoardDate: '15-DEC-26',
};

/** Reference static labels from Draft 1.1.pdf (correct spacing). */
const REF_LABELS = [
  'Shipper/Exporter (Complete Name & Address)',
  'Consignee (Complete Name & Address)',
  'Notify Party (Complete Name & Address)',
  'For Delivery of Goods, please apply to:',
  'Bill of Lading Number',
  'Place of Receipt',
  'Pre-carriage By',
  'Vessel & Voyage Number',
  'Port of Loading',
  'Port of Discharge',
  'Final Destination (If Applicable)',
  'PARTICULARS DECLARED BY THE SHIPPER BUT NOT ACKNOWLEDGED BY THE CARRIER',
  'Container Nos. & Seal Nos.',
  'Marks & Numbers',
  'Quantity &',
  'Packages',
  'Description of Goods',
  'Gross Weight(KGs)',
  'Measurement(M3)',
  'Freight & Charges Payable at / By:',
  'Originals To Be Released At:',
  'Date Laden On-Board',
  'Bill of Lading Dated',
  'Signed By :',
  'AS AGENT FOR THE CARRIER',
  'DRAFT',
];

describe('FG_HBL_FORMAT_1 dedicated dynamic generate (HBL Draft Jasper 1)', () => {
  it('keeps measured face registry entry (HAWB pin retained; generate skips it)', () => {
    const face = getOfficialMeasuredFace(FG_HBL_FORMAT_1_CODE);
    expect(face).toBeTruthy();
    expect(face!.code).toBe(FG_HBL_FORMAT_1_CODE);
  });

  it(
    'matches reference BL layout labels, binds job data, no collapse / no page frame',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(FG_HBL_FORMAT_1_CODE, LIVE, {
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

      for (const label of REF_LABELS) {
        expect(text, `missing reference label: ${label}`).toContain(label);
      }

      expect(text).toMatch(/shall be\s+attached to the Carrier/);
      expect(text).not.toMatch(/shallbe attachedtothe/);
      expect(text).toMatch(/03 Original Bills of Lading/);
      expect(text).not.toMatch(/03Original/);
      expect(text).not.toMatch(/ASAGENTSFORTHECARRIER/);
      expect(text).not.toMatch(/AllTerminal Charges/);
      expect(text).toMatch(/All Terminal Charges/);

      expect(text).toMatch(/Hassan Ahmed/);
      expect(text).toMatch(/Engineering Company Limited/);
      expect(text).toMatch(/Hafsa Anwaar/);
      expect(text).toMatch(/SAME AS CONSIGNEE|Hafsa Anwaar/);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toContain('HBL-F1-JASPER-001');
      expect(text).toMatch(/Abu Dhabi/);
      expect(text).toMatch(/Port Adelaide/);
      expect(text).toMatch(/industrial spare parts/);
      expect(text).toMatch(/ABCD1234567/);
      expect(text).toMatch(/SL998877/);
      expect(text).toMatch(/FREIGHT PREPAID/i);
      expect(text).toMatch(/15-DEC-26|16-DEC-26/);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/HOUSE AIR WAYBILL/i);
      expect(text).not.toMatch(/AL NASER|4G LOGISTICS|VALVE MATERIALS/i);
      expect(text).not.toMatch(/KFWL CONTAINER LINES/i);

      const vp = page.getViewport({ scale: 1 });
      expect(Math.round(vp.width)).toBe(595);
      expect(Math.round(vp.height)).toBe(838);

      // Typography: pin-family sizes (7pt labels / 9pt DRAFT chip).
      const items = content.items
        .filter((i) => 'str' in i && String(i.str).trim())
        .map((i) => {
          const t = (i as { transform: number[]; str: string }).transform;
          return {
            str: String((i as { str: string }).str),
            size: Math.abs(t[0] || t[3] || 0),
          };
        });
      const shipperLab = items.find((i) => i.str.startsWith('Shipper/Exporter'));
      expect(shipperLab?.size).toBeCloseTo(7, 0);
      const draft = items.find((i) => i.str === 'DRAFT');
      expect(draft?.size).toBeCloseTo(9, 0);
      const place = items.find((i) => i.str === 'Place of Receipt');
      expect(place?.size).toBeCloseTo(7, 0);

      const ops = await page.getOperatorList();
      let fullHeightOuterV = 0;
      for (let i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.constructPath) continue;
        const args = ops.argsArray[i] as [number[], number[], number[]?];
        const coords = args?.[1];
        if (!Array.isArray(coords) || coords.length < 4) continue;
        for (let j = 0; j + 3 < coords.length; j += 2) {
          const x1 = coords[j]!;
          const y1 = coords[j + 1]!;
          const x2 = coords[j + 2]!;
          const y2 = coords[j + 3]!;
          const dx = Math.abs(x2 - x1);
          const dy = Math.abs(y2 - y1);
          // Full-height left/right page frame Vs (reference pin has none).
          if (dx < 1 && dy > 780 && (Math.min(x1, x2) < 25 || Math.max(x1, x2) > 570)) {
            fullHeightOuterV += 1;
          }
        }
      }
      expect(fullHeightOuterV, 'must not draw full-height outer page border Vs').toBe(0);

      await doc.destroy();
    },
  );

  it(
    'prints each container once when marks only echo container nos',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        FG_HBL_FORMAT_1_CODE,
        {
          ...LIVE,
          marks: 'CUD89304, FCIU828705, FCIU828705',
          containerNo: 'CUD89304, FCIU828705',
          sealNo: '',
          containerType: '',
        },
        { purpose: 'generate' },
      );
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');
      expect(text).toMatch(/CUD89304/);
      expect(text).toMatch(/FCIU828705/);
      expect(text.match(/CUD89304/g)?.length).toBe(1);
      expect(text.match(/FCIU828705/g)?.length).toBe(1);
      expect(text).not.toMatch(/CUD89304,\s*FCIU828705/);
      await doc.destroy();
    },
  );
});
