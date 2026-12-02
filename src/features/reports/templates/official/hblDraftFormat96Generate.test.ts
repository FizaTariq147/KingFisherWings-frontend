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
  FORMAT_96_DELIVERY_CONTACT_LABEL,
  FORMAT_96_LEGAL_CLIP,
  FORMAT_96_LOGO_BOX,
  HBL_DRAFT_FORMAT_96_CODE,
} from './hblDraftFormat96';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format96-1077',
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
  hblNo: 'HBL-F96-1077-001',
  jobNumber: 'JOB-AE-11-96-00096',
  referenceNo: 'REF/96/1077',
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
  incoterm: "FREIGHT PREPAID / ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_96 measured generate', () => {
  it('has measured face 595x842x1 and logo + For delivery chrome (no Printed By / logo-cell org)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_96_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_96_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_96_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_96_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_96_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_96_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_96_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(304, 0);
    expect(chrome.company?.y).toBeCloseTo(555.5, 0);
    // Org must NOT sit in logo cell (y 614–746).
    expect(chrome.company?.y).toBeLessThan(600);
    expect(FORMAT_96_DELIVERY_CONTACT_LABEL.y).toBeGreaterThan(chrome.company!.y);
    expect(chrome.signatureBy?.x).toBeCloseTo(378, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(70.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 520)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 565)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => (l.width || 0) >= 260)).toBe(true);
  });

  it(
    'restores borders, wraps Dispute legal, stamps DRAFT/For delivery/parties/BL/routing/cargo/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_96_CODE,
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

      expect(text).toMatch(/COMBINED TRANSPORT PORT TO PORT/i);
      expect(text).toMatch(/\bDRAFT\b/);
      expect(text).toMatch(/Shipper/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/\bNotify\b/i);
      expect(text).toMatch(/For delivery please contact/i);
      expect(text).toMatch(/B\/L Number/i);
      expect(text).toMatch(/HBL-F96-1077-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*oliviacontentmarketing@gmail\.com/i);
      expect(text).toMatch(/Dispute Resolution Clause/i);
      expect(text).toMatch(/Sri Lankan law/i);
      expect(text).toMatch(/Place of Receipt/i);
      expect(text).toMatch(/Port of Loading/i);
      expect(text).toMatch(/Port of Discharge/i);
      expect(text).toMatch(/CHENNAI/i);
      expect(text).toMatch(/JEBEL\s*ALI/i);
      expect(text).toMatch(/CMA CGM/i);
      expect(text).toMatch(/9807/);
      expect(text).toMatch(/STC:\s*VALVE MATERIALS/i);
      expect(text).toMatch(/FREIGHT PREPAID/i);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/SL345566/);
      expect(text).toMatch(/125\s*PACKAGES/i);
      expect(text).toMatch(/^[\s\S]*By:[\s\S]*Zayan Logistics/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/PLMAAJEA00081/i);
      expect(text).not.toMatch(/\bBy Zayan Logistics\b/i);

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
            fontSize: Math.abs(Number(tr[3] || tr[0] || FORMAT_96_LEGAL_CLIP.size)),
          };
        });

      const bl = items.filter((t) => /HBL-F96-1077-001/i.test(t.str));
      expect(bl.length).toBeGreaterThanOrEqual(1);
      for (const t of bl) {
        expect(t.x).toBeGreaterThanOrEqual(350);
        expect(t.y).toBeGreaterThan(780);
      }

      // Org only in For delivery band — not in logo cell (~614–746).
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 565 && t.y > 540,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(301);
        expect(t.y).toBeLessThan(566);
        expect(t.y).toBeGreaterThan(520);
      }
      const logoCellOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y >= 614 && t.y <= 746 && t.x >= 300,
      );
      expect(logoCellOrg.length).toBe(0);

      const sigOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y >= 60 && t.y <= 80,
      );
      expect(sigOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of sigOrg) {
        expect(t.x).toBeGreaterThanOrEqual(360);
      }

      const legal = items.filter(
        (t) =>
          t.y >= FORMAT_96_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_96_LEGAL_CLIP.topY + 1 &&
          t.x >= FORMAT_96_LEGAL_CLIP.x - 2 &&
          t.x < 214 &&
          /Bill of Lading Contract|Sri Lankan law|arbitration|Cl\.22 overleaf/i.test(t.str),
      );
      expect(legal.length).toBeGreaterThanOrEqual(2);
      for (const t of legal) {
        expect(t.x + t.w).toBeLessThan(214.5);
        expect(t.fontSize).toBeGreaterThanOrEqual(5);
        expect(t.y).toBeGreaterThanOrEqual(FORMAT_96_LEGAL_CLIP.bottomY - 0.5);
      }
      const legalYs = [...new Set(legal.map((t) => Math.round(t.y * 10) / 10))].sort(
        (a, b) => b - a,
      );
      for (let i = 0; i < legalYs.length - 1; i++) {
        expect(legalYs[i] - legalYs[i + 1]).toBeGreaterThanOrEqual(5);
      }

      // Exchange Rate value cell must stay empty (no pin spill / wrapped orphans).
      expect(text).toMatch(/Exchange Rate/i);
      const exchangeOrphans = items.filter(
        (t) =>
          t.x >= 214 &&
          t.x < 286 &&
          t.y >= 118 &&
          t.y <= 175 &&
          !/^Exchange Rate$/i.test(t.str.trim()),
      );
      expect(exchangeOrphans.map((t) => t.str)).toEqual([]);

      // Excess Value fits inside its cell (left of V 214.5, above H 92.5).
      expect(text).toMatch(/Excess Value Description/i);
      expect(text).toMatch(/on reverse side/i);
      const excess = items.filter(
        (t) =>
          /Excess Value|on reverse side|Clause 6\(5\)/i.test(t.str) &&
          t.y >= 92 &&
          t.y <= 116,
      );
      expect(excess.length).toBeGreaterThanOrEqual(1);
      for (const t of excess) {
        expect(t.x).toBeGreaterThanOrEqual(20);
        expect(t.x + t.w).toBeLessThan(214.5);
        expect(t.y).toBeGreaterThan(92.5);
        expect(t.y).toBeLessThan(116.5);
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

      expect(hasH(804.5, 20, 575), 'missing top H 804.5').toBe(true);
      expect(hasH(576.5, 20, 575), 'missing routing H 576.5').toBe(true);
      expect(hasH(492.5, 20, 575), 'missing cargo header H 492.5').toBe(true);
      expect(hasH(116.5, 20, 575), 'missing Excess Value top H 116.5').toBe(true);
      expect(hasH(92.5, 20, 214), 'missing Excess Value floor H 92.5').toBe(true);
      expect(hasV(299.5, 492, 730), 'missing party|agent V 299.5').toBe(true);
      expect(hasV(160.5, 493, 576), 'missing routing V 160.5').toBe(true);
      expect(hasV(214.5, 93, 190), 'missing Dispute|Exchange V 214.5').toBe(true);
      // Pin has no outer page Vs — do not invent a double border box.
      const outerV20 = segs.filter(
        (s) =>
          Math.abs(s.x1 - 20) < 0.6 &&
          Math.abs(s.x2 - 20) < 0.6 &&
          Math.max(s.y1, s.y2) - Math.min(s.y1, s.y2) > 400,
      );
      const outerV575 = segs.filter(
        (s) =>
          Math.abs(s.x1 - 575) < 0.6 &&
          Math.abs(s.x2 - 575) < 0.6 &&
          Math.max(s.y1, s.y2) - Math.min(s.y1, s.y2) > 400,
      );
      expect(outerV20.length, 'invented outer V 20').toBe(0);
      expect(outerV575.length, 'invented outer V 575').toBe(0);

      await doc.destroy();
    },
  );
});
