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
import { HBL_DRAFT_FORMAT_36_CODE } from './hblDraftFormat36';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format36-703',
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
  hblNo: 'HBL-F36-703-001',
  jobNumber: 'JOB-AE-11-36-00036',
  referenceNo: 'BK/36/0703',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_36 measured generate', () => {
  it('has measured face 594x842 and issuer chrome (logo kept, no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_36_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(594);
    expect(face!.heightPt).toBeCloseTo(841.9, 0);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_36_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_36_CODE,
      widthPt: 594,
      heightPt: 841.9,
      rotateDeg: 0,
    });
    // Pin rpm_ref_703 has a logo mark @301.3×623.4.
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(301.3, 0);
    expect(chrome.logo!.y).toBeCloseTo(623.4, 0);
    // Issuer company ABOVE the logo (not under @612.4).
    expect(chrome.company?.x).toBeCloseTo(309.4, 0);
    expect(chrome.company?.y).toBeCloseTo(712.5, 0);
    // No invented Printed By / Date / Page.
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    // Contact stack stays above legal floor (H 604.5).
    expect(chrome.addressLines.every((l) => l.y >= 610)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 400)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(131.3, 0);
  });

  it(
    'restores pin section borders and stamps B/L + Ref + parties + For org',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_36_CODE,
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

      expect(text).toMatch(/Consignor\s*\/\s*Shipper/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify Address/i);
      expect(text).toMatch(/B\/L\s*NO/i);
      expect(text).toMatch(/HBL-F36-703-001/);
      expect(text).toMatch(/Shipment Reference No/i);
      expect(text).toMatch(/BK\/36\/0703/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/For\s+Zayan Logistics/i);
      expect(text).toMatch(/Place of Acceptance/i);
      expect(text).toMatch(/Port of Loading/i);
      expect(text).toMatch(/Place of Delivery/i);
      expect(text).toMatch(/Number of original MTD/i);
      expect(text).toMatch(/Freight Payable at/i);
      expect(text).toMatch(/Place and Date of Issue/i);
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).toMatch(/Authorized Signatory/i);
      expect(text).toMatch(/Taken in charge/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/Printed Date\s*:/i);
      expect(text).not.toMatch(/Page\s+\d+\s+of\s+\d+/i);
      expect(text).not.toMatch(/INDIA\s*PVT\s*LTD/i);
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

      expect(hasRule(781.3, 15.2, 583.3), 'missing top H 781.3').toBe(true);
      expect(hasRule(593.1, 15.2, 299.3), 'missing notify H 593.1').toBe(true);
      expect(hasRule(418.5, 15.2, 583.3), 'missing cargo header H 418.5').toBe(true);
      expect(hasRule(201.9, 15.2, 583.3), 'missing cargo floor H 201.9').toBe(true);
      expect(hasRule(148, 16.6, 581.3), 'missing footer H 148').toBe(true);
      expect(hasRule(299.3, 418.2, 781.3), 'missing party|letterhead V 299.3').toBe(true);
      expect(hasRule(506.2, 201.6, 418.2), 'missing Gross|Measurement V 506.2').toBe(true);
      expect(hasRule(429.7, 201.6, 418.2), 'missing Desc|Gross V 429.7').toBe(true);
      expect(hasRule(15.2, 27.3, 781.3), 'missing outer left V 15.2').toBe(true);
      expect(hasRule(583.3, 27.3, 781.3), 'missing outer right V 583.3').toBe(true);

      await doc.destroy();
    },
  );
});
