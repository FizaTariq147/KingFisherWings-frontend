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
  FORMAT_46_LEGAL_CLIP,
  FORMAT_46_LOGO_BOX,
  HBL_DRAFT_FORMAT_46_CODE,
} from './hblDraftFormat46';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format46-781',
);

/** 1×1 PNG — proves logo slot paints when logoUrl is present. */
const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const LIVE = {
  entityBound: true,
  companyName: 'Zayan Logistics',
  companyAddress: 'QuickParcel hub, Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@zayan.example',
  logoUrl: TINY_PNG,
  shipperLines: ['Live Shipper LLC', 'Chennai, India'],
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali, UAE'],
  notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
  hblNo: 'HBL-F46-781-001',
  jobNumber: 'JOB-AE-11-46-00046',
  referenceNo: 'BK/46/0781',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_46 measured generate', () => {
  it('has measured face 595x842 and logo + Delivery Agent chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_46_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_46_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_46_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_46_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_46_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_46_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_46_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(317, 0);
    expect(chrome.company?.y).toBeCloseTo(580.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 550)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 590)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 314)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(93.5, 0);
  });

  it(
    'restores borders, wraps RECEIVED left of content right, stamps DRAFT/parties/BL/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_46_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/\bDRAFT\b/);
      expect(text).toMatch(/COMBINED TRANSPORT DOCUMENT BILL OF LADING/i);
      expect(text).toMatch(/HBL-F46-781-001/);
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).toMatch(/Shipper/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify Party/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/Received by the carrier/i);
      expect(text).toMatch(/For Zayan Logistics/i);
      expect(text).toMatch(/Place of Issue of B\/L/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/Printed Date\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');
      expect(text).not.toMatch(/4G\s*LOGISTICS/i);
      expect(text).not.toMatch(/AL NASER/i);

      type TextItem = { str: string; x: number; y: number; w: number };
      const items: TextItem[] = content.items
        .filter((item) => 'str' in item && item.str)
        .map((item) => {
          const tr = (item as { transform: number[] }).transform;
          return {
            str: String((item as { str: string }).str),
            x: Number(tr[4]),
            y: Number(tr[5]),
            w: Number((item as { width?: number }).width || 0),
          };
        });

      // Delivery Agent org right of V 313.5.
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 590 && t.y > 560,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(314);
        expect(t.x + t.w).toBeLessThanOrEqual(565);
      }

      // BL value in chip.
      const blItems = items.filter((t) => /HBL-F46-781-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(440);
        expect(t.y).toBeGreaterThan(760);
      }

      // RECEIVED glyphs stay inside legal clip (not past content right).
      const legal = items.filter(
        (t) =>
          t.y >= FORMAT_46_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_46_LEGAL_CLIP.topY + 1 &&
          /Received|carriage|BILL OF LADING|Merchant|WITNESS|negotiable|surrender/i.test(
            t.str,
          ),
      );
      expect(legal.length).toBeGreaterThanOrEqual(3);
      for (const t of legal) {
        expect(t.x, `legal start ${t.str}`).toBeGreaterThanOrEqual(
          FORMAT_46_LEGAL_CLIP.x - 1,
        );
        expect(t.x + t.w, `legal end ${t.str}`).toBeLessThanOrEqual(564);
      }

      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'logoUrl data-url must paint into logo slot').toBeGreaterThanOrEqual(1);

      const paths: number[][] = [];
      for (let i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.constructPath) continue;
        const args = ops.argsArray[i] as [number[], number[], number[]?];
        if (Array.isArray(args?.[1]) && args[1].length >= 4) paths.push(args[1]);
      }
      const hasRule = (a: number, b: number, c: number) =>
        paths.some((coords) => coords.includes(a) && coords.includes(b) && coords.includes(c));

      expect(hasRule(794, 59.8, 565.3) || hasRule(794, 60, 565), 'missing title floor H 794').toBe(
        true,
      );
      expect(hasRule(600.5, 314, 565), 'missing agent top H 600.5').toBe(true);
      expect(hasRule(514.5, 60, 565), 'missing routing floor H 514.5').toBe(true);
      expect(hasRule(206.5, 60, 565), 'missing legal top H 206.5').toBe(true);
      expect(hasRule(127.5, 60, 565), 'missing issue floor H 127.5').toBe(true);
      expect(hasRule(313.5, 482, 794), 'missing party|agent V 313.5').toBe(true);

      await doc.destroy();
    },
  );
});
