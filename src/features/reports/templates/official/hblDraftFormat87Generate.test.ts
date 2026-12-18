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
  FORMAT_87_LEGAL_CLIP,
  FORMAT_87_LOGO_BOX,
  FORMAT_87_DELIVERY_AGENT_LABEL,
  HBL_DRAFT_FORMAT_87_CODE,
} from './hblDraftFormat87';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format87-1025',
);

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
  hblNo: 'HBL-F87-1025-001',
  jobNumber: 'JOB-AE-11-87-00087',
  referenceNo: 'REF/87/1025',
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
  vesselFlight: 'EVERGREEN MARINE / 0007',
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

describe('HBL_DRAFT_REPORT_FORMAT_87 measured generate', () => {
  it('has measured face 595x842 and logo + Delivery Agent chrome (no Printed By invent)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_87_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_87_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_87_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_87_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_87_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_87_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_87_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(302, 0);
    expect(chrome.company?.y).toBeCloseTo(531.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 505)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 540)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 780.2)).toBe(true);
    expect(FORMAT_87_DELIVERY_AGENT_LABEL.y).toBeGreaterThan(chrome.company!.y);
  });

  it(
    'restores borders, wraps In-witness legal, stamps Doc/BL/parties/Delivery Agent/cargo/logo in correct cells',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_87_CODE,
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

      expect(text).toMatch(/DRAFT/i);
      expect(text).toMatch(/BILL OF LADING/i);
      expect(text).toMatch(/SHIPPER\s*\/\s*EXPORTER/i);
      expect(text).toMatch(/CONSIGNEE/i);
      expect(text).toMatch(/NOTIFY PARTY/i);
      expect(text).toMatch(/DELIVERY AGENT/i);
      expect(text).toMatch(/HBL-F87-1025-001/);
      expect(text).toMatch(/REF\/87\/1025|JOB-AE-11-87-00087/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/QuickParcel hub/i);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/125\s*PACKAGES/i);
      expect(text).toMatch(/STC:\s*VALVE MATERIALS/i);
      expect(text).toMatch(/18,?000(\.\d+)?\s*KGS/i);
      expect(text).toMatch(/24(\.\d+)?\s*CBM/i);
      expect(text).toMatch(/ABCU9877666/i);
      expect(text).toMatch(/FREIGHT PREPAID/i);
      expect(text).toMatch(/In witness whereof/i);
      expect(text).toMatch(/EVERGREEN MARINE/i);
      expect(text).toMatch(/JEBEL\s*ALI/i);
      expect(text).toMatch(/^By:$|By:/m);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/\bBy Zayan Logistics\b/i);
      expect(text).not.toMatch(/\bFor Zayan Logistics\b/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');
      expect(text).not.toMatch(/PLMAAJEA00081/i);
      expect(text).not.toMatch(/B\/EXP\/19\/0254/i);
      expect(text).not.toMatch(/USER@FRESADEMOCOMPANY/i);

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
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 540 && t.y > 520,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(301);
        expect(t.y).toBeLessThan(542);
      }
      const agentHub = items.filter(
        (t) => /QuickParcel hub/i.test(t.str) && t.x >= 301 && t.y < 530 && t.y > 510,
      );
      expect(agentHub.length).toBeGreaterThanOrEqual(1);
      expect(agentHub[0].y).toBeGreaterThan(510);
      const agentTel = items.filter(
        (t) => /TEL:\s*\+971/i.test(t.str) && t.x >= 301 && t.y < 520 && t.y > 500,
      );
      expect(agentTel.length).toBeGreaterThanOrEqual(1);
      expect(agentTel[0].y).toBeLessThan(agentHub[0].y);

      const shipperItems = items.filter((t) => /Live Shipper LLC/i.test(t.str));
      expect(shipperItems.length).toBeGreaterThanOrEqual(1);
      for (const t of shipperItems) {
        expect(t.x).toBeLessThan(298);
        expect(t.y).toBeGreaterThan(735);
        expect(t.y).toBeLessThan(800);
      }

      const consigneeItems = items.filter((t) => /Live Consignee LLC/i.test(t.str));
      expect(consigneeItems.length).toBeGreaterThanOrEqual(1);
      for (const t of consigneeItems) {
        expect(t.x).toBeLessThan(298);
        expect(t.y).toBeGreaterThan(642);
        expect(t.y).toBeLessThan(720);
      }

      const notifyItems = items.filter((t) => /Live Notify LLC/i.test(t.str));
      expect(notifyItems.length).toBeGreaterThanOrEqual(1);
      for (const t of notifyItems) {
        expect(t.x).toBeLessThan(298);
        expect(t.y).toBeGreaterThan(555);
        expect(t.y).toBeLessThan(630);
      }

      const vesselItems = items.filter((t) => /EVERGREEN MARINE/i.test(t.str));
      expect(vesselItems.length).toBeGreaterThanOrEqual(1);
      for (const t of vesselItems) {
        expect(t.x).toBeLessThan(160);
        expect(t.y).toBeGreaterThan(485);
        expect(t.y).toBeLessThan(510);
      }

      const stcItems = items.filter((t) => /STC:\s*VALVE MATERIALS/i.test(t.str));
      expect(stcItems.length).toBeGreaterThanOrEqual(1);
      for (const t of stcItems) {
        expect(t.x).toBeGreaterThanOrEqual(190);
        expect(t.y).toBeGreaterThan(395);
        expect(t.y).toBeLessThan(420);
      }

      const blItems = items.filter((t) => /HBL-F87-1025-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(430);
        expect(t.y).toBeGreaterThan(770);
      }

      const legal = items.filter(
        (t) =>
          t.y >= FORMAT_87_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_87_LEGAL_CLIP.topY + 1 &&
          t.x >= FORMAT_87_LEGAL_CLIP.x - 2 &&
          /In witness whereof|accomplished|surrendered|delivery order/i.test(t.str),
      );
      expect(legal.length).toBeGreaterThanOrEqual(2);
      for (const t of legal) {
        expect(t.x + t.w).toBeLessThanOrEqual(575);
        expect(t.y).toBeGreaterThan(104.5);
        expect(t.y).toBeLessThan(145);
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
      expect(hasH(550.5, 20, 575)).toBe(true);
      expect(hasH(447.5, 20, 575)).toBe(true);
      expect(hasV(298.5, 448, 805)).toBe(true);
    },
  );

  it(
    'prints each container once when marks only echo container nos',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_87_CODE,
        {
          ...LIVE,
          marks: 'CUD89304, FCIU828705, FCIU828705',
          containerNo: 'CUD89304, FCIU828705',
          sealNo: '',
          pol: 'CHENNAI (EX MADRAS), INDIA — LONG PORT NAME',
          commodity: 'VALVE MATERIALS FOR INDUSTRIAL MACHINERY PARTS AND SPARES',
        },
        { purpose: 'generate' },
      );
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');
      expect(text.match(/CUD89304/g)?.length).toBe(1);
      expect(text.match(/FCIU828705/g)?.length).toBe(1);
      expect(text).not.toMatch(/CUD89304,\s*FCIU828705/);
      expect(text).toMatch(/CHENNAI/);
      expect(text).toMatch(/VALVE MATERIALS/);
      await doc.destroy();
    },
  );
});
