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
  FORMAT_69_DELIVERY_AGENT_LABEL,
  FORMAT_69_LOGO_BOX,
  HBL_DRAFT_FORMAT_69_CODE,
} from './hblDraftFormat69';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format69-931',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const LIVE = {
  entityBound: true,
  companyName: 'Zayan Logistics',
  companyAddress: 'QuickParcel hub, Dubai Airport Free Zone, Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@zayan.example',
  logoUrl: TINY_PNG,
  shipperLines: ['Live Shipper LLC', 'Chennai, India'],
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali, UAE'],
  notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
  hblNo: 'HBL-F69-931-001',
  jobNumber: 'JOB-AE-11-69-00069',
  referenceNo: 'BK/69/0931',
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
  vesselFlight: 'EVERGREEN MARINE / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_69 measured generate', () => {
  it('has measured face 595x842 and logo + left Delivery Agent chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_69_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_69_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_69_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_69_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_69_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_69_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_69_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(23, 0);
    expect(chrome.company?.y).toBeCloseTo(166.4, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 120)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 178)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(72.5, 0);
    expect(chrome.signatureBy?.x).toBeCloseTo(441.1, 0);
    expect(FORMAT_69_DELIVERY_AGENT_LABEL.y).toBeGreaterThan(chrome.company!.y);
  });

  it(
    'restores borders, stamps DRAFT/NOT NEGOTIABLE/Delivery Agent/parties/BL/routing/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_69_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      expect(generated!.blob.size).toBeLessThan(4000_000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(2);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/MULTIMODAL TRANSPORT DOCUMENT/i);
      expect(text).toMatch(/NOT NEGOTIABLE/i);
      expect(text).toMatch(/\bDRAFT\b/);
      expect(text).toMatch(/Consignor/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify Party/i);
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).toMatch(/HBL-F69-931-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/For\s*:?\s*Zayan Logistics/i);
      expect(text).toMatch(/Place of Receipt/i);
      expect(text).toMatch(/Port of Loading/i);
      expect(text).toMatch(/Port of Discharge/i);
      expect(text).toMatch(/CHENNAI/i);
      expect(text).toMatch(/JEBEL\s*ALI/i);
      expect(text).toMatch(/Authorised Signatory/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/PLMAAJEA00081/i);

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

      const titleCrowd = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y > 780,
      );
      expect(titleCrowd.length).toBe(0);

      const logoCellOrg = items.filter(
        (t) =>
          /Zayan Logistics|QuickParcel|ops@zayan/i.test(t.str) &&
          t.x >= 300 &&
          t.y >= 612 &&
          t.y <= 750,
      );
      expect(logoCellOrg.length).toBe(0);

      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 175 && t.y > 150,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeLessThan(200);
      }

      const blItems = items.filter((t) => /HBL-F69-931-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(300);
        expect(t.y).toBeGreaterThan(530);
        expect(t.y).toBeLessThan(550);
      }

      const draft = items.filter((t) => /^DRAFT$/i.test(t.str.trim()));
      expect(draft.length).toBeGreaterThanOrEqual(1);
      for (const t of draft) {
        expect(t.x).toBeGreaterThan(480);
        expect(t.y).toBeGreaterThan(790);
      }

      const pods = items.filter(
        (t) => /JEBEL\s*ALI/i.test(t.str) && t.y > 500 && t.y < 520 && t.x < 300,
      );
      expect(pods.length).toBeGreaterThanOrEqual(1);
      for (const t of pods) {
        expect(t.x + t.w).toBeLessThanOrEqual(300);
      }

      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'logoUrl data-url must paint into logo slot').toBeGreaterThanOrEqual(1);

      type Seg = { x1: number; y1: number; x2: number; y2: number };
      const segs: Seg[] = [];
      for (let i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.constructPath) continue;
        const args = ops.argsArray[i] as [number[], number[], number[]?];
        const c = args?.[1];
        if (!Array.isArray(c) || c.length < 4) continue;
        for (let j = 0; j + 3 < c.length; j += 2) {
          const x1 = Number(c[j]);
          const y1 = Number(c[j + 1]);
          const x2 = Number(c[j + 2]);
          const y2 = Number(c[j + 3]);
          if ([x1, y1, x2, y2].some((n) => Number.isNaN(n))) continue;
          segs.push({ x1, y1, x2, y2 });
        }
      }
      const hasH = (y: number, xMin: number, xMax: number) =>
        segs.some(
          (s) =>
            Math.abs(s.y1 - y) < 0.6 &&
            Math.abs(s.y2 - y) < 0.6 &&
            Math.min(s.x1, s.x2) <= xMin + 2 &&
            Math.max(s.x1, s.x2) >= xMax - 2,
        );
      const hasV = (x: number, yMin: number, yMax: number) =>
        segs.some(
          (s) =>
            Math.abs(s.x1 - x) < 0.6 &&
            Math.abs(s.x2 - x) < 0.6 &&
            Math.min(s.y1, s.y2) <= yMin + 2 &&
            Math.max(s.y1, s.y2) >= yMax - 2,
        );

      expect(hasH(790.5, 20, 575), 'missing top H 790.5').toBe(true);
      expect(hasH(716.5, 20, 299), 'missing Consignor floor H 716.5').toBe(true);
      expect(hasH(562.5, 20, 575), 'missing routing H 562.5').toBe(true);
      expect(hasV(298.5, 507, 790), 'missing party|logo V 298.5').toBe(true);
      expect(hasV(161.5, 507, 562), 'missing routing V 161.5').toBe(true);

      await doc.destroy();
    },
  );
});
