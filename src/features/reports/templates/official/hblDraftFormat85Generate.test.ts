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
  FORMAT_85_DELIVERY_AGENT_LABEL,
  FORMAT_85_LEGAL_CLIP,
  FORMAT_85_LOGO_BOX,
  HBL_DRAFT_FORMAT_85_CODE,
} from './hblDraftFormat85';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format85-1020',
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
  hblNo: 'HBL-F85-1020-001',
  jobNumber: 'JOB-AE-11-85-00085',
  referenceNo: 'REF/85/1020',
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

describe('HBL_DRAFT_REPORT_FORMAT_85 measured generate', () => {
  it('has measured face 595x842 and logo + FOR DELIVERY chrome (no Printed By / no For invent)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_85_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_85_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_85_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_85_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_85_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_85_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_85_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(311, 0);
    expect(chrome.company?.y).toBeCloseTo(570.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 542)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 580)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 739.5)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y !== 722.5)).toBe(true);
    expect(FORMAT_85_DELIVERY_AGENT_LABEL.y).toBeGreaterThan(chrome.company!.y);
  });

  it(
    'restores borders, wraps RECEIVED legal, stamps BL/Ref/parties/FOR DELIVERY/cargo/logo in correct cells',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_85_CODE,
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
      expect(text).toMatch(/for Ocean or Combined Transport/i);
      expect(text).toMatch(/\(1\)\s*SHIPPER/i);
      expect(text).toMatch(/\(2\)\s*CONSIGNEE/i);
      expect(text).toMatch(/\(3\)\s*NOTIFY/i);
      expect(text).toMatch(/FOR DELIVERY OF GOODS APPLY TO/i);
      expect(text).toMatch(/HBL-F85-1020-001/);
      expect(text).toMatch(/REF\/85\/1020/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/QuickParcel hub/i);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/NIL MARKS/i);
      expect(text).toMatch(/125\s*PACKAGES/i);
      expect(text).toMatch(/STC:\s*VALVE MATERIALS/i);
      expect(text).toMatch(/18,?000\.000\s*KGS/i);
      expect(text).toMatch(/24\s*CBM/i);
      expect(text).toMatch(/ABCU9877666/i);
      expect(text).toMatch(/FREIGHT PREPAID/i);
      expect(text).toMatch(/as agent for and on behalf of the carrier/i);
      expect(text).toMatch(/RECEIVED by the Carrier/i);
      expect(text).toMatch(/EVERGREEN MARINE/i);
      expect(text).toMatch(/JEBEL\s*ALI/i);
      expect(text).toMatch(/PLACE AND DATE OF ISSUE/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/\bBy Zayan Logistics\b/i);
      expect(text).not.toMatch(/\bFor Zayan Logistics\b/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');
      expect(text).not.toMatch(/4G\s*LOGISTICS/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/PLMAAJEA00081/i);
      expect(text).not.toMatch(/Deep Blue Ocean/i);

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
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 585 && t.y > 545,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(301);
        expect(t.y).toBeLessThan(585);
      }
      const agentHub = items.filter(
        (t) => /QuickParcel hub/i.test(t.str) && t.x >= 301 && t.y < 568 && t.y > 548,
      );
      expect(agentHub.length).toBeGreaterThanOrEqual(1);
      expect(agentHub[0].y).toBeGreaterThan(548);
      const agentTel = items.filter(
        (t) => /TEL:\s*\+971/i.test(t.str) && t.x >= 301 && t.y < 560 && t.y > 540,
      );
      expect(agentTel.length).toBeGreaterThanOrEqual(1);
      expect(agentTel[0].y).toBeLessThan(agentHub[0].y);

      const shipperItems = items.filter((t) => /Live Shipper LLC/i.test(t.str));
      expect(shipperItems.length).toBeGreaterThanOrEqual(1);
      for (const t of shipperItems) {
        expect(t.x).toBeLessThan(286);
        expect(t.y).toBeGreaterThan(658);
        expect(t.y).toBeLessThan(722);
      }

      const consigneeItems = items.filter((t) => /Live Consignee LLC/i.test(t.str));
      expect(consigneeItems.length).toBeGreaterThanOrEqual(1);
      for (const t of consigneeItems) {
        expect(t.x).toBeLessThan(286);
        expect(t.y).toBeGreaterThan(583);
        expect(t.y).toBeLessThan(648);
      }

      const notifyItems = items.filter((t) => /Live Notify LLC/i.test(t.str));
      expect(notifyItems.length).toBeGreaterThanOrEqual(1);
      for (const t of notifyItems) {
        expect(t.x).toBeLessThan(286);
        expect(t.y).toBeGreaterThan(540);
        expect(t.y).toBeLessThan(573);
      }

      // Vessel must sit in (9) cell — not in notify band (pin demo scramble).
      const vesselItems = items.filter((t) => /EVERGREEN MARINE/i.test(t.str));
      expect(vesselItems.length).toBeGreaterThanOrEqual(1);
      for (const t of vesselItems) {
        expect(t.x).toBeLessThan(286);
        expect(t.y).toBeGreaterThan(498);
        expect(t.y).toBeLessThan(532);
      }

      // POL under (11) — not under vessel label.
      const polItems = items.filter((t) => /CHENNAI \(EX MADRAS\)/i.test(t.str));
      expect(polItems.length).toBeGreaterThanOrEqual(1);
      for (const t of polItems) {
        expect(t.x).toBeLessThan(150);
        expect(t.y).toBeGreaterThan(467);
        expect(t.y).toBeLessThan(498);
      }

      const marksItems = items.filter((t) => /NIL MARKS/i.test(t.str));
      expect(marksItems.length).toBeGreaterThanOrEqual(1);
      for (const t of marksItems) {
        expect(t.x).toBeLessThan(150);
        expect(t.y).toBeGreaterThan(430);
        expect(t.y).toBeLessThan(455);
      }

      const blItems = items.filter((t) => /HBL-F85-1020-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(430);
        expect(t.y).toBeGreaterThan(730);
      }

      const refItems = items.filter((t) => /REF\/85\/1020/i.test(t.str));
      expect(refItems.length).toBeGreaterThanOrEqual(1);

      const legal = items.filter(
        (t) =>
          t.y >= FORMAT_85_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_85_LEGAL_CLIP.topY + 1 &&
          t.x >= FORMAT_85_LEGAL_CLIP.x - 2 &&
          /RECEIVED by the Carrier|Merchant agrees|unknown by the Carrier|In witness whereof/i.test(
            t.str,
          ),
      );
      expect(legal.length).toBeGreaterThanOrEqual(2);
      for (const t of legal) {
        expect(t.x + t.w).toBeLessThanOrEqual(575);
        expect(t.y).toBeGreaterThan(119.5);
        expect(t.y).toBeLessThan(210.5);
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
            Math.abs(s.y1 - y) < 0.6 &&
            Math.abs(s.y2 - y) < 0.6 &&
            Math.min(s.x1, s.x2) <= x1 + 1 &&
            Math.max(s.x1, s.x2) >= x2 - 1,
        );

      expect(hasH(732.5, 21, 286), 'missing shipper floor H 732.5').toBe(true);
      expect(hasH(658.5, 21, 286), 'missing consignee floor H 658.5').toBe(true);
      expect(hasH(540.5, 21, 286), 'missing notify/vessel floor H 540.5').toBe(true);
      expect(hasH(467.5, 21, 573), 'missing cargo header H 467.5').toBe(true);
      expect(hasH(119.5, 324, 436), 'missing legal/declared H 119.5').toBe(true);

      await doc.destroy();
    },
  );
});
