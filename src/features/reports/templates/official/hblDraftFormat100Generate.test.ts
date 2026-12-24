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
  FORMAT_100_DESTINATION_AGENT_LABEL,
  FORMAT_100_LAW_CLIP,
  FORMAT_100_LOGO_BOX,
  HBL_DRAFT_FORMAT_100_CODE,
} from './hblDraftFormat100';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format100-1085',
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
  hblNo: 'HBL-F100-1085-001',
  jobNumber: 'JOB-AE-11-100-00100',
  referenceNo: 'REF/100/1085',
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

describe('HBL_DRAFT_REPORT_FORMAT_100 measured generate', () => {
  it('has measured face 595x842x2 and logo + Destination Agent chrome (no Printed By / title org)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_100_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_100_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_100_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_100_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_100_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_100_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_100_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(311, 0);
    expect(chrome.company?.y).toBeCloseTo(578.5, 0);
    // Org must NOT sit in title letterhead band (y≥760).
    expect(chrome.company?.y).toBeLessThan(700);
    expect(FORMAT_100_DESTINATION_AGENT_LABEL.y).toBeGreaterThan(chrome.company!.y);
    expect(chrome.signatureBy?.x).toBeCloseTo(38, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(55.6, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 500)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 588)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 309)).toBe(true);
    expect(chrome.addressLines.every((l) => (l.width || 0) >= 250)).toBe(true);
  });

  it(
    'restores borders, wraps legal, stamps Destination Agent/parties/BL/routing/cargo/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_100_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(2);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/BILL OF LADING/i);
      expect(text).toMatch(/EXPORTER\/SHIPPER/i);
      expect(text).toMatch(/CONSIGNED TO/i);
      expect(text).toMatch(/NOTIFY PARTY/i);
      expect(text).toMatch(/DESTINATION AGENT/i);
      expect(text).toMatch(/HBL-F100-1085-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*oliviacontentmarketing@gmail\.com/i);
      expect(text).toMatch(/FOR PORT-TO-PORT OR COMBINED TRANSPORT/i);
      expect(text).toMatch(/FREIGHT AND CHARGES/i);
      expect(text).toMatch(/DESCRIPTION OF CHARGES/i);
      expect(text).toMatch(/PLACE OF RECEIPT/i);
      expect(text).toMatch(/PORT OF LOADING/i);
      expect(text).toMatch(/PORT OF DISCHARGE/i);
      expect(text).toMatch(/CHENNAI/i);
      expect(text).toMatch(/JEBEL\s*ALI/i);
      expect(text).toMatch(/CMA CGM/i);
      expect(text).toMatch(/9807/);
      expect(text).toMatch(/VALVE MATERIALS/i);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/BY:/i);
      expect(text).toMatch(/As Carrier/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/NSAJED85630124277/i);
      expect(text).not.toMatch(/INMAA-CHENNAI/i);
      expect(text).not.toMatch(/CAP SAN JUAN/i);
      expect(text).not.toMatch(/GENERAL CARGO/i);
      expect(text).not.toMatch(/TTNU0712894/i);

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
            fontSize: Math.abs(Number(tr[3] || tr[0] || FORMAT_100_LAW_CLIP.size)),
          };
        });

      const bl = items.filter((t) => /HBL-F100-1085-001/i.test(t.str));
      expect(bl.length).toBeGreaterThanOrEqual(1);
      for (const t of bl) {
        expect(t.x).toBeGreaterThanOrEqual(440);
        expect(t.y).toBeGreaterThan(720);
      }

      // Org only in DESTINATION AGENT band — not in title letterhead (~760–800).
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 590 && t.y > 540,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(309);
        expect(t.y).toBeLessThan(590);
        expect(t.y).toBeGreaterThan(500);
      }
      const titleOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y >= 760 && t.y <= 800,
      );
      // The official form names the issuer under the title.
      expect(titleOrg.length).toBe(1);

      // FOR PORT-TO-PORT must sit above H 760.5 (not collapsed into the rule).
      const portCombined = items.filter((t) =>
        /FOR PORT-TO-PORT OR COMBINED TRANSPORT/i.test(t.str),
      );
      expect(portCombined.length).toBeGreaterThanOrEqual(1);
      for (const t of portCombined) {
        expect(t.y).toBeGreaterThan(760.5);
        expect(t.y).toBeLessThan(772);
        expect(t.fontSize).toBeGreaterThanOrEqual(8);
      }

      // DESCRIPTION OF CHARGES must sit below H 160.5 / right of V 237.5.
      const descCharges = items.filter((t) => /DESCRIPTION OF CHARGES/i.test(t.str));
      expect(descCharges.length).toBeGreaterThanOrEqual(1);
      for (const t of descCharges) {
        expect(t.x).toBeGreaterThanOrEqual(237);
        expect(t.y).toBeGreaterThan(145);
        expect(t.y).toBeLessThan(160.5);
      }

      const law = items.filter(
        (t) =>
          t.y >= FORMAT_100_LAW_CLIP.bottomY - 1 &&
          t.y <= FORMAT_100_LAW_CLIP.topY + 1 &&
          t.x >= FORMAT_100_LAW_CLIP.x - 2 &&
          t.x < 237 &&
          /accepting this bill|local customs|In witness whereof/i.test(t.str),
      );
      expect(law.length).toBeGreaterThanOrEqual(2);
      for (const t of law) {
        expect(t.x + t.w).toBeLessThan(237.5);
      }

      const byLabel = items.filter((t) => /^BY:$/i.test(t.str));
      expect(byLabel.length).toBeGreaterThanOrEqual(1);
      for (const t of byLabel) {
        expect(t.x).toBeLessThan(50);
        expect(t.y).toBeGreaterThan(65);
        expect(t.y).toBeLessThan(80);
      }

      const asCarrier = items.filter((t) => /As Carrier/i.test(t.str));
      expect(asCarrier.length).toBeGreaterThanOrEqual(1);

      const sigOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y >= 48 && t.y <= 62,
      );
      expect(sigOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of sigOrg) {
        expect(t.x).toBeLessThan(100);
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

      expect(hasH(760.5, 35, 575), 'missing top H 760.5').toBe(true);
      expect(hasH(599.5, 35, 575), 'missing party H 599.5').toBe(true);
      expect(hasH(496.5, 35, 575), 'missing routing H 496.5').toBe(true);
      expect(hasH(81.5, 35, 575), 'missing legal H 81.5').toBe(true);
      expect(hasV(307.5, 444, 700), 'missing party|agent V 307.5').toBe(true);
      expect(hasV(237.5, 21, 170), 'missing legal V 237.5').toBe(true);
      // Pin has NO outer page Vs — do not invent them.
      expect(hasV(35, 20, 760), 'must not invent outer V 35').toBe(false);
      expect(hasV(575, 20, 760), 'must not invent outer V 575').toBe(false);

      await doc.destroy();
    },
  );
});
