import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import {
  ensureReportBrandingChrome,
  getReportBrandingSlots,
} from './brandingSlots';
import { HBL_DRAFT_FORMAT_26_CODE } from './hblDraftFormat26';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format26-653',
);

const LIVE = {
  entityBound: true,
  companyName: 'Zayan Logistics',
  companyAddress: 'Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@zayan.example',
  logoUrl: '',
  shipperLines: ['Live Shipper LLC', 'Chennai, India'],
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali, UAE'],
  notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
  hblNo: 'HBL-F26-653-001',
  jobNumber: 'JOB-AE-11-26-00026',
  referenceNo: 'BK/26/0653',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_26 measured generate', () => {
  it('has measured face 595x842 and issuer chrome (logo kept, no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_26_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_26_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_26_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    // Pin rpm_ref_653 has a top-right logo mark.
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeGreaterThanOrEqual(360);
    expect(chrome.logo!.y + (chrome.logo!.height || 0)).toBeLessThanOrEqual(785);
    expect(chrome.company?.x).toBeGreaterThanOrEqual(300);
    expect(chrome.company?.y).toBeCloseTo(713.5, 0);
    // No invented Printed By / Date / Page (TERMS CONTINUED lives at y≈21.5).
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    // Contact stack stays above legal floor.
    expect(chrome.addressLines.every((l) => l.y >= 645)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 300)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(105.4, 0);
  });

  it(
    'restores pin section borders and stamps B/L + Consignor + For {company}',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_26_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(4000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/MTD BILL OF LADING/i);
      expect(text).toMatch(/B\/L\s*Number/i);
      expect(text).toMatch(/HBL-F26-653-001/);
      expect(text).toMatch(/Consignor/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/For Zayan Logistics/);
      expect(text).toMatch(/Place of acceptance/i);
      expect(text).toMatch(/Freight amount/i);
      expect(text).toMatch(/Freight payable at/i);
      expect(text).toMatch(/Number of Original/i);
      expect(text).toMatch(/Place and date of issue/i);
      expect(text).toMatch(/By accepting this Bill of Lading/i);
      expect(text).toMatch(/TERMS CONTINUED ON BACK HEREOF/i);
      expect(text).toMatch(/DRAFT/);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/Printed Date\s*:/i);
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

      expect(hasRule(822, 20, 575), 'missing top H 822').toBe(true);
      expect(hasRule(797.5, 20, 299), 'missing consignor H 797.5').toBe(true);
      expect(hasRule(713.5, 20, 300), 'missing consignee H 713.5').toBe(true);
      expect(hasRule(640.5, 20, 300), 'missing notify H 640.5').toBe(true);
      expect(hasRule(566.5, 20, 300), 'missing routing H 566.5').toBe(true);
      expect(hasRule(480.5, 20, 575), 'missing cargo top H 480.5').toBe(true);
      expect(hasRule(171.5, 20, 575), 'missing footer top H 171.5').toBe(true);
      expect(hasRule(798.5, 390, 541), 'missing B/L chip top').toBe(true);
      expect(hasRule(785.5, 390, 541), 'missing B/L chip floor').toBe(true);
      expect(hasRule(299.5, 480, 822), 'missing party|legal V 299.5').toBe(true);
      expect(hasRule(20, 37.75, 822.25), 'missing outer left V 20').toBe(true);
      expect(hasRule(575, 37.75, 822.25), 'missing outer right V 575').toBe(true);

      await doc.destroy();
    },
  );
});
