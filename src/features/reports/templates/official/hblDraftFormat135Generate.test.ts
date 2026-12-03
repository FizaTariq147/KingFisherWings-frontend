import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_135_LEGAL_CEILING,
  FORMAT_135_LOGO_BOX,
  FORMAT_135_PIN_LINES,
  HBL_DRAFT_FORMAT_135_CODE,
  isFormat135PinDemoGlyph,
} from './hblDraftFormat135';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format135-1291',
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
  shipperLines: ['Live Shipper LLC', 'Chennai Road 12', 'Chennai, India'],
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali Free Zone', 'Dubai, UAE'],
  notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
  hblNo: 'HBL-F135-1291-001',
  jobNumber: 'JOB-AE-11-135-00135',
  referenceNo: 'REF/135/1291',
  pol: 'CHENNAI, INDIA',
  pod: 'JEBEL ALI, UAE',
  vesselFlight: 'CMA CGM / 8887',
  pieces: '125',
  grossWeight: '18000',
  measurement: '24',
  commodity: 'VALVE MATERIALS FOR MACHINERY PARTS',
  marks: 'NIL MARKS',
  containerNo: "ABCU9877666 - 20' DC",
  sealNo: 'SL345566',
  incoterm: 'FREIGHT PREPAID',
  numberOfBls: '3',
  executedAt: 'CHENNAI',
  printedBy: 'ops@zayan.example',
};

type TextItem = { str: string; x: number; y: number; w: number; size: number };

async function readFirstPage(bytes: Uint8Array) {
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
        size: Math.abs(Number(tr[3] || tr[0] || 0)),
      };
    });
  const text = items.map((i) => i.str).join(' ').replace(/\s+/g, ' ');
  return { doc, page, items, text };
}

const at = (items: TextItem[], re: RegExp, x: number, y: number, tol = 1) =>
  items.some((t) => re.test(t.str) && Math.abs(t.x - x) < tol && Math.abs(t.y - y) < tol);

describe('HBL_DRAFT_REPORT_FORMAT_135 measured generate', () => {
  it('has measured face 595x842 and normalized org chrome (logo under title, letterhead below logo, no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_135_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_135_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_135_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    // Full pin image box.
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(302, 0);
    expect(chrome.logo!.y).toBeCloseTo(662, 0);
    expect(chrome.logo!.width).toBeCloseTo(269, 0);
    expect(chrome.logo!.height).toBeCloseTo(130, 0);
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_135_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_135_LOGO_BOX.y, 0);
    // Company NOT on the Email glyph (raw company@347.1,606.1).
    expect(chrome.company?.x).toBeCloseTo(316, 0);
    expect(chrome.company?.y).toBeCloseTo(646, 0);
    expect(chrome.company!.y).toBeLessThan(FORMAT_135_LOGO_BOX.y);
    // Hub / TEL / EMAIL replace the letterhead glyphs below the logo, above routing.
    expect(chrome.addressLines.map((l) => Math.round(l.y))).toEqual([633, 620, 606]);
    expect(chrome.addressLines.every((l) => l.x >= 316)).toBe(true);
    // None of them is the raw "Originals" label @425,539.5.
    expect(chrome.addressLines.every((l) => l.y > FORMAT_135_LEGAL_CEILING - 2)).toBe(true);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.barcode).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(FORMAT_135_PIN_LINES).toHaveLength(31);

    // Pin demo glyph predicate: always drops demo values, never matches static labels.
    const demo: Array<[number, number, number]> = [
      [401.1, 646.3, 10],
      [422.2, 632.9, 10],
      [358.7, 619.5, 10],
      [447.2, 801.3, 10],
      [23, 788.5, 8],
      [23, 714.5, 8],
      [23, 682.3, 8],
      [22, 554.5, 8],
      [164, 553.5, 8],
      [164, 524.5, 8],
      [302, 526.5, 8],
      [425, 526.5, 8],
      [450.8, 485.5, 8],
      [52, 413.5, 8],
    ];
    for (const [x, y, s] of demo) expect(isFormat135PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(true);
    const labels: Array<[number, number, number]> = [
      [23, 816.1, 11],
      [303, 818.5, 8],
      [303, 801.3, 10],
      [23, 802.5, 8],
      [23, 726.5, 8],
      [23, 645.5, 8],
      [22, 567.5, 8],
      [164, 567.5, 8],
      [22, 538.5, 8],
      [113, 538.5, 8],
      [164, 538.5, 8],
      [302, 539.5, 8],
      [425, 539.5, 8],
      [24, 510.5, 8],
      [52, 425.7, 8],
      [23, 92.5, 8],
      [303, 58.5, 8],
      [24, 182.5, 8],
      [304, 178.8, 7],
      [304, 85, 7],
    ];
    for (const [x, y, s] of labels) expect(isFormat135PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(false);
  });

  it(
    'LIVE Zayan: restores rules, keeps title + legal, replaces demo/Fresa values, stamps org under logo, no agent',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_135_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      expect(generated!.blob.size).toBeLessThan(4000_000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const { doc, page, items, text } = await readFirstPage(bytes);
      expect(doc.numPages).toBe(1);

      // Face labels + black title kept.
      expect(text).toMatch(/BILL OF LADING/);
      expect(text).toMatch(/NOT NEGOTIABLE UNLESS CONSIGNED/);
      expect(text).toMatch(/Bill of Lading No\./);
      expect(text).toMatch(/Shipper/);
      expect(text).toMatch(/Consignee/);
      expect(text).toMatch(/Notify Part/);
      expect(text).toMatch(/Place of Receipt/);
      expect(text).toMatch(/Port of Loading/);
      expect(text).toMatch(/Vessel/);
      expect(text).toMatch(/Port of Discharge/);
      expect(text).toMatch(/Place of Delivery/);
      expect(text).toMatch(/No\. of Original Bills of Lading/);
      expect(text).toMatch(/Delivery Agent/);
      expect(text).toMatch(/Place and Date of Issue/);
      // Received legal kept.
      expect(text).toMatch(/Received by the Carrier/);
      expect(text).toMatch(/One\(1\) original Bill of Lading must be surrendered/);
      expect(text).toMatch(/exchange for the Goods or delivery order/);

      // Live data.
      expect(text).toMatch(/HBL-F135-1291-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/CHENNAI, INDIA/);
      expect(text).toMatch(/JEBEL ALI, UAE/);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/SL345566/);
      expect(text).toMatch(/125 PACKAGES/);
      expect(text).toMatch(/VALVE MATERIALS FOR MACHINERY PARTS/);
      expect(text).toMatch(/18000 KGS/);
      expect(text).toMatch(/18,000\.000/);
      expect(text).toMatch(/24\.000/);
      expect(text).toMatch(/3 \(THREE\)/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/QuickParcel hub/i);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*ops@zayan\.example/i);

      // Never Fresa / demo / invented identity.
      expect(text).not.toMatch(/Printed By/i);
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/NSAJED/i);
      expect(text).not.toMatch(/TTNU/i);
      expect(text).not.toMatch(/INMAA/i);
      expect(text).not.toMatch(/NHAVA/i);
      expect(text).not.toMatch(/22,700|22700/);
      expect(text).not.toMatch(/MUMBAI/i);
      expect(text).not.toMatch(/Level-1/i);
      expect(text).not.toMatch(/7806805429/);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');

      // Title stays at the pin position, in BLACK (not red).
      const title = items.find((t) => /^BILL OF LADING$/.test(t.str));
      expect(title).toBeTruthy();
      expect(title!.x).toBeCloseTo(23, 0);
      expect(title!.y).toBeCloseTo(816.1, 0);
      const notNeg = items.find((t) => /NOT NEGOTIABLE UNLESS CONSIGNED/.test(t.str));
      expect(notNeg!.x).toBeCloseTo(303, 0);
      expect(notNeg!.y).toBeCloseTo(818.5, 0);

      // Org letterhead under the logo: company @316,646, hub/TEL/EMAIL @633/620/606.
      const org = items.filter((t) => /^Zayan Logistics$/i.test(t.str));
      expect(org).toHaveLength(1);
      expect(org[0].x).toBeGreaterThanOrEqual(315);
      expect(org[0].y).toBeCloseTo(646, 0);
      const hub = items.find((t) => /QuickParcel hub/i.test(t.str));
      const tel = items.find((t) => /TEL:\s*\+971/i.test(t.str));
      const email = items.find((t) => /EMAIL:/i.test(t.str));
      expect(hub && tel && email).toBeTruthy();
      expect(hub!.y).toBeCloseTo(633, 0);
      expect(tel!.y).toBeCloseTo(620, 0);
      expect(email!.y).toBeCloseTo(606, 0);
      for (const t of [org[0], hub!, tel!, email!]) {
        expect(t.x).toBeGreaterThanOrEqual(315);
        expect(t.x + t.w).toBeLessThanOrEqual(572);
      }
      // Letterhead stays above the routing labels (@567.5).
      expect(email!.y).toBeGreaterThan(FORMAT_135_LEGAL_CEILING - 2);

      // B/L value next to its label @447.2,801.3.
      const bl = items.find((t) => /HBL-F135-1291-001/.test(t.str));
      expect(bl).toBeTruthy();
      expect(bl!.x).toBeCloseTo(447.2, 0);
      expect(bl!.y).toBeCloseTo(801.3, 0);

      // Parties inside their cells.
      expect(at(items, /Live Shipper LLC/, 22, 788.5)).toBe(true);
      expect(at(items, /Live Consignee LLC/, 22, 714.5)).toBe(true);
      expect(at(items, /Live Notify LLC/, 22, 632)).toBe(true);

      // Routing rows.
      const polItems = items.filter((t) => /CHENNAI, INDIA/.test(t.str));
      expect(polItems.some((t) => Math.abs(t.y - 554.5) < 1 && Math.abs(t.x - 22) < 1)).toBe(true);
      expect(polItems.some((t) => Math.abs(t.y - 553.5) < 1 && Math.abs(t.x - 164) < 1)).toBe(true);
      expect(at(items, /JEBEL ALI, UAE/, 164, 524.5)).toBe(true);
      expect(at(items, /JEBEL ALI, UAE/, 302, 526.5)).toBe(true);
      expect(at(items, /^CMA CGM$/, 22, 524.5)).toBe(true);
      expect(at(items, /^8887$/, 113, 524.5)).toBe(true);
      expect(at(items, /^3 \(THREE\)$/, 425, 526.5)).toBe(true);

      // Cargo row @485.4.
      expect(at(items, /^125 PACKAGES$/, 125, 485.4)).toBe(true);
      expect(at(items, /VALVE MATERIALS/, 273, 485.4)).toBe(true);
      const gw = items.find((t) => /^18000 KGS$/.test(t.str));
      expect(gw!.x).toBeCloseTo(447, 0);
      expect(gw!.y).toBeCloseTo(485.4, 0);
      expect(gw!.x + gw!.w).toBeLessThanOrEqual(515);
      expect(at(items, /^NIL MARKS$/, 24, 485.4)).toBe(true);

      // Container row @413.4.
      expect(at(items, /^ABCU9877666/, 52, 413.4)).toBe(true);
      expect(at(items, /^SL345566$/, 207, 413.4)).toBe(true);
      expect(at(items, /^125 PACKAGES$/, 317, 413.4)).toBe(true);
      expect(at(items, /^18,000\.000$/, 396, 413.4)).toBe(true);

      // Place and date of issue.
      expect(at(items, /^CHENNAI$/, 410, 52)).toBe(true);

      // Delivery Agent stays EMPTY (never an org / invented agent).
      const agentBand = items.filter(
        (t) => t.x < 298 && t.y < 100 && t.y > 25 && !/Delivery Agent/i.test(t.str),
      );
      expect(agentBand.filter((t) => /Zayan|QuickParcel|TEL:|EMAIL:|@/.test(t.str))).toHaveLength(0);
      // No For/By invented signature.
      expect(items.filter((t) => /^(For|By)\b/.test(t.str) && t.y < 70 && t.x > 300 && t.x < 400)).toHaveLength(0);

      // Received legal: kept, nothing but the pin glyphs in x≥304, y 85→180.
      const legal = items.filter((t) => t.x >= 303 && t.y >= 84 && t.y <= 180);
      expect(legal.length).toBeGreaterThanOrEqual(10);
      expect(legal.some((t) => /Received/.test(t.str) && Math.abs(t.y - 178.8) < 1)).toBe(true);
      expect(legal.some((t) => /exchange for the Goods/.test(t.str) && Math.abs(t.y - 85) < 1)).toBe(true);

      // Org logo paints into the logo slot (the pin Fresa image is replaced).
      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'logoUrl data-url must paint into logo slot').toBe(1);

      // Title is NOT red.
      const redFill = ops.fnArray.some((fn, i) => {
        if (fn !== OPS.setFillRGBColor) return false;
        const nums = Array.from((ops.argsArray[i] || []) as ArrayLike<number>).map(Number);
        return (
          nums.length >= 3 &&
          Math.abs(nums[0] - 222) < 2 &&
          Math.abs(nums[1] - 8) < 2 &&
          Math.abs(nums[2] - 4) < 2
        );
      });
      expect(redFill, 'title must stay black').toBe(false);

      // Pin rules restored.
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
      const hasV = (x: number, y1: number, y2: number) =>
        segs.some(
          (s) =>
            Math.abs(s.x1 - x) < 0.6 &&
            Math.abs(s.x2 - x) < 0.6 &&
            Math.min(s.y1, s.y2) <= y1 + 1 &&
            Math.max(s.y1, s.y2) >= y2 - 1,
        );
      expect(hasH(811.5, 40, 570), 'missing title floor H 811.5').toBe(true);
      expect(hasH(734.5, 40, 295), 'missing consignee top H 734.5').toBe(true);
      expect(hasH(654.5, 40, 295), 'missing notify top H 654.5').toBe(true);
      expect(hasH(576.5, 40, 295), 'missing routing top H 576.5').toBe(true);
      expect(hasH(548.5, 40, 570), 'missing routing mid H 548.5').toBe(true);
      expect(hasH(519.5, 40, 570), 'missing routing floor H 519.5').toBe(true);
      expect(hasV(299.5, 530, 810), 'missing party | logo divider V 299.5').toBe(true);

      await doc.destroy();
    },
  );

  it(
    'unbound preview never leaks Fresa letterhead or demo party/BL/cargo values',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_135_CODE,
        { entityBound: false, companyName: 'Zayan Logistics' },
        { purpose: 'preview' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const { doc, text } = await readFirstPage(bytes);
      expect(text).toMatch(/BILL OF LADING/);
      expect(text).toMatch(/Received by the Carrier/);
      expect(text).not.toMatch(/Printed By/i);
      expect(text).not.toMatch(
        /DEMO-SHIPPER|DEMO STEEL|NSAJED|TTNU|MUMBAI|Level-1|7806805429|INMAA|NHAVA/i,
      );
      expect(text.toLowerCase()).not.toContain('fresa');
      await doc.destroy();
    },
  );
});
