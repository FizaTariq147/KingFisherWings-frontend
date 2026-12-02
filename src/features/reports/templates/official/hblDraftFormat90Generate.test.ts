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
  FORMAT_90_DELIVERY_AGENT_LABEL,
  FORMAT_90_LEGAL_CLIP,
  FORMAT_90_LOGO_BOX,
  HBL_DRAFT_FORMAT_90_CODE,
} from './hblDraftFormat90';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format90-1035',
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
  hblNo: 'HBL-F90-1035-001',
  jobNumber: 'JOB-AE-11-90-00090',
  referenceNo: 'REF/90/1035',
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  measurement: '24',
  commodity: 'VALVE MATERIALS FOR MACHINERY PARTS',
  marks: 'NIL MARKS',
  containerNo: "ABCU9877666 - 20' DC",
  sealNo: 'SL345566',
  containerType: 'FCL',
  incoterm: "FREIGHT PREPAID / ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_90 measured generate', () => {
  it('has measured face 595x842 and logo + left Delivery Agent chrome (no Printed By invent)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_90_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_90_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_90_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_90_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_90_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_90_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_90_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(24, 0);
    expect(chrome.company?.y).toBeCloseTo(83.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 50)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 95)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.signatureBy?.x).toBeCloseTo(312, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(97.5, 0);
    expect(FORMAT_90_DELIVERY_AGENT_LABEL.y).toBeGreaterThan(chrome.company!.y);
    expect(chrome.company?.y).not.toBe(812);
    expect(chrome.addressLines.every((l) => l.y !== 809.1)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 791.5)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 776.5)).toBe(true);
  });

  it(
    'restores borders, wraps legal, stamps Delivery Agent/parties/MTD/Ref/cargo/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_90_CODE,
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

      expect(text).toMatch(/BILL OF LADING/i);
      expect(text).toMatch(/Consignor/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify/i);
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).toMatch(/HBL-F90-1035-001/);
      expect(text).toMatch(/REF\/90\/1035/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/QuickParcel hub/i);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/STC:\s*VALVE MATERIALS/i);
      expect(text).toMatch(/18,?000\s*KGS|18000\s*KGS/i);
      expect(text).toMatch(/24\s*CBM/i);
      expect(text).toMatch(/ABCU9877666/i);
      expect(text).toMatch(/FREIGHT PREPAID/i);
      expect(text).toMatch(/Taken in charge|surrendered|witness/i);
      expect(text).toMatch(/CMA CGM/i);
      expect(text).toMatch(/9887/);
      expect(text).toMatch(/JEBEL\s*ALI/i);
      expect(text).toMatch(/For Zayan Logistics/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/\bBy Zayan Logistics\b/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');
      expect(text).not.toMatch(/PLMAAJEA00081/i);
      expect(text).not.toMatch(/USER@FRESADEMOCOMPANY/i);
      expect(text).not.toMatch(/RAM@FRESA/i);
      expect(text).not.toMatch(/B\/EXP\/19\/0254/i);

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

      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 95 && t.y > 70 && t.x < 120,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeLessThan(120);
        expect(t.y).toBeLessThan(98.5);
        expect(t.y).toBeGreaterThan(70);
      }
      const agentHub = items.filter(
        (t) => /QuickParcel hub/i.test(t.str) && t.x < 120 && t.y < 80 && t.y > 55,
      );
      expect(agentHub.length).toBeGreaterThanOrEqual(1);
      expect(agentHub[0].y).toBeGreaterThan(50);
      const agentTel = items.filter(
        (t) => /TEL:\s*\+971/i.test(t.str) && t.x < 120 && t.y < 70 && t.y > 45,
      );
      expect(agentTel.length).toBeGreaterThanOrEqual(1);
      expect(agentTel[0].y).toBeLessThan(agentHub[0].y);

      // Top-right must NOT hold org chrome (that was the screenshot clutter).
      const topRightOrg = items.filter(
        (t) =>
          /Zayan Logistics|QuickParcel|TEL:\s*\+971|ops@zayan/i.test(t.str) &&
          t.y > 740 &&
          t.x > 250,
      );
      expect(topRightOrg.length).toBe(0);

      const shipperItems = items.filter((t) => /Live Shipper LLC/i.test(t.str));
      expect(shipperItems.length).toBeGreaterThanOrEqual(1);
      for (const t of shipperItems) {
        expect(t.x).toBeLessThan(300);
        expect(t.y).toBeGreaterThan(734);
        expect(t.y).toBeLessThan(805);
      }

      const consigneeItems = items.filter((t) => /Live Consignee LLC/i.test(t.str));
      expect(consigneeItems.length).toBeGreaterThanOrEqual(1);
      for (const t of consigneeItems) {
        expect(t.x).toBeLessThan(300);
        expect(t.y).toBeGreaterThan(657);
        expect(t.y).toBeLessThan(725);
      }

      const notifyItems = items.filter((t) => /Live Notify LLC/i.test(t.str));
      expect(notifyItems.length).toBeGreaterThanOrEqual(1);
      for (const t of notifyItems) {
        expect(t.x).toBeLessThan(300);
        expect(t.y).toBeGreaterThan(580);
        expect(t.y).toBeLessThan(650);
      }

      const vesselItems = items.filter((t) => /CMA CGM/i.test(t.str));
      expect(vesselItems.length).toBeGreaterThanOrEqual(1);
      for (const t of vesselItems) {
        expect(t.x).toBeLessThan(110);
        expect(t.y).toBeGreaterThan(515);
        expect(t.y).toBeLessThan(540);
      }

      const stcItems = items.filter((t) => /STC:\s*VALVE MATERIALS/i.test(t.str));
      expect(stcItems.length).toBeGreaterThanOrEqual(1);
      for (const t of stcItems) {
        expect(t.x).toBeGreaterThanOrEqual(200);
        expect(t.y).toBeGreaterThan(440);
        expect(t.y).toBeLessThan(470);
      }

      const blItems = items.filter((t) => /HBL-F90-1035-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(430);
        expect(t.y).toBeGreaterThan(780);
        expect(t.y).toBeLessThan(805);
      }

      const forSig = items.filter((t) => /For Zayan Logistics/i.test(t.str));
      expect(forSig.length).toBeGreaterThanOrEqual(1);
      for (const t of forSig) {
        expect(t.x).toBeGreaterThanOrEqual(300);
        expect(t.y).toBeGreaterThan(85);
        expect(t.y).toBeLessThan(110);
      }

      const legal = items.filter(
        (t) =>
          t.y >= FORMAT_90_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_90_LEGAL_CLIP.topY + 1 &&
          t.x >= FORMAT_90_LEGAL_CLIP.x - 2 &&
          /Taken in charge|surrendered|witness|multimodal|accomplished/i.test(t.str),
      );
      expect(legal.length).toBeGreaterThanOrEqual(2);
      for (const t of legal) {
        expect(t.x + t.w).toBeLessThanOrEqual(575);
        expect(t.y).toBeGreaterThan(548);
        expect(t.y).toBeLessThan(620);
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
          const x1 = +c[j];
          const y1 = +c[j + 1];
          const x2 = +c[j + 2];
          const y2 = +c[j + 3];
          if ([x1, y1, x2, y2].some((n) => Number.isNaN(n))) continue;
          segs.push({ x1, y1, x2, y2 });
        }
      }
      const hasH = (y: number, x1: number, x2: number) =>
        segs.some(
          (s) =>
            Math.abs(s.y1 - y) < 1.2 &&
            Math.abs(s.y2 - y) < 1.2 &&
            Math.min(s.x1, s.x2) <= x1 + 2 &&
            Math.max(s.x1, s.x2) >= x2 - 2,
        );
      const hasV = (x: number, y1: number, y2: number) =>
        segs.some(
          (s) =>
            Math.abs(s.x1 - x) < 1.2 &&
            Math.abs(s.x2 - x) < 1.2 &&
            Math.min(s.y1, s.y2) <= y1 + 2 &&
            Math.max(s.y1, s.y2) >= y2 - 2,
        );
      expect(hasH(822, 20, 575)).toBe(true);
      expect(hasH(576.5, 20, 575)).toBe(true);
      expect(hasH(108.5, 19, 574)).toBe(true);
      expect(hasV(299.5, 500, 800)).toBe(true);
      expect(hasV(20, 20, 820)).toBe(true);
    },
  );
});
