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
  FORMAT_107_LOGO_BOX,
  FORMAT_107_RECEIVED_CLIP,
  HBL_DRAFT_FORMAT_107_CODE,
} from './hblDraftFormat107';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format107-1137',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const LIVE = {
  entityBound: true,
  companyName: 'Zayan Logistics',
  companyAddress: 'QuickParcel hub, Dubai Airport Free Zone, Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'oliviacontentmarketing@gmail.com',
  logoUrl: TINY_PNG,
  shipperLines: ['Live Shipper LLC', 'Chennai, India'],
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali, UAE'],
  notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
  hblNo: 'HBL-F107-1137-001',
  jobNumber: 'JOB-AE-11-107-00107',
  referenceNo: 'REF/107/1137',
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
  vesselFlight: 'CMA CGM / 9807',
  pieces: '125',
  grossWeight: '18000',
  measurement: '24',
  commodity: 'VALVE MATERIALS FOR MACHINERY PARTS',
  marks: 'NIL MARKS',
  containerNo: "ABCU9877666 - 20' DC",
  sealNo: 'SL345566',
  incoterm: 'FOB',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_107 measured generate', () => {
  it('has measured face 595x842x1 and logo-only chrome (no under-logo org / Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_107_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_107_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_107_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_107_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_107_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_107_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_107_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company).toBeNull();
    expect(chrome.addressLines.length).toBe(0);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
  });

  it(
    'restores borders, wraps legal, stamps parties/BL/routing/cargo/logo (no under-logo org)',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_107_CODE,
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

      expect(text).toMatch(/BILL\s+OF\s+LADING/i);
      expect(text).toMatch(/Shipper/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify/i);
      expect(text).toMatch(/HBL-F107-1137-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/AS CARRIER/i);
      expect(text).toMatch(/LAW AND JURISDICTION CLAUSE/i);
      expect(text).toMatch(/CHENNAI/i);
      expect(text).toMatch(/JEBEL\s*ALI/i);
      expect(text).toMatch(/CMA CGM/i);
      expect(text).toMatch(/9807/);
      expect(text).toMatch(/VALVE MATERIALS/i);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/FOB/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/NSAJED85630124277/i);
      expect(text).not.toMatch(/CAP SAN JUAN/i);
      expect(text).not.toMatch(/GENERAL CARGO/i);
      expect(text).not.toMatch(/TTNU0712894/i);
      // Org must NOT appear as under-logo / agent invent — pin has logo only.
      expect(text).not.toMatch(/Zayan Logistics/);
      expect(text).not.toMatch(/QuickParcel/);
      expect(text).not.toMatch(/\+971541266616/);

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
            fontSize: Math.abs(Number(tr[3] || tr[0] || FORMAT_107_RECEIVED_CLIP.size)),
          };
        });

      const bl = items.filter((t) => /HBL-F107-1137-001/i.test(t.str));
      expect(bl.length).toBeGreaterThanOrEqual(1);
      for (const t of bl) {
        expect(t.x).toBeGreaterThanOrEqual(440);
        expect(t.y).toBeGreaterThan(790);
      }

      const notify = items.filter((t) => /Live Notify LLC/i.test(t.str));
      expect(notify.length).toBeGreaterThanOrEqual(1);
      for (const t of notify) {
        expect(t.x).toBeLessThan(300);
        expect(t.y).toBeGreaterThan(575);
        expect(t.y).toBeLessThan(650);
      }

      const law = items.filter(
        (t) =>
          t.y >= FORMAT_107_RECEIVED_CLIP.bottomY - 1 &&
          t.y <= FORMAT_107_RECEIVED_CLIP.topY + 1 &&
          t.x >= FORMAT_107_RECEIVED_CLIP.x - 2 &&
          t.x < 575 &&
          /Received by the Carrier|must be surrendered|In WITNESS|unknown to the Carrier/i.test(
            t.str,
          ),
      );
      expect(law.length).toBeGreaterThanOrEqual(2);
      for (const t of law) {
        expect(t.x + t.w).toBeLessThan(575);
        expect(t.y).toBeGreaterThan(FORMAT_107_RECEIVED_CLIP.bottomY - 2);
      }

      const asCarrier = items.filter((t) => /^AS CARRIER$/i.test(t.str));
      expect(asCarrier.length).toBeGreaterThanOrEqual(1);
      for (const t of asCarrier) {
        expect(t.x).toBeLessThan(100);
        expect(t.y).toBeGreaterThan(85);
        expect(t.y).toBeLessThan(100);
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

      expect(hasH(820.5, 20, 300), 'missing Shipper top H 820.5').toBe(true);
      expect(hasH(736.5, 20, 300), 'missing party H 736.5').toBe(true);
      expect(hasH(569.5, 20, 575), 'missing routing H 569.5').toBe(true);
      expect(hasH(184.5, 20, 575), 'missing freight H 184.5').toBe(true);
      expect(hasV(300.5, 570, 700), 'missing party|legal V 300.5').toBe(true);
      // Pin has NO outer page Vs — do not invent them.
      expect(hasV(20, 20, 800), 'invented outer V 20').toBe(false);
      expect(hasV(575, 20, 800), 'invented outer V 575').toBe(false);

      await doc.destroy();
    },
  );
});
