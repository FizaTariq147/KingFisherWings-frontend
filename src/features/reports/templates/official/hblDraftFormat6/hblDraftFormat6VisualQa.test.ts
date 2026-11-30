import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../../utils/generateCatalogLayoutPdf';
import { BL_DRAFT_FORMAT_CODE } from '@/features/shared/bl-draft/generateBlDraftPdf';

const OUT_DIR = path.resolve(process.cwd(), 'reports/qa/hbl-draft-format-6-correction');

/** Fixture aligned with JOB-FE-11-26-00016 live shape (no invented demo parties). */
const LIVE = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyAddress: 'QuickParcel hub Dubai Airport Free Zone',
  companyPhone: '+971541266616',
  companyEmail: 'oliviacontentmarketing@gmail.com',
  shipperLines: [
    'Hafsa Anwaar',
    'house no p33, street 06, Peoples colony no 2, faisalabad,',
    'Pakistan',
  ],
  consigneeLines: [
    'Hassan Ahmed',
    'house no p33, street 06, Peoples colony no 2, faisalabad,',
    'Faisalabad, AE',
  ],
  notifyLines: ['Hassan Ahmed', 'Faisalabad, AE'],
  jobNumber: 'JOB/FE/11/26/00016',
  pol: 'BAAIR',
  pod: 'ATFG7',
  placeOfReceipt: 'BAAIR',
  portOfLoading: 'BAAIR',
  placeOfDelivery: 'ATFG7',
  portOfDischarge: 'ATFG7',
  numberOfBls: '1(ONE)',
  pieces: '2',
  grossWeight: '100',
  measurement: '0.98',
  commodity: 'General merchandise',
  marks: 'NIL MARKS',
  containersInWords: 'TOTAL : (2) PACKAGES ONLY',
  executedOn: '03-NOV-2026',
  executedAt: 'BAAIR',
  printedBy: 'oliviacontentmarketing@gmail.com',
};

describe('HBL Format-6 correction visual QA fixture', () => {
  it(
    'writes GENERATED.pdf (2 pages) for the correction pack',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT_DIR, { recursive: true });
      const generated = await generateCatalogLayoutPdf(BL_DRAFT_FORMAT_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob).toBeTruthy();
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT_DIR, 'GENERATED.pdf'), bytes);
      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(2);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');
      expect(text).toMatch(/Page 1 of 2/);
      expect(text).not.toMatch(/Page 1 of 1/);
      expect(text).toMatch(/Job ref:\s*JOB\/FE\/11\/26\/00016/);
      expect(text).toMatch(/BAAIR/);
      expect(text).toMatch(/ATFG7/);
      expect(text).toMatch(/NIL MARKS/);
      expect(text).toMatch(/2 PACKAGES/);
      expect(text).not.toMatch(/AL NASER|VALVE MATERIALS|CEXP190150/i);

      const page2 = await doc.getPage(2);
      const content2 = await page2.getTextContent();
      const terms = content2.items.map((i) => ('str' in i ? i.str : '')).join(' ');
      // Pin Forwarder reverse is raster — must not be Carrier BL_Terms text.
      expect(terms).not.toMatch(/31\.\s*SEVERABILITY|CONTAINER PACKED BY MERCHANT|CLAUSE PARAMOUNT/i);
      expect(terms.replace(/\s+/g, '').length).toBeLessThan(80);
      await doc.destroy();
    },
  );
});
