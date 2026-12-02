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
  FORMAT_118_DELIVERY_AGENT_LABEL,
  FORMAT_118_LEGAL_CLIP,
  FORMAT_118_LOGO_BOX,
  HBL_DRAFT_FORMAT_118_CODE,
} from './hblDraftFormat118';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format118-1203',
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
  hblNo: 'HBL-F118-1203-001',
  jobNumber: 'JOB-AE-11-118-00118',
  referenceNo: 'REF/118/1203',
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
  numberOfBls: '3',
  incoterm: "FREIGHT PREPAID / ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_118 measured generate', () => {
  it('has measured face 595x842x1 and under-logo letterhead chrome (no Printed By invent)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_118_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_118_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_118_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_118_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_118_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_118_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_118_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(310, 0);
    expect(chrome.company?.y).toBeCloseTo(640, 0);
    expect(chrome.company?.y).toBeLessThan(FORMAT_118_LOGO_BOX.y);
    expect(FORMAT_118_DELIVERY_AGENT_LABEL.y).toBeLessThan(200);
    expect(chrome.signatureBy?.x).toBeCloseTo(340, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(118, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 592)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 648)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });

  it(
    'restores borders, wraps legal, stamps letterhead/parties/MTD/routing/cargo/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_118_CODE,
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

      // Title/labels live in form underlay raster — extractable chrome we restamp:
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).toMatch(/HBL-F118-1203-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*oliviacontentmarketing@gmail\.com/i);
      expect(text).toMatch(/For\s+Zayan Logistics/i);
      expect(text).toMatch(/Authorised Signatory/i);
      expect(text).toMatch(/Taken in charge/i);
      expect(text).toMatch(/REF\/118\/1203/);
      expect(text).toMatch(/CHENNAI/i);
      expect(text).toMatch(/JEBEL\s*ALI,\s*UNITED\s*ARAB\s*EMIRATES/i);
      expect(text).toMatch(/CMA CGM/i);
      expect(text).toMatch(/\bFCL\b/);
      expect(text).toMatch(/VALVE MATERIALS/i);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/20'\s*DC/i);
      expect(text).toMatch(/SEAL:\s*SL945566/i);
      expect(text).toMatch(/NIL MARKS/i);
      expect(text).toMatch(/18,?000\.000\s*KGS/i);
      expect(text).toMatch(/\b24\b/);
      expect(text).toMatch(/3\s*\(\s*THREE\s*\)/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/NSAJED85630124277/i);
      expect(text).not.toMatch(/CAP SAN JUAN/i);
      expect(text).not.toMatch(/GENERAL CARGO/i);
      expect(text).not.toMatch(/TTNU0712894/i);
      expect(text).not.toMatch(/Magnitude Shipping/i);
      expect(text).not.toMatch(/MTO\/DGS\/1544/i);
      // Mode must not receive incoterm; Originals must not receive pieces.
      expect(text).not.toMatch(/\bPREPAID\b/);
      expect(text).not.toMatch(/\b125\b/);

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
            fontSize: Math.abs(Number(tr[3] || tr[0] || FORMAT_118_LEGAL_CLIP.size)),
          };
        });

      const bl = items.filter((t) => /HBL-F118-1203-001/i.test(t.str));
      // Single late BlValue stamp (BoundChrome only wipes — no double extractable text).
      expect(bl.length).toBe(1);
      for (const t of bl) {
        expect(t.x).toBeGreaterThanOrEqual(380);
        expect(t.y).toBeGreaterThan(730);
        expect(t.y).toBeLessThan(760);
      }

      const refItems = items.filter((t) => /REF\/118\/1203/i.test(t.str));
      expect(refItems.length).toBe(1);

      // Org only in under-logo letterhead — not Delivery Agent / title chip.
      const letterheadOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y >= 590 && t.y <= 660 && t.x >= 300,
      );
      expect(letterheadOrg.length).toBeGreaterThanOrEqual(1);
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 180 && t.y > 120 && t.x < 120,
      );
      expect(agentOrg.length).toBe(0);

      const forSig = items.filter((t) => /For\s+Zayan Logistics/i.test(t.str));
      expect(forSig.length).toBeGreaterThanOrEqual(1);
      for (const t of forSig) {
        expect(t.x).toBeGreaterThan(300);
        expect(t.y).toBeGreaterThan(100);
        expect(t.y).toBeLessThan(140);
      }

      const notify = items.filter((t) => /Live Notify LLC/i.test(t.str));
      expect(notify.length).toBeGreaterThanOrEqual(1);
      for (const t of notify) {
        expect(t.x).toBeLessThan(300);
        expect(t.y).toBeGreaterThan(585);
        expect(t.y).toBeLessThan(625);
      }

      const shipper = items.filter((t) => /Live Shipper LLC/i.test(t.str));
      expect(shipper.length).toBeGreaterThanOrEqual(1);
      for (const t of shipper) {
        expect(t.x).toBeLessThan(300);
        expect(t.y).toBeGreaterThanOrEqual(714);
        expect(t.y).toBeLessThanOrEqual(745);
      }

      const consignee = items.filter((t) => /Live Consignee LLC/i.test(t.str));
      expect(consignee.length).toBeGreaterThanOrEqual(1);
      for (const t of consignee) {
        expect(t.x).toBeLessThan(300);
        expect(t.y).toBeGreaterThanOrEqual(628);
        expect(t.y).toBeLessThanOrEqual(680);
      }

      const mode = items.filter((t) => /\bFCL\b/.test(t.str));
      expect(mode.length).toBeGreaterThanOrEqual(1);
      for (const t of mode) {
        expect(t.x).toBeGreaterThan(290);
        expect(t.y).toBeGreaterThan(460);
        expect(t.y).toBeLessThan(485);
      }

      const container = items.filter((t) => /ABCU9877666/i.test(t.str));
      expect(container.length).toBeGreaterThanOrEqual(1);
      for (const t of container) {
        expect(t.x).toBeLessThan(220);
        expect(t.y).toBeGreaterThan(390);
        expect(t.y).toBeLessThan(420);
      }

      const freightAt = items.filter(
        (t) => /JEBEL\s*ALI/i.test(t.str) && t.y > 150 && t.y < 170 && t.x > 150 && t.x < 280,
      );
      expect(freightAt.length).toBeGreaterThanOrEqual(1);

      const placeDelivery = items.filter(
        (t) =>
          /UNITED\s*ARAB\s*EMIRATES/i.test(t.str) &&
          t.y > 490 &&
          t.y < 510 &&
          t.x >= 180 &&
          t.x < 320,
      );
      expect(placeDelivery.length).toBeGreaterThanOrEqual(1);
      expect(placeDelivery.some((t) => /JEBEL\s*ALI,\s*UNITED\s*ARAB\s*EMIRATES/i.test(t.str))).toBe(
        true,
      );

      const gwItems = items.filter(
        (t) => /18,?000\.000\s*KGS/i.test(t.str) && t.y > 400 && t.y < 425 && t.x >= 400,
      );
      expect(gwItems.length).toBeGreaterThanOrEqual(1);

      const originalsAt = items.filter(
        (t) => /3\s*\(\s*THREE\s*\)/i.test(t.str) && t.y > 150 && t.y < 170 && t.x >= 300 && t.x < 420,
      );
      expect(originalsAt.length).toBeGreaterThanOrEqual(1);

      const law = items.filter(
        (t) =>
          t.y >= FORMAT_118_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_118_LEGAL_CLIP.topY + 1 &&
          t.x >= FORMAT_118_LEGAL_CLIP.x - 2 &&
          t.x < 575 &&
          /Taken in charge|multimodal transport|surrendered/i.test(t.str),
      );
      expect(law.length).toBeGreaterThanOrEqual(2);
      for (const t of law) {
        expect(t.x + t.w).toBeLessThan(575);
        expect(t.y).toBeGreaterThan(FORMAT_118_LEGAL_CLIP.bottomY - 2);
      }

      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'form underlay + logoUrl must paint images').toBeGreaterThanOrEqual(2);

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

      expect(hasH(711, 20, 574), 'missing party/ref floor H 711').toBe(true);
      expect(hasH(624.2, 20, 297), 'missing Consignee/Notify floor H 624.2').toBe(true);
      expect(hasH(494.6, 20, 574), 'missing cargo header top H 494.6').toBe(true);
      expect(hasH(179.9, 20, 574), 'missing freight top H 179.9').toBe(true);
      expect(hasV(297, 520, 750), 'missing party|letterhead V 297').toBe(true);
      expect(hasV(20, 30, 800), 'missing outer V 20').toBe(true);
      expect(hasV(574, 30, 800), 'missing outer V 574').toBe(true);

      await doc.destroy();
    },
  );
});
