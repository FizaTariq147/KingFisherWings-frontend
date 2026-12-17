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
import { HBL_DRAFT_FORMAT_25_CODE } from './hblDraftFormat25';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format25-643',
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
  hblNo: 'HBL-F25-643-001',
  jobNumber: 'JOB-AE-11-26-00025',
  referenceNo: 'BK/25/0643',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'LIBRA / 12W',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  containerNo: 'CUD89304, FCIU828705, TGHU3344556',
  containerType: "20' DC",
  sealNo: 'SL112233',
  numberOfBls: '3(THREE)',
  executedAt: 'Dubai',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_25 measured generate', () => {
  it('has measured face 595x842 and Delivery Agent chrome (logo kept)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_25_CODE);
    expect(face).toBeTruthy();
    // Pin rpm_ref_643 is a 2-page set (face + blank reverse).
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_25_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_25_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    // Pin rpm_ref_643 has a top-right logo mark.
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeGreaterThanOrEqual(360);
    expect(chrome.logo!.y).toBeGreaterThanOrEqual(740);
    expect(chrome.company?.x).toBeGreaterThanOrEqual(300);
    expect(chrome.company?.y).toBeCloseTo(551.5, 0);
    // No invented Printed By / Date / Page (footnote lives at y≈22).
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    // WEIGHT/MEASUREMENT headers must not be address wipe targets.
    expect(chrome.addressLines.every((l) => l.y >= 520)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 300)).toBe(true);
  });

  it(
    'restores pin section borders and stamps Booking / BL + Delivery Agent',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_25_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(4000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(2);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/BOOKING\s*No/i);
      expect(text).toMatch(/BILL OF LADING\s*No/i);
      expect(text).toMatch(/DELIVERY AGENT/i);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/BK\/25\/0643/);
      expect(text).toMatch(/HBL-F25-643-001/);
      expect(text).toMatch(/PLACE AND DATE OF ISSUE/i);
      expect(text).toMatch(/FREIGHT PAYABLE AT/i);
      expect(text).toMatch(/No OF ORIGINAL B\/Ls/i);
      expect(text).toMatch(/WEIGHT/);
      expect(text).toMatch(/MEASUREMENT/);
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/CUD89304/);
      expect(text).toMatch(/FCIU828705/);
      expect(text).toMatch(/TGHU3344556/);
      expect(text).toMatch(/3\(THREE\)/);
      expect(text).toMatch(/VESSEL VOYAGE/i);
      // Pin has no Printed By strip; footnote must survive.
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/Printed Date\s*:/i);
      expect(text).toMatch(/APPLICABLE ONLY WHEN DOCUMENT USED AS COMBINED TRANSPORT/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');
      expect(text).not.toMatch(/SL345567|ABCU9877666/i);

      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');

      // Section grid restroked after branding wipes (pin rpm_ref_643).
      const paths: number[][] = [];
      for (let i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.constructPath) continue;
        const args = ops.argsArray[i] as [number[], number[], number[]?];
        if (Array.isArray(args?.[1]) && args[1].length >= 4) paths.push(args[1]);
      }
      const hasRule = (a: number, b: number, c: number) =>
        paths.some((coords) => coords.includes(a) && coords.includes(b) && coords.includes(c));

      expect(hasRule(821.5, 20, 575), 'missing top H 821.5').toBe(true);
      expect(hasRule(749.5, 20, 575), 'missing party/booking H 749.5').toBe(true);
      expect(hasRule(597.5, 20, 575), 'missing pre-carriage H 597.5').toBe(true);
      expect(hasRule(506, 20, 575), 'missing particulars H 506').toBe(true);
      expect(hasRule(254, 20, 575), 'missing freight top H 254').toBe(true);
      expect(hasRule(90.5, 20, 575), 'missing issue floor H 90.5').toBe(true);
      expect(hasRule(299.5, 518, 822), 'missing party|agent V 299.5').toBe(true);
      expect(hasRule(300.5, 29, 254), 'missing legal|issue V 300.5').toBe(true);
      expect(hasRule(20, 28.5, 821.5), 'missing outer left V 20').toBe(true);
      expect(hasRule(575, 28.5, 821.5), 'missing outer right V 575').toBe(true);

      await doc.destroy();
    },
  );
});
