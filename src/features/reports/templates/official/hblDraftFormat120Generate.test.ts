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
  FORMAT_120_DESTINATION_AGENT_LABEL,
  FORMAT_120_LAW_CLIP,
  FORMAT_120_LOGO_BOX,
  HBL_DRAFT_FORMAT_120_CODE,
} from './hblDraftFormat120';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format120-1211',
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
  hblNo: 'HBL-F120-1211-001',
  jobNumber: 'JOB-AE-11-120-00120',
  referenceNo: 'REF/120/1211',
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
  vesselFlight: 'CMA CGM / 9807',
  pieces: '125',
  grossWeight: '18000',
  measurement: '24',
  commodity: 'VALVE MATERIALS FOR MACHINERY PARTS',
  marks: 'NIL MARKS',
  containerNo: "ABCU9877666 - 20' DC",
  sealNo: 'SL945566',
  incoterm: "FREIGHT PREPAID / ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_120 measured generate', () => {
  it('has measured face 595x934x1 and logo + Destination Agent chrome (no Printed By invent)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_120_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(934);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_120_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_120_CODE,
      widthPt: 595,
      heightPt: 934,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_120_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_120_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_120_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_120_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(303, 0);
    expect(chrome.company?.y).toBeCloseTo(694, 0);
    expect(chrome.company?.y).toBeLessThan(720);
    expect(FORMAT_120_DESTINATION_AGENT_LABEL.y).toBeGreaterThan(chrome.company!.y);
    expect(chrome.signatureBy?.x).toBeCloseTo(306, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(92.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 620)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 702)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => (l.width || 0) >= 250)).toBe(true);
  });

  it(
    'restores borders, wraps legal, stamps Destination Agent/parties/BL/routing/cargo/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_120_CODE,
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

      expect(text).toMatch(/BILL OF LADING/i);
      expect(text).toMatch(/EXPORTER\/SHIPPER/i);
      expect(text).toMatch(/CONSIGNED TO/i);
      expect(text).toMatch(/NOTIFY PARTY/i);
      expect(text).toMatch(/DESTINATION AGENT/i);
      expect(text).toMatch(/HBL-F120-1211-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*oliviacontentmarketing@gmail\.com/i);
      expect(text).toMatch(/FREIGHT AND CHARGES/i);
      expect(text).toMatch(/DESCRIPTION OF CHARGES/i);
      expect(text).toMatch(/PLACE OF RECEIPT/i);
      expect(text).toMatch(/PORT OF LOADING/i);
      expect(text).toMatch(/CHENNAI/i);
      expect(text).toMatch(/JEBEL\s*ALI/i);
      expect(text).toMatch(/CMA CGM/i);
      expect(text).toMatch(/9807/);
      expect(text).toMatch(/VALVE MATERIALS/i);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/18,?000\.000\s*KGS/i);
      expect(text).toMatch(/\bFCL\b/);
      expect(text).toMatch(/\bBy\b/);
      expect(text).toMatch(/DATED AT/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/NSAJED85630124277/i);
      expect(text).not.toMatch(/CAP SAN JUAN/i);
      expect(text).not.toMatch(/GENERAL CARGO/i);
      expect(text).not.toMatch(/TTNU0712894/i);
      expect(text).not.toMatch(/Caribeean|Caribbean/i);
      // Mode must not receive incoterm (PREPAID freight column label is pin-faithful).
      expect(text).not.toMatch(/FREIGHT PREPAID/i);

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
            fontSize: Math.abs(Number(tr[3] || tr[0] || FORMAT_120_LAW_CLIP.size)),
          };
        });

      const prepaidInMode = items.filter(
        (t) => /\bPREPAID\b/.test(t.str) && t.y > 555 && t.y < 580 && t.x > 290 && t.x < 360,
      );
      expect(prepaidInMode.length).toBe(0);

      const bl = items.filter((t) => /HBL-F120-1211-001/i.test(t.str));
      // Late BlValue stamps top + bottom once each (BoundChrome only wipes).
      expect(bl.length).toBe(2);
      const topBl = bl.filter((t) => t.y > 800);
      const bottomBl = bl.filter((t) => t.y < 50);
      expect(topBl.length).toBe(1);
      expect(bottomBl.length).toBe(1);
      for (const t of topBl) {
        expect(t.x).toBeGreaterThanOrEqual(430);
        expect(t.y).toBeGreaterThan(820);
        expect(t.y).toBeLessThan(845);
      }

      // Org only in DESTINATION AGENT band — not in title letterhead (~850–910).
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 710 && t.y > 650,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(301);
        expect(t.y).toBeLessThan(710);
        expect(t.y).toBeGreaterThan(650);
      }
      const titleOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y >= 850 && t.y <= 920,
      );
      expect(titleOrg.length).toBe(0);

      const shipper = items.filter((t) => /Live Shipper LLC/i.test(t.str));
      expect(shipper.length).toBeGreaterThanOrEqual(1);
      for (const t of shipper) {
        expect(t.x).toBeLessThan(300);
        expect(t.y).toBeGreaterThanOrEqual(788);
        expect(t.y).toBeLessThanOrEqual(845);
      }

      const consignee = items.filter((t) => /Live Consignee LLC/i.test(t.str));
      expect(consignee.length).toBeGreaterThanOrEqual(1);
      for (const t of consignee) {
        expect(t.x).toBeLessThan(300);
        expect(t.y).toBeGreaterThanOrEqual(718);
        expect(t.y).toBeLessThanOrEqual(780);
      }

      const notify = items.filter((t) => /Live Notify LLC/i.test(t.str));
      expect(notify.length).toBeGreaterThanOrEqual(1);
      for (const t of notify) {
        expect(t.x).toBeLessThan(300);
        expect(t.y).toBeGreaterThan(650);
        expect(t.y).toBeLessThan(710);
      }

      const placeDelivery = items.filter(
        (t) =>
          /UNITED\s*ARAB\s*EMIRATES/i.test(t.str) &&
          t.y > 555 &&
          t.y < 580 &&
          t.x >= 150 &&
          t.x < 320,
      );
      expect(placeDelivery.length).toBeGreaterThanOrEqual(1);
      expect(
        placeDelivery.some((t) => /JEBEL\s*ALI,\s*UNITED\s*ARAB\s*EMIRATES/i.test(t.str)),
      ).toBe(true);

      const gwItems = items.filter(
        (t) => /18,?000\.000\s*KGS/i.test(t.str) && t.y > 510 && t.y < 535 && t.x >= 400,
      );
      expect(gwItems.length).toBeGreaterThanOrEqual(1);

      const mode = items.filter((t) => /\bFCL\b/.test(t.str));
      expect(mode.length).toBeGreaterThanOrEqual(1);
      for (const t of mode) {
        expect(t.x).toBeGreaterThan(290);
        expect(t.y).toBeGreaterThan(555);
        expect(t.y).toBeLessThan(580);
      }

      const law = items.filter(
        (t) =>
          t.y >= FORMAT_120_LAW_CLIP.bottomY - 1 &&
          t.y <= FORMAT_120_LAW_CLIP.topY + 1 &&
          t.x >= FORMAT_120_LAW_CLIP.x - 2 &&
          t.x < 575 &&
          /accepting this bill|local customs|IN WITNESS/i.test(t.str),
      );
      expect(law.length).toBeGreaterThanOrEqual(2);
      for (const t of law) {
        expect(t.x + t.w).toBeLessThan(575);
        expect(t.y).toBeGreaterThan(FORMAT_120_LAW_CLIP.bottomY - 2);
      }

      const byLabel = items.filter((t) => /^By$/i.test(t.str));
      expect(byLabel.length).toBeGreaterThanOrEqual(1);
      for (const t of byLabel) {
        expect(t.x).toBeGreaterThan(300);
        expect(t.y).toBeGreaterThan(100);
        expect(t.y).toBeLessThan(115);
      }

      const sigOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y >= 85 && t.y <= 100,
      );
      expect(sigOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of sigOrg) {
        expect(t.x).toBeGreaterThan(300);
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

      expect(hasH(853.5, 20, 575), 'missing top H 853.5').toBe(true);
      expect(hasH(714.5, 20, 575), 'missing party H 714.5').toBe(true);
      expect(hasH(617.5, 20, 575), 'missing routing H 617.5').toBe(true);
      expect(hasH(548.5, 20, 575), 'missing cargo header top H 548.5').toBe(true);
      expect(hasH(237, 20, 575), 'missing freight H 237').toBe(true);
      expect(hasV(299.5, 562, 800), 'missing party|agent V 299.5').toBe(true);
      // Pin has NO full outer page Vs — do not invent them.
      expect(hasV(20, 30, 850), 'must not invent full outer V 20').toBe(false);
      expect(hasV(575, 30, 850), 'must not invent full outer V 575').toBe(false);

      await doc.destroy();
    },
  );
});
