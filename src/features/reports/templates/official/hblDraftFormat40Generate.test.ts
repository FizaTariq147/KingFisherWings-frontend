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
import {
  FORMAT_40_LEGAL_CLIP,
  HBL_DRAFT_FORMAT_40_CODE,
} from './hblDraftFormat40';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format40-717',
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
  hblNo: 'HBL-F40-717-001',
  jobNumber: 'JOB-AE-11-40-00040',
  referenceNo: 'BK/40/0717',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_40 measured generate', () => {
  it('has measured face 595x842 and issuer chrome (logo under DRAFT, no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_40_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_40_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_40_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    // Pin rpm_ref_717 has a logo mark @374×712.
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(374, 0);
    expect(chrome.logo!.y).toBeCloseTo(712, 0);
    // Issuer company UNDER the logo (not above).
    expect(chrome.company?.x).toBeCloseTo(380.8, 0);
    expect(chrome.company?.y).toBeCloseTo(690.7, 0);
    // No invented Printed By / Date / Page (would erase AUTHORISED SIGNATORY).
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    // Contact stack stays above Destination Agent floor (H 629.5).
    expect(chrome.addressLines.every((l) => l.y >= 632)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(82.5, 0);
  });

  it(
    'restores pin section borders and stamps DRAFT + parties + For org',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_40_CODE,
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

      expect(text).toMatch(/\bDRAFT\b/);
      expect(text).toMatch(/\bShipper\b/i);
      expect(text).toMatch(/Consignee\s+Address/i);
      expect(text).toMatch(/Notify\s+address/i);
      expect(text).toMatch(/Bill of Lading No/i);
      expect(text).toMatch(/HBL-F40-717-001/);
      expect(text).toMatch(/MTD No/i);
      expect(text).toMatch(/Destination Agent/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/For\s+Zayan Logistics/i);
      expect(text).toMatch(/Place of acceptation/i);
      expect(text).toMatch(/Port of Loading/i);
      expect(text).toMatch(/Port of Discharges/i);
      expect(text).toMatch(/Place of Delivery/i);
      expect(text).toMatch(/Freight and Charges/i);
      expect(text).toMatch(/Per-paid/i);
      expect(text).toMatch(/Number of Origin MTD/i);
      expect(text).toMatch(/Place & Date of Issue/i);
      expect(text).toMatch(/AUTHORISED SIGNATORY/i);
      expect(text).toMatch(/Taken in charge/i);
      expect(text).toMatch(/local bonded warehouse/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/Printed Date\s*:/i);
      expect(text).not.toMatch(/Page\s+\d+\s+of\s+\d+/i);
      expect(text).not.toMatch(/\bBy\s+Zayan Logistics\b/i);
      expect(text).not.toMatch(/MTO\/DGS/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');

      // Legal clause must stay inside clip (left of outer V 575, above H 90.5).
      const legalRe =
        /Taken in charge|MTO in accordance|multimodal transport|one of the MTD|Term and condition|Demurrage|Apparent Good|Loading,\s*the shipper|reshipment or disposal|reserves the night|local bonded|liability towards|^same\./i;
      const legalItems = content.items.filter((item) => {
        if (!('str' in item) || !item.str || !legalRe.test(item.str)) return false;
        const tr = 'transform' in item ? item.transform : null;
        if (!Array.isArray(tr) || tr.length < 6) return false;
        return Number(tr[4]) >= 295 && Number(tr[5]) >= 90 && Number(tr[5]) <= 157;
      });
      expect(legalItems.length).toBeGreaterThan(5);
      for (const item of legalItems) {
        const tr = (item as { transform: number[] }).transform;
        const x = Number(tr[4]);
        const y = Number(tr[5]);
        const w = Number((item as { width?: number }).width || 0);
        expect(y, `legal baseline ${y} below floor`).toBeGreaterThanOrEqual(
          FORMAT_40_LEGAL_CLIP.bottomY - 0.5,
        );
        expect(x + w, `legal end ${x + w} past outer`).toBeLessThanOrEqual(574);
        expect(x, `legal start ${x}`).toBeGreaterThanOrEqual(FORMAT_40_LEGAL_CLIP.x - 1);
      }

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
      expect(hasRule(749.5, 20, 300), 'missing consignee H 749.5').toBe(true);
      expect(hasRule(629.5, 300, 575), 'missing Destination Agent H 629.5').toBe(true);
      expect(hasRule(508.5, 20, 575), 'missing cargo header H 508.5').toBe(true);
      expect(hasRule(185, 20, 575), 'missing cargo floor H 185').toBe(true);
      expect(hasRule(299.5, 530, 822), 'missing party|letterhead V 299.5').toBe(true);
      expect(hasRule(140.5, 185, 508.5), 'missing Container|Package V 140.5').toBe(true);
      expect(hasRule(437.5, 185, 508.5), 'missing Kind|Gross V 437.5').toBe(true);
      expect(hasRule(20, 20, 822), 'missing outer left V 20').toBe(true);
      expect(hasRule(575, 20, 822), 'missing outer right V 575').toBe(true);

      await doc.destroy();
    },
  );
});
