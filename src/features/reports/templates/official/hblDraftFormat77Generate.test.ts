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
  FORMAT_77_DELIVERY_AGENT_LABEL,
  FORMAT_77_LEGAL_CLIP,
  FORMAT_77_LOGO_BOX,
  HBL_DRAFT_FORMAT_77_CODE,
} from './hblDraftFormat77';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format77-1225',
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
  hblNo: 'HBL-F77-1225-001',
  jobNumber: 'JOB-AE-11-77-00077',
  referenceNo: 'BK/77/1225',
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  measurement: '24',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  containerNo: "ABCU9877666 - 20' DC",
  sealNo: 'SL345566',
  containerType: 'FCL',
  incoterm: 'FREIGHT PREPAID / ALL DESTINATION CHARGES ARE CONSIGNEE\'S ACCOUNT',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_77 measured generate', () => {
  it('has measured face 595x842 and logo + left Delivery Agent chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_77_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_77_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_77_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_77_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_77_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_77_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_77_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(30, 0);
    expect(chrome.company?.y).toBeCloseTo(76.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 45)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 88)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(90.5, 0);
    expect(chrome.signatureBy?.x).toBeCloseTo(457.8, 0);
    expect(FORMAT_77_DELIVERY_AGENT_LABEL.y).toBeGreaterThan(chrome.company!.y);
  });

  it(
    'restores borders, wraps legal, stamps Delivery Agent/parties/MTD/BOOKING/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_77_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      expect(generated!.blob.size).toBeLessThan(4000_000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/MULTIMODAL TRANSPORT DOCUMENT/i);
      expect(text).toMatch(/Consignor\/Shipper/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify/i);
      expect(text).toMatch(/Delivery Agent Details/i);
      expect(text).toMatch(/HBL-F77-1225-001/);
      expect(text).toMatch(/BK\/77\/1225/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/FOR\s+Zayan Logistics/i);
      expect(text).toMatch(/NIL MARKS/i);
      expect(text).toMatch(/125\s*PACKAGES/i);
      expect(text).toMatch(/STC:\s*VALVE MATERIALS/i);
      expect(text).toMatch(/ABCU9877666/i);
      expect(text).toMatch(/FREIGHT PREPAID/i);
      expect(text).toMatch(/Taken in charge/i);
      expect(text).toMatch(/MTD\(s\) must be\s+surrendered|MTD must be\s+surrendered/i);
      expect(text).toMatch(/Place of Receipt/i);
      expect(text).toMatch(/CHENNAI/i);
      expect(text).toMatch(/JEBEL\s*ALI/i);
      expect(text).toMatch(/Authorised Signatory/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/B\/EXP\/19\/0254/i);
      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/AL NASER/i);

      type TextItem = { str: string; x: number; y: number; w: number; fontSize: number };
      const items: TextItem[] = content.items
        .filter((item) => 'str' in item && item.str)
        .map((item) => {
          const tr = (item as { transform: number[] }).transform;
          return {
            str: String((item as { str: string }).str),
            x: Number(tr[4]),
            y: Number(tr[5]),
            w: Number((item as { width?: number }).width || 0),
            fontSize: Math.abs(Number(tr[3] || tr[0] || FORMAT_77_LEGAL_CLIP.size)),
          };
        });

      const titleCrowd = items.filter(
        (t) => /Zayan Logistics|QuickParcel|ops@zayan/i.test(t.str) && t.y > 760,
      );
      expect(titleCrowd.length).toBe(0);

      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 90 && t.y > 60,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeLessThan(200);
      }

      const hubTel = items.filter(
        (t) =>
          /QuickParcel|TEL:\s*\+971|EMAIL:\s*ops@zayan/i.test(t.str) &&
          t.y < 88 &&
          t.y >= 45 &&
          t.x < 200,
      );
      expect(hubTel.length).toBeGreaterThanOrEqual(1);

      const mtdItems = items.filter((t) => /HBL-F77-1225-001/i.test(t.str));
      expect(mtdItems.length).toBeGreaterThanOrEqual(1);
      for (const t of mtdItems) {
        expect(t.x).toBeGreaterThanOrEqual(400);
        expect(t.y).toBeGreaterThan(780);
      }

      const legal = items.filter(
        (t) =>
          t.y >= FORMAT_77_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_77_LEGAL_CLIP.topY + 1 &&
          t.x >= FORMAT_77_LEGAL_CLIP.x - 2 &&
          /Taken in charge|MTD|surrendered|accomplished/i.test(t.str),
      );
      expect(legal.length).toBeGreaterThanOrEqual(2);
      const legalYs = [...new Set(legal.map((t) => Math.round(t.y * 10) / 10))].sort(
        (a, b) => b - a,
      );
      for (let i = 0; i < legalYs.length - 1; i++) {
        expect(legalYs[i] - legalYs[i + 1]).toBeGreaterThanOrEqual(
          FORMAT_77_LEGAL_CLIP.size,
        );
      }
      for (const t of legal) {
        expect(t.x + t.w).toBeLessThanOrEqual(575);
      }

      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'pin has logo — expect paintImageXObject').toBeGreaterThanOrEqual(1);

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

      expect(hasH(805, 20, 575), 'missing top H 805').toBe(true);
      expect(hasH(730.5, 20, 327), 'missing Shipper floor H 730.5').toBe(true);
      expect(hasH(576.5, 20, 575), 'missing Notify/routing H 576.5').toBe(true);
      expect(hasV(327.5, 492, 804), 'missing party|legal V 327.5').toBe(true);
      expect(hasV(143.5, 493, 576), 'missing routing V 143.5').toBe(true);
      // Pin has no cargo body Vs — do not invent them.
      const cargoInvented = segs.some(
        (s) =>
          Math.abs(s.x1 - s.x2) < 0.6 &&
          Math.abs(s.x1 - 200) < 1 &&
          Math.min(s.y1, s.y2) > 200 &&
          Math.max(s.y1, s.y2) < 460,
      );
      expect(cargoInvented).toBe(false);

      await doc.destroy();
    },
  );
});
