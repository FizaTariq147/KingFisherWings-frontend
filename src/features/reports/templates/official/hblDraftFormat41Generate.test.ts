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
  FORMAT_41_LEGAL_CLIP,
  HBL_DRAFT_FORMAT_41_CODE,
} from './hblDraftFormat41';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format41-721',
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
  hblNo: 'HBL-F41-721-001',
  jobNumber: 'JOB-AE-11-41-00041',
  referenceNo: 'BK/41/0721',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_41 measured generate', () => {
  it('has measured face 595x842 and Delivery Agent chrome (logo, no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_41_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_41_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_41_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    // Pin rpm_ref_721 has a logo mark @357×723 (145×70).
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(357, 0);
    expect(chrome.logo!.y).toBeCloseTo(723, 0);
    expect(chrome.logo!.width).toBeCloseTo(145, 0);
    expect(chrome.logo!.height).toBeCloseTo(70, 0);
    // Org chrome is Delivery Agent (not issuer under logo).
    expect(chrome.company?.x).toBeCloseTo(302, 0);
    expect(chrome.company?.y).toBeCloseTo(638.5, 0);
    // No invented Printed By / Date / Page (would nick outer H 31 / As agents).
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    // Contact stack stays above Place of issue / routing (H 579.5).
    expect(chrome.addressLines.every((l) => l.y >= 615)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 650)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(43.3, 0);
  });

  it(
    'restores pin section borders and stamps DRAFT + parties + By org',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_41_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      // No embedded logo → ~3.9KB; content asserts below carry the pin check.
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/\bDRAFT\b/);
      expect(text).toMatch(/\bShipper\b/i);
      expect(text).toMatch(/\bConsignee\b/i);
      expect(text).toMatch(/Notify\s+Party/i);
      expect(text).toMatch(/Bill of Lading/i);
      expect(text).toMatch(/for combined transport/i);
      expect(text).toMatch(/and port to port shipment/i);
      expect(text).toMatch(/Issued according to ICC/i);
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).toMatch(/B\/L\s*-\s*No/i);
      expect(text).toMatch(/HBL-F41-721-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/By\s+Zayan Logistics/i);
      expect(text).toMatch(/Place of receipt/i);
      expect(text).toMatch(/Port of loading/i);
      expect(text).toMatch(/Port of discharge/i);
      expect(text).toMatch(/Freight payable at/i);
      expect(text).toMatch(/OCEANFREIGHT AND CHARGES/i);
      expect(text).toMatch(/For and on behalf of/i);
      expect(text).toMatch(/As agents only/i);
      expect(text).toMatch(/Received for shipment/i);
      expect(text).toMatch(/which being accomplished/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/Printed Date\s*:/i);
      expect(text).not.toMatch(/Page\s+\d+\s+of\s+\d+/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');

      // Legal clause must stay inside clip (left of outer V 575, above place/date).
      const legalRe =
        /Received for shipment|Lading continued|agents has signed|which being accomplished/i;
      const legalItems = content.items.filter((item) => {
        if (!('str' in item) || !item.str || !legalRe.test(item.str)) return false;
        const tr = 'transform' in item ? item.transform : null;
        if (!Array.isArray(tr) || tr.length < 6) return false;
        return Number(tr[4]) >= 295 && Number(tr[5]) >= 115 && Number(tr[5]) <= 169;
      });
      expect(legalItems.length).toBeGreaterThan(2);
      for (const item of legalItems) {
        const tr = (item as { transform: number[] }).transform;
        const x = Number(tr[4]);
        const y = Number(tr[5]);
        const w = Number((item as { width?: number }).width || 0);
        expect(y, `legal baseline ${y} below floor`).toBeGreaterThanOrEqual(
          FORMAT_41_LEGAL_CLIP.bottomY - 0.5,
        );
        expect(x + w, `legal end ${x + w} past outer`).toBeLessThanOrEqual(574);
        expect(x, `legal start ${x}`).toBeGreaterThanOrEqual(FORMAT_41_LEGAL_CLIP.x - 1);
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

      expect(hasRule(805, 20, 575), 'missing top H 805').toBe(true);
      expect(hasRule(732.5, 20, 300), 'missing consignee H 732.5').toBe(true);
      expect(hasRule(657.5, 20, 575), 'missing notify/agent H 657.5').toBe(true);
      expect(hasRule(494.5, 20, 575), 'missing cargo header H 494.5').toBe(true);
      expect(hasRule(169, 20, 575), 'missing freight H 169').toBe(true);
      expect(hasRule(92.5, 20, 575), 'missing signature floor H 92.5').toBe(true);
      expect(hasRule(299.5, 495, 805), 'missing party|letterhead V 299.5').toBe(true);
      expect(hasRule(20, 31, 805), 'missing outer left V 20').toBe(true);
      expect(hasRule(575, 31, 805), 'missing outer right V 575').toBe(true);

      await doc.destroy();
    },
  );
});
