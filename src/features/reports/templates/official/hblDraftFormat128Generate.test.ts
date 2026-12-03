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
  FORMAT_128_DELIVERY_AGENT_LABEL,
  FORMAT_128_LOGO_BOX,
  HBL_DRAFT_FORMAT_128_CODE,
} from './hblDraftFormat128';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format128-1257',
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
  hblNo: 'HBL-F128-1257-001',
  jobNumber: 'JOB-AE-11-128-00128',
  referenceNo: 'REF/128/1257',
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
  printedBy: 'ops@zayan.example',
};

type TextItem = { str: string; x: number; y: number; w: number };

async function readPage(bytes: Uint8Array) {
  const doc = await getDocument({ data: bytes }).promise;
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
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
  const text = items.map((i) => i.str).join(' ');
  return { doc, page, items, text };
}

describe('HBL_DRAFT_REPORT_FORMAT_128 measured generate', () => {
  it('has measured face 595x842x1 and logo + Delivery Agent chrome (no Printed By invent)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_128_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_128_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_128_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_128_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_128_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_128_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_128_LOGO_BOX.height, 0);
    expect(chrome.logo!.x).toBeCloseTo(22, 0);
    expect(chrome.logo!.y).toBeCloseTo(793, 0);
    expect(chrome.logo!.width).toBeCloseTo(58, 0);
    expect(chrome.logo!.height).toBeCloseTo(28, 0);
    expect(chrome.issuerCompany).toBeNull();
    // Org company under the (pin-empty) Delivery Agent label — never on title chips.
    expect(chrome.company?.x).toBeCloseTo(302, 0);
    expect(chrome.company?.y).toBeCloseTo(722, 0);
    expect(chrome.company?.y).toBeLessThan(FORMAT_128_DELIVERY_AGENT_LABEL.y);
    // Signature is stamped by bound chrome as "{org} AS AGENT FOR THE CARRIER".
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 650)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 735)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => (l.width || 0) >= 250)).toBe(true);
  });

  it(
    'restores pin rules; stamps Delivery Agent / AS AGENT / parties / BL / booking / routing / cargo / logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_128_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const { doc, page, items, text } = await readPage(bytes);
      expect(doc.numPages).toBe(1);
      const view = page.view;
      expect(Math.round(view[2] - view[0])).toBe(595);
      expect(Math.round(view[3] - view[1])).toBe(842);

      // Pin static labels survive.
      expect(text).toMatch(/BILL OF LADING FOR OCEAN/i);
      expect(text).toMatch(/TRANSPORT OR MULTIMODAL/i);
      expect(text).toMatch(/B\/L No\./i);
      expect(text).toMatch(/Booking No\./i);
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).toMatch(/Country of Origin/i);
      expect(text).toMatch(/Place of Receipt/i);
      expect(text).toMatch(/Port of Loading/i);
      expect(text).toMatch(/Container No\s*\/\s*Type/i);
      expect(text).toMatch(/Freight Payable At/i);
      expect(text).toMatch(/\bPrepaid\b/);
      expect(text).toMatch(/\bCollect\b/);

      // Live values.
      expect(text).toMatch(/HBL-F128-1257-001/);
      expect(text).toMatch(/JOB-AE-11-128-00128/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*oliviacontentmarketing@gmail\.com/i);
      expect(text).toMatch(/CHENNAI/i);
      expect(text).toMatch(/JEBEL\s*ALI/i);
      expect(text).toMatch(/CMA CGM/i);
      expect(text).toMatch(/9807/);
      expect(text).toMatch(/125 PACKAGES/i);
      expect(text).toMatch(/VALVE MATERIALS/i);
      expect(text).toMatch(/18000\s*KGS/i);
      expect(text).toMatch(/24 CBM/i);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/SL945566/);
      expect(text).toMatch(/18,000\.000/);
      expect(text).toMatch(/MOVE TYPE\s*:\s*FCL/i);
      expect(text).toMatch(/AS AGENT FOR THE CARRIER/i);

      // Never invent Printed By / copy Fresa demo identity or pin demo values.
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/NSAJED/i);
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/TTNU/i);
      expect(text).not.toMatch(/NHAVA/i);
      expect(text).not.toMatch(/GENERAL CARGO/i);
      expect(text).not.toMatch(/BOM\/EXP/i);
      expect(text).not.toMatch(/INMAA/i);
      expect(text).not.toMatch(/22,?700/);
      expect(text).not.toMatch(/\bCREATED\b/);

      // B/L value stamped exactly once, in the title chip (right of V 438.5).
      const bl = items.filter((t) => /HBL-F128-1257-001/i.test(t.str));
      expect(bl.length).toBe(1);
      expect(bl[0].x).toBeGreaterThanOrEqual(440);
      expect(bl[0].y).toBeGreaterThan(795);
      expect(bl[0].y).toBeLessThan(812);

      // Booking value stamped once under the Booking No. label.
      const booking = items.filter((t) => /JOB-AE-11-128-00128/i.test(t.str));
      expect(booking.length).toBe(1);
      expect(booking[0].x).toBeGreaterThanOrEqual(300);
      expect(booking[0].x).toBeLessThan(440);
      expect(booking[0].y).toBeGreaterThan(745);
      expect(booking[0].y).toBeLessThan(783);

      // Title stack keeps pin glyphs.
      const titleGlyphs = items.filter(
        (t) =>
          /BILL OF LADING FOR OCEAN|TRANSPORT OR MULTIMODAL/i.test(t.str) &&
          t.x >= 300 &&
          t.y >= 790,
      );
      expect(titleGlyphs.length).toBeGreaterThanOrEqual(2);

      // Org chrome lives ONLY in Delivery Agent cell + signature — not in title band.
      const agentOrg = items.filter(
        (t) => /^Zayan Logistics$/i.test(t.str) && t.y < 735 && t.y > 650,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(301);
        expect(t.y).toBeGreaterThan(700);
      }
      const titleOrg = items.filter((t) => /Zayan Logistics/i.test(t.str) && t.y >= 790);
      expect(titleOrg.length).toBe(0);
      const agentContact = items.filter(
        (t) => /^(TEL|EMAIL):/i.test(t.str) && t.y < 735 && t.y > 650,
      );
      expect(agentContact.length).toBe(2);
      for (const t of agentContact) {
        expect(t.x).toBeGreaterThanOrEqual(301);
      }
      const agentLabel = items.filter((t) => /^Delivery Agent$/i.test(t.str));
      expect(agentLabel.length).toBe(1);
      expect(agentLabel[0].y).toBeCloseTo(FORMAT_128_DELIVERY_AGENT_LABEL.y, 0);

      // Signature line: "{org} AS AGENT FOR THE CARRIER" @305,29.8 — no For/By invent.
      const asAgent = items.filter((t) => /AS AGENT FOR THE CARRIER/i.test(t.str));
      expect(asAgent.length).toBe(1);
      expect(asAgent[0].str).toMatch(/^Zayan Logistics AS AGENT FOR THE CARRIER$/);
      expect(asAgent[0].x).toBeCloseTo(305, 0);
      expect(asAgent[0].y).toBeCloseTo(29.8, 0);
      expect(items.filter((t) => /^(For|By)\b/i.test(t.str) && t.y < 60).length).toBe(0);

      // Parties (left column, V 299.5).
      const shipper = items.filter((t) => /Live Shipper LLC/i.test(t.str));
      expect(shipper.length).toBeGreaterThanOrEqual(1);
      for (const t of shipper) {
        expect(t.x).toBeLessThan(299);
        expect(t.y).toBeGreaterThanOrEqual(722);
        expect(t.y).toBeLessThanOrEqual(785);
      }
      const consignee = items.filter((t) => /Live Consignee LLC/i.test(t.str));
      expect(consignee.length).toBeGreaterThanOrEqual(1);
      for (const t of consignee) {
        expect(t.x).toBeLessThan(299);
        expect(t.y).toBeGreaterThanOrEqual(650);
        expect(t.y).toBeLessThanOrEqual(712);
      }
      const notify = items.filter((t) => /Live Notify LLC/i.test(t.str));
      expect(notify.length).toBeGreaterThanOrEqual(1);
      for (const t of notify) {
        expect(t.x).toBeLessThan(299);
        expect(t.y).toBeGreaterThan(568);
        expect(t.y).toBeLessThan(645);
      }

      // Routing.
      const receipt = items.filter((t) => /CHENNAI/i.test(t.str) && t.x >= 300 && t.y > 570 && t.y < 600);
      expect(receipt.length).toBeGreaterThanOrEqual(1);
      const pol = items.filter((t) => /CHENNAI/i.test(t.str) && t.x < 160 && t.y > 510 && t.y < 530);
      expect(pol.length).toBeGreaterThanOrEqual(1);
      const pod = items.filter(
        (t) => /JEBEL\s*ALI/i.test(t.str) && t.x >= 160 && t.x < 300 && t.y > 510 && t.y < 530,
      );
      expect(pod.length).toBeGreaterThanOrEqual(1);
      const delivery = items.filter(
        (t) => /JEBEL\s*ALI/i.test(t.str) && t.x >= 300 && t.y > 510 && t.y < 530,
      );
      expect(delivery.length).toBeGreaterThanOrEqual(1);
      const vessel = items.filter((t) => /^CMA CGM$/i.test(t.str) && t.x < 160 && t.y > 540 && t.y < 556);
      expect(vessel.length).toBe(1);
      const voyage = items.filter((t) => /^9807$/.test(t.str) && t.x >= 160 && t.y > 540 && t.y < 556);
      expect(voyage.length).toBe(1);

      // Cargo row + container row.
      const cargoPkgs = items.filter((t) => /125 PACKAGES/i.test(t.str) && t.y > 470 && t.y < 480);
      expect(cargoPkgs.length).toBe(1);
      expect(cargoPkgs[0].x).toBeCloseTo(152, 0);
      const cargoGross = items.filter((t) => /18000\s*KGS/i.test(t.str) && t.y > 470 && t.y < 480);
      expect(cargoGross.length).toBe(1);
      expect(cargoGross[0].x).toBeCloseTo(433, 0);
      const cbm = items.filter((t) => /24 CBM/i.test(t.str) && t.y > 470 && t.y < 480);
      expect(cbm.length).toBe(1);
      const containerRow = items.filter((t) => /ABCU9877666/.test(t.str) && t.y > 418 && t.y < 431);
      expect(containerRow.length).toBe(1);
      const sealRow = items.filter((t) => /SL945566/.test(t.str) && t.y > 418 && t.y < 431);
      expect(sealRow.length).toBe(1);
      const tableGross = items.filter((t) => /18,000\.000/.test(t.str) && t.y > 418 && t.y < 431);
      expect(tableGross.length).toBe(1);
      expect(tableGross[0].x + tableGross[0].w).toBeLessThanOrEqual(423);
      const containerCount = items.filter((t) => /1 Container\(s\)/i.test(t.str));
      expect(containerCount.length).toBe(1);
      const moveType = items.filter((t) => /MOVE TYPE\s*:\s*FCL/i.test(t.str));
      expect(moveType.length).toBe(1);
      expect(moveType[0].x).toBeCloseTo(428, 0);
      expect(moveType[0].y).toBeCloseTo(164.5, 0);

      // Logo: org PNG painted into the pin logo box @22×793 58×28.
      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageIdx = ops.fnArray
        .map((fn, i) => (fn === OPS.paintImageXObject ? i : -1))
        .filter((i) => i >= 0);
      expect(imageIdx.length, 'logoUrl data-url must paint into logo slot').toBeGreaterThanOrEqual(1);
      const logoDraws = imageIdx.filter((idx) => {
        // The 1×1 test PNG is fit-centred (never upscaled) inside the 58×28 box.
        for (let j = idx - 1; j >= Math.max(0, idx - 8); j--) {
          if (ops.fnArray[j] !== OPS.transform) continue;
          const m = ops.argsArray[j] as number[];
          if (
            m[0] > 0 &&
            m[3] > 0 &&
            m[0] <= 58 + 0.5 &&
            m[3] <= 28 + 0.5 &&
            m[4] >= 22 - 0.5 &&
            m[4] + m[0] <= 22 + 58 + 0.5 &&
            m[5] >= 793 - 0.5 &&
            m[5] + m[3] <= 793 + 28 + 0.5 &&
            !(m[0] === 1 && m[3] === 1 && m[4] === 0 && m[5] === 0)
          ) {
            return true;
          }
        }
        return false;
      });
      expect(logoDraws.length, 'logo must sit in pin box 22×793 58×28').toBeGreaterThanOrEqual(1);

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

      expect(hasH(791.5, 20, 575), 'missing title band floor H 791.5').toBe(true);
      expect(hasH(743.5, 300, 575), 'missing booking floor H 743.5').toBe(true);
      expect(hasH(720.5, 20, 299), 'missing shipper floor H 720.5').toBe(true);
      expect(hasH(645.5, 20, 575), 'missing consignee|origin floor H 645.5').toBe(true);
      expect(hasH(566.5, 20, 575), 'missing routing H 566.5').toBe(true);
      expect(hasH(539.5, 20, 575), 'missing routing H 539.5').toBe(true);
      expect(hasH(486, 20, 575), 'missing cargo header floor H 486').toBe(true);
      expect(hasH(146, 20, 575), 'missing freight top H 146').toBe(true);
      expect(hasH(100.5, 20, 575), 'missing freight floor H 100.5').toBe(true);
      expect(hasV(299.5, 513, 791), 'missing party|agent V 299.5').toBe(true);
      expect(hasV(438.5, 792, 822), 'missing B/L chip V 438.5').toBe(true);
      expect(hasV(161.5, 513, 567), 'missing routing V 161.5').toBe(true);
      // Pin has NO full outer page Vs — do not invent them.
      expect(hasV(20, 30, 820), 'must not invent full outer V 20').toBe(false);
      expect(hasV(575, 30, 820), 'must not invent full outer V 575').toBe(false);

      await doc.destroy();
    },
  );

  it(
    'unbound generate keeps AS AGENT FOR THE CARRIER with no Fresa identity / Printed By',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(HBL_DRAFT_FORMAT_128_CODE, {}, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const { doc, text } = await readPage(bytes);
      expect(text).toMatch(/AS AGENT FOR THE CARRIER/i);
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      await doc.destroy();
    },
  );
});
