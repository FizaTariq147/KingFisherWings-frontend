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
import { HBL_DRAFT_FORMAT_27_CODE } from './hblDraftFormat27';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format27-655',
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
  hblNo: 'HBL-F27-655-001',
  jobNumber: 'JOB-AE-11-27-00027',
  referenceNo: 'BK/27/0655',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_27 measured generate', () => {
  it('has measured face 595x842 and issuer chrome (logo kept, no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_27_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_27_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_27_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    // Pin rpm_ref_655 has a logo mark @301×685.
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeGreaterThanOrEqual(301);
    expect(chrome.logo!.y).toBeCloseTo(685.1, 0);
    // Issuer company right of logo (not delivery-agent @614.5).
    expect(chrome.company?.x).toBeGreaterThanOrEqual(400);
    expect(chrome.company?.y).toBeCloseTo(749.5, 0);
    // No invented Printed By / Date / Page.
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    // Contact stack stays above LCL-FCL / delivery-agent floor.
    expect(chrome.addressLines.every((l) => l.y >= 645)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    // Must not wipe routing "No.of Original" @ y≈556.5.
    expect(chrome.addressLines.every((l) => l.y > 600)).toBe(true);
  });

  it(
    'restores pin section borders and stamps B/L + Ref + parties',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_27_CODE,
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

      expect(text).toMatch(/Shipper/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify Party/i);
      expect(text).toMatch(/B\/L\s*No/i);
      expect(text).toMatch(/HBL-F27-655-001/);
      expect(text).toMatch(/Ref\s*No/i);
      expect(text).toMatch(/BK\/27\/0655/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/Not negotiable/i);
      expect(text).toMatch(/Place of Receipt/i);
      expect(text).toMatch(/Port of Loading/i);
      expect(text).toMatch(/Place of Delivery/i);
      expect(text).toMatch(/No\.?\s*of\s*Original/i);
      expect(text).toMatch(/Type of Service/i);
      expect(text).toMatch(/Freight and Charges/i);
      expect(text).toMatch(/Freight Payable At/i);
      expect(text).toMatch(/Place and Date of issue/i);
      expect(text).toMatch(/For and behalf of Carrier/i);
      expect(text).toMatch(/DRAFT BL/);
      expect(text).toMatch(/For delivery of the goods apply to/i);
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

      expect(hasRule(821.5, 20, 575), 'missing top H 821.5').toBe(true);
      expect(hasRule(746.5, 20, 300), 'missing consignee H 746.5').toBe(true);
      expect(hasRule(670.5, 20, 300), 'missing notify H 670.5').toBe(true);
      expect(hasRule(592.5, 20, 299), 'missing routing H 592.5').toBe(true);
      expect(hasRule(565.5, 20, 575), 'missing vessel H 565.5').toBe(true);
      expect(hasRule(239, 20, 574), 'missing footer top H 239').toBe(true);
      expect(hasRule(816, 387.8, 574.3), 'missing B/L chip top').toBe(true);
      expect(hasRule(786, 387.8, 574.3), 'missing B/L chip floor').toBe(true);
      expect(hasRule(300, 515.5, 821.5), 'missing party|agent V 300').toBe(true);
      expect(hasRule(20, 28, 821.5), 'missing outer left V 20').toBe(true);
      expect(hasRule(575, 28, 821.5), 'missing outer right V 575').toBe(true);

      await doc.destroy();
    },
  );
});
