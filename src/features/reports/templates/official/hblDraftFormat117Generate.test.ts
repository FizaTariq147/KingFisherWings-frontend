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
  FORMAT_117_DELIVERY_AGENT_LABEL,
  FORMAT_117_LEGAL_CLIP,
  FORMAT_117_LOGO_BOX,
  HBL_DRAFT_FORMAT_117_CODE,
} from './hblDraftFormat117';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format117-1202',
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
  hblNo: 'HBL-F117-1202-001',
  jobNumber: 'JOB-AE-11-117-00117',
  referenceNo: 'REF/117/1202',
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

describe('HBL_DRAFT_REPORT_FORMAT_117 measured generate', () => {
  it('has measured face 595x842x2 and logo + Delivery Agent chrome (no Printed By / signature)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_117_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_117_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_117_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_117_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_117_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_117_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_117_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(32, 0);
    expect(chrome.company?.y).toBeCloseTo(175, 0);
    expect(FORMAT_117_DELIVERY_AGENT_LABEL.y).toBeGreaterThan(chrome.company!.y);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 125)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 184)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.addressLines.every((l) => (l.width || 0) >= 250)).toBe(true);
  });

  it(
    'restores borders, wraps legal, stamps Delivery Agent/parties/BL/routing/cargo/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_117_CODE,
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

      expect(text).toMatch(/HOUSE\s+BILL\s+OF\s+LADING/i);
      expect(text).toMatch(/Exporter/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify/i);
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).toMatch(/HBL-F117-1202-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*oliviacontentmarketing@gmail\.com/i);
      expect(text).toMatch(/AS CARRIER/i);
      expect(text).toMatch(/Received by the Carrier/i);
      expect(text).toMatch(/CHENNAI/i);
      expect(text).toMatch(/JEBEL\s*ALI/i);
      expect(text).toMatch(/CMA CGM/i);
      expect(text).toMatch(/9807/);
      expect(text).toMatch(/VALVE MATERIALS/i);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/NIL MARKS/i);
      expect(text).toMatch(/125/);
      expect(text).toMatch(/SL945566/);
      expect(text).toMatch(/FREIGHT PREPAID|PREPAID/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/NSAJED85630124277/i);
      expect(text).not.toMatch(/CAP SAN JUAN/i);
      expect(text).not.toMatch(/GENERAL CARGO/i);
      expect(text).not.toMatch(/TTNU0712894/i);
      expect(text).not.toMatch(/support@fresatechnologies/i);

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
            fontSize: Math.abs(Number(tr[3] || tr[0] || FORMAT_117_LEGAL_CLIP.size)),
          };
        });

      const bl = items.filter((t) => /HBL-F117-1202-001/i.test(t.str));
      expect(bl.length).toBeGreaterThanOrEqual(1);
      for (const t of bl) {
        expect(t.x).toBeGreaterThanOrEqual(450);
        expect(t.y).toBeGreaterThan(785);
        expect(t.y).toBeLessThan(820);
      }

      // Org only in Delivery Agent band — not under logo / title chip.
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 190 && t.y > 120,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeLessThan(120);
        expect(t.y).toBeLessThan(190);
        expect(t.y).toBeGreaterThan(120);
      }
      const underLogoOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y >= 600 && t.y <= 700 && t.x >= 300,
      );
      expect(underLogoOrg.length).toBe(0);
      const titleOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y >= 790 && t.y <= 820,
      );
      expect(titleOrg.length).toBe(0);

      const notify = items.filter((t) => /Live Notify LLC/i.test(t.str));
      expect(notify.length).toBeGreaterThanOrEqual(1);
      for (const t of notify) {
        expect(t.x).toBeLessThan(300);
        expect(t.y).toBeGreaterThan(599);
        expect(t.y).toBeLessThan(670);
      }

      const law = items.filter(
        (t) =>
          t.y >= FORMAT_117_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_117_LEGAL_CLIP.topY + 1 &&
          t.x >= FORMAT_117_LEGAL_CLIP.x - 2 &&
          t.x < 575 &&
          /Received by the Carrier|unknown to the Carrier|In WITNESS/i.test(t.str),
      );
      expect(law.length).toBeGreaterThanOrEqual(2);
      for (const t of law) {
        expect(t.x + t.w).toBeLessThan(575);
        expect(t.y).toBeGreaterThan(FORMAT_117_LEGAL_CLIP.bottomY - 2);
      }

      const asCarrier = items.filter((t) => /^AS CARRIER$/i.test(t.str));
      expect(asCarrier.length).toBeGreaterThanOrEqual(1);
      for (const t of asCarrier) {
        expect(t.x).toBeLessThan(200);
        expect(t.y).toBeGreaterThan(80);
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

      expect(hasH(751.5, 20, 299), 'missing Exporter floor H 751.5').toBe(true);
      expect(hasH(678.5, 20, 299), 'missing Consignee floor H 678.5').toBe(true);
      expect(hasH(599.5, 20, 299), 'missing Notify floor H 599.5').toBe(true);
      expect(hasH(492.5, 20, 575), 'missing cargo header top H 492.5').toBe(true);
      expect(hasH(196, 20, 575), 'missing Delivery Agent top H 196').toBe(true);
      expect(hasV(299.5, 500, 800), 'missing party|logo V 299.5').toBe(true);
      // Pin HAS outer page Vs — restore them.
      expect(hasV(20, 20, 800), 'missing outer V 20').toBe(true);
      expect(hasV(575, 20, 800), 'missing outer V 575').toBe(true);

      await doc.destroy();
    },
  );
});
