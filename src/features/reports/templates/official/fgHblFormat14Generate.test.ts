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
  hblNo: 'MTD-F14-505-001',
  referenceNo: 'REF-F14-505-VERY-LONG-SHIPMENT-REFERENCE-NUMBER',
  jobNumber: 'JOB-AE-11-26-00024',
  pol: 'Abu Dhabi, United Arab Emirates (AEAUH)',
  pod: 'Port Adelaide, Australia (AUABP)',
  placeOfReceipt: 'Abu Dhabi, United Arab Emirates (AEAUH)',
  portOfLoading: 'Abu Dhabi, United Arab Emirates (AEAUH)',
  placeOfDelivery: 'Port Adelaide, Australia (AUABP)',
  portOfDischarge: 'Port Adelaide, Australia (AUABP)',
  preCarriage: 'TRUCK FROM INLAND DEPOT TO PORT TERMINAL',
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
  marks: 'NIL MARKS — HANDLE WITH CARE — THIS SIDE UP',
  incoterm: 'COLLECT',
  loadType: 'FCL',
  executedAt: 'Dubai',
  executedOn: '16-DEC-26',
};

describe('FG_HBL_FORMAT_14 dedicated dynamic generate', () => {
  it('keeps measured face registry entry 595x842 x1 (not HBL_DRAFT_REPORT_FORMAT_14)', () => {
    const face = getOfficialMeasuredFace(FG_HBL_FORMAT_14_CODE);
    expect(face).toBeTruthy();
    expect(face!.code).toBe(FG_HBL_FORMAT_14_CODE);
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(Math.round(face!.heightPt)).toBe(842);
  });

  it(
    'generates live MTD with growing wrap, KingFisher branding and no Fresa demo',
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
      expect(doc.numPages).toBeGreaterThanOrEqual(1);
      const texts: string[] = [];
      for (let p = 1; p <= doc.numPages; p += 1) {
        const page = await doc.getPage(p);
        const content = await page.getTextContent();
        texts.push(content.items.map((i) => ('str' in i ? i.str : '')).join(' '));
      }
      const text = texts.join(' ');
      expect(text).toMatch(/MULTIMODAL TRANSPORT DOCUMENT/i);
      expect(text).toMatch(/Hassan Ahmed/);
      expect(text).toMatch(/Engineering Company Limited/);
      expect(text).toMatch(/Hafsa Anwaar/);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toContain('MTD-F14-505-001');
      expect(text).toMatch(/REF-F14-505/);
      expect(text).toMatch(/VERY-LONG-SHIPMENT-REFERENCE/);
      expect(text).toMatch(/Abu Dhabi/);
      expect(text).toMatch(/Port Adelaide/);
      expect(text).toMatch(/industrial spare parts/);
      expect(text).toMatch(/FREIGHT COLLECT/i);
      expect(text).toMatch(/KingFisher Wings/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(
        /DEMO-SHIPPER|CAP SAN JUAN|TTNU0712894|NHAVA SHEVA|NSAJED85630124277/i,
      );

      // No full-page outer border (PdfFlow inset=0; measured path must not strokeOuterFrame).
      const ops = await (await doc.getPage(1)).getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      let fullPageBorder = 0;
      for (let i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.constructPath) continue;
        const args = ops.argsArray[i] as [number[], number[], number[]?];
        const coords = Array.isArray(args?.[1]) ? args[1] : [];
        if (coords.length < 6) continue;
        const xs = coords.filter((_, idx) => idx % 2 === 0);
        const ys = coords.filter((_, idx) => idx % 2 === 1);
        if (!xs.length || !ys.length) continue;
        const w = Math.max(...xs) - Math.min(...xs);
        const h = Math.max(...ys) - Math.min(...ys);
        // Reject any near-A4 frame (legacy inset=10 or invent strokeOuterFrame).
        if (w > 540 && h > 780) fullPageBorder += 1;
      }
      expect(fullPageBorder, 'must not draw full-page outer border box').toBe(0);
      await doc.destroy();
    },
  );

  it(
    'prints each container once and keeps long ports/goods without mid-word stubs',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        FG_HBL_FORMAT_14_CODE,
        {
          ...LIVE,
          marks: 'CUD89304, FCIU828705, FCIU828705',
          containerNo: 'CUD89304, FCIU828705',
          vesselFlight: 'CMA CGM JACQUES SAADE / 9887W',
        },
        { purpose: 'generate' },
      );
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');
      expect(text.match(/CUD89304/g)?.length).toBe(1);
      expect(text.match(/FCIU828705/g)?.length).toBe(1);
      expect(text).toMatch(/Abu Dhabi/);
      expect(text).toMatch(/Port Adelaide/);
      expect(text).toMatch(/CMA\s*CGM/);
      expect(text).toMatch(/industrial spare parts/);
      expect(text).not.toMatch(/\bAbu\s*Dhab\b(?!i)/i);
      await doc.destroy();
    },
  );
});
