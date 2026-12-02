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
  FORMAT_109_CGTP_CLIP,
  FORMAT_109_DECLARED_CLIP,
  FORMAT_109_FORWARDING_AGENT_LABEL,
  FORMAT_109_LOGO_BOX,
  FORMAT_109_RECEIVED_CLIP,
  HBL_DRAFT_FORMAT_109_CODE,
} from './hblDraftFormat109';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format109-1156',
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
  hblNo: 'HBL-F109-1156-001',
  jobNumber: 'JOB-AE-11-109-00109',
  referenceNo: 'REF/109/1156',
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
  vesselFlight: 'CMA CGM / 9807',
  pieces: '125',
  grossWeight: '10000',
  measurement: '20',
  commodity: 'VALVE MATERIALS FOR MACHINERY PARTS',
  marks: 'NIL MARKS',
  containerNo: "ABCU9877666 - 20' DC",
  sealNo: 'SL945566',
  incoterm: "FREIGHT PREPAID / ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_109 measured generate', () => {
  it('has measured face 595x832x1 and logo + Forwarding Agent chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_109_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(832);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_109_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_109_CODE,
      widthPt: 595,
      heightPt: 832,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_109_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_109_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_109_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_109_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(302, 0);
    expect(chrome.company?.y).toBeCloseTo(684.5, 0);
    expect(FORMAT_109_FORWARDING_AGENT_LABEL.y).toBeGreaterThan(chrome.company!.y);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 657)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 692)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => (l.width || 0) >= 250)).toBe(true);
  });

  it(
    'restores borders, wraps legal, stamps Forwarding Agent/parties/BL/routing/cargo/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_109_CODE,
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
      expect(text).toMatch(/Exporter/i);
      expect(text).toMatch(/CONSIGNED TO/i);
      expect(text).toMatch(/NOTIFY PARTY/i);
      expect(text).toMatch(/FORWARDING AGENT/i);
      expect(text).toMatch(/HBL-F109-1156-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*oliviacontentmarketing@gmail\.com/i);
      expect(text).toMatch(/AGENT FOR THE CARRIER/i);
      expect(text).toMatch(/CHENNAI/i);
      expect(text).toMatch(/JEBEL\s*ALI/i);
      expect(text).toMatch(/CMA CGM/i);
      expect(text).toMatch(/9807/);
      expect(text).toMatch(/VALVE MATERIALS/i);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/NIL MARKS/i);
      expect(text).toMatch(/125\s*PACKAGES/i);
      expect(text).toMatch(/FREIGHT PREPAID/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/PLMAAJEA00081/i);
      expect(text).not.toMatch(/MBLCOPY87667888/i);
      expect(text).not.toMatch(/CMA CGM\/9887/i);
      expect(text).not.toMatch(/18,?000\.000/i);
      expect(text).not.toMatch(/24\.000\s*CBM/i);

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
            fontSize: Math.abs(Number(tr[3] || tr[0] || FORMAT_109_RECEIVED_CLIP.size)),
          };
        });

      const bl = items.filter((t) => /HBL-F109-1156-001/i.test(t.str));
      expect(bl.length).toBeGreaterThanOrEqual(1);
      for (const t of bl) {
        expect(t.x).toBeGreaterThanOrEqual(430);
        expect(t.y).toBeGreaterThan(730);
        expect(t.y).toBeLessThan(760);
      }

      // Org only in FORWARDING AGENT band — not in title letterhead (~760–800).
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 695 && t.y > 655,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(300);
        expect(t.y).toBeLessThan(695);
        expect(t.y).toBeGreaterThan(655);
      }
      const titleOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y >= 760 && t.y <= 820,
      );
      expect(titleOrg.length).toBe(0);

      const notify = items.filter((t) => /Live Notify LLC/i.test(t.str));
      expect(notify.length).toBeGreaterThanOrEqual(1);
      for (const t of notify) {
        expect(t.x).toBeLessThan(300);
        expect(t.y).toBeGreaterThan(575);
        expect(t.y).toBeLessThan(625);
      }

      // CGTP band is two pin sections split on H 228.
      const cgtpTerms = items.filter(
        (t) =>
          /All our services are conducted|Panamanian Freight Forwarders Association|apacpanama\.com/i.test(
            t.str,
          ),
      );
      expect(cgtpTerms.length).toBeGreaterThanOrEqual(2);
      for (const t of cgtpTerms) {
        expect(t.y).toBeGreaterThan(FORMAT_109_CGTP_CLIP.bottomY - 1);
        expect(t.y).toBeLessThanOrEqual(FORMAT_109_CGTP_CLIP.topY + 1);
        expect(t.y).toBeGreaterThan(228);
      }
      const declared = items.filter(
        (t) =>
          /Carrier has a policy against payment|DECLARED VALUE/i.test(t.str),
      );
      expect(declared.length).toBeGreaterThanOrEqual(2);
      for (const t of declared) {
        expect(t.y).toBeGreaterThan(FORMAT_109_DECLARED_CLIP.bottomY - 1);
        expect(t.y).toBeLessThanOrEqual(FORMAT_109_DECLARED_CLIP.topY + 1);
        expect(t.y).toBeLessThan(228);
        expect(t.y).toBeGreaterThan(208);
      }

      const received = items.filter(
        (t) =>
          t.y >= FORMAT_109_RECEIVED_CLIP.bottomY - 1 &&
          t.y <= FORMAT_109_RECEIVED_CLIP.topY + 1 &&
          t.x >= FORMAT_109_RECEIVED_CLIP.x - 2 &&
          t.x < 575 &&
          /Received by carrier|IN WITNESS WHEREOF|accepting this Bill/i.test(t.str),
      );
      expect(received.length).toBeGreaterThanOrEqual(2);
      for (const t of received) {
        expect(t.x + t.w).toBeLessThan(575);
        expect(t.y).toBeGreaterThan(FORMAT_109_RECEIVED_CLIP.bottomY - 2);
      }

      const agentFor = items.filter((t) => /^AGENT FOR THE CARRIER$/i.test(t.str));
      expect(agentFor.length).toBeGreaterThanOrEqual(1);
      for (const t of agentFor) {
        expect(t.x).toBeGreaterThan(350);
        expect(t.y).toBeGreaterThan(80);
        expect(t.y).toBeLessThan(95);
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

      expect(hasH(771.5, 20, 575), 'missing top H 771.5').toBe(true);
      expect(hasH(703.5, 20, 298), 'missing Exporter floor H 703.5').toBe(true);
      expect(hasH(629.5, 20, 299), 'missing Consignee floor H 629.5').toBe(true);
      expect(hasH(572.5, 20, 299), 'missing Notify floor H 572.5').toBe(true);
      expect(hasH(492.5, 20, 575), 'missing cargo header top H 492.5').toBe(true);
      expect(hasH(472.5, 20, 575), 'missing cargo header/value H 472.5').toBe(true);
      expect(hasV(299.5, 500, 700), 'missing party|agent V 299.5').toBe(true);
      // Pin has NO outer page Vs — do not invent them.
      expect(hasV(20, 20, 800), 'invented outer V 20').toBe(false);
      expect(hasV(575, 20, 800), 'invented outer V 575').toBe(false);

      await doc.destroy();
    },
  );
});
