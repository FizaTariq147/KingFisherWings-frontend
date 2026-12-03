import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_143_LOGO_BOX,
  FORMAT_143_PIN_LINES,
  HBL_DRAFT_FORMAT_143_CODE,
  isFormat143FreightCollectHeader,
  isFormat143LegalGlyph,
  isFormat143PinDemoGlyph,
} from './hblDraftFormat143';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hbl-format143-1341');

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const LIVE = {
  entityBound: true,
  companyName: 'Zayan Logistics',
  companyAddress: 'Zayan Hub Tower, Dubai Airport Free Zone, Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@zayan.example',
  logoUrl: TINY_PNG,
  shipperLines: ['Live Shipper LLC', 'Chennai Road 12', 'Chennai, India'],
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali Free Zone', 'Dubai, UAE'],
  notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
  hblNo: 'HBL-F143-1341-001',
  jobNumber: 'JOB-AE-11-143-00143',
  pol: 'CHENNAI, INDIA',
  pod: 'JEBEL ALI, UAE',
  vesselFlight: 'CMA CGM / 8887',
  pieces: '88',
  grossWeight: '9500',
  commodity: 'AUTO SPARE PARTS',
  marks: 'LOT 77 MARKS',
  containerNo: "MSKU1234567 - 40' HC",
  sealNo: 'SL999111',
  incoterm: 'FREIGHT PREPAID',
  numberOfBls: '3',
  executedAt: 'CHENNAI',
  executedOn: '28-JAN-26',
  printedBy: 'ops@zayan.example',
};

type TextItem = { str: string; x: number; y: number; w: number; size: number };

async function readPage(bytes: Uint8Array, pageNo: number) {
  const doc = await getDocument({ data: bytes.slice() }).promise;
  const page = await doc.getPage(pageNo);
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

type Seg = { x1: number; y1: number; x2: number; y2: number };

async function readSegments(page: Awaited<ReturnType<typeof readPage>>['page']) {
  const ops = await page.getOperatorList();
  const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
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
  return { ops, OPS, segs, hasH, hasV };
}

const at = (items: TextItem[], re: RegExp, x: number, y: number, tol = 1) =>
  items.some((t) => re.test(t.str) && Math.abs(t.x - x) < tol && Math.abs(t.y - y) < tol);

describe('HBL_DRAFT_REPORT_FORMAT_143 measured generate', () => {
  it('has measured face 595x842x1, normalized org chrome (logo set, company + address under logo, no Printed By) and pin demo predicate', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_143_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_143_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_143_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    // CRITICAL: the raw logo is null — the normalizer must set the pin logo box.
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(324, 0);
    expect(chrome.logo!.y).toBeCloseTo(692, 0);
    expect(chrome.logo!.width).toBeCloseTo(224, 0);
    expect(chrome.logo!.height).toBeCloseTo(108, 0);
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_143_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_143_LOGO_BOX.y, 0);
    // Company sits UNDER the logo (not on the BL NO row).
    expect(chrome.company).toBeTruthy();
    expect(chrome.company!.x).toBeCloseTo(340, 0);
    expect(chrome.company!.y).toBeCloseTo(679, 0);
    expect(chrome.company!.y).toBeLessThan(chrome.logo!.y);
    expect(chrome.addressLines.map((b) => b.y)).toEqual([664, 652, 640]);
    expect(chrome.addressLines.every((b) => b.x === 340)).toBe(true);
    // Wipes stay above the For delivery label (@575.5) and right of V 299.5.
    expect(chrome.companyWipes?.length).toBe(4);
    for (const w of chrome.companyWipes ?? []) {
      expect(w.x).toBeGreaterThanOrEqual(301);
      expect(w.y).toBeGreaterThanOrEqual(585);
    }
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.issuerAddressLines).toEqual([]);
    // Bare org under "For and on behalf of" is stamped in bound chrome (no For prefix).
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.barcode).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    // The raw (catalogue) slots are normalized too.
    expect(raw?.logo?.x).toBeCloseTo(324, 0);
    expect(raw?.company?.y).toBeCloseTo(679, 0);
    expect(raw?.footer.printedByLabel).toBeNull();
    expect(FORMAT_143_PIN_LINES).toHaveLength(32);

    // Pin demo glyph predicate: drops letterhead / delivery Fresa / demo values, never labels.
    const demo: Array<[number, number, number]> = [
      [359.9, 679.2, 11],
      [405.5, 664.4, 9],
      [424.5, 652.3, 9],
      [352.4, 640.3, 9],
      [371.9, 628.2, 9],
      [302, 562.5, 7],
      [302, 553.1, 7],
      [302, 543.8, 7],
      [402, 808.7, 7],
      [23, 779.5, 7],
      [23, 770.1, 7],
      [23, 760.8, 7],
      [23, 695.5, 7],
      [23, 648.6, 7],
      [23, 612.5, 7],
      [23, 593.8, 7],
      [23, 499.5, 7],
      [153, 500.5, 7],
      [22, 469.5, 7],
      [23, 369.4, 7],
      [23, 360, 7],
      [23, 322.5, 7],
      [132, 397.5, 7],
      [133, 341.5, 7],
      [133, 332.1, 7],
      [203, 396.5, 7],
      [203, 387.1, 7],
      [203, 368.4, 7],
      [203, 359, 7],
      [433, 388.1, 7],
      [433, 342.1, 7],
      [529.4, 397.5, 7],
      [279, 220.5, 7],
      [204, 201.2, 7],
      [361, 177.7, 7],
      [200, 134.9, 7],
      [305, 139.9, 7],
      [304, 104.9, 7],
      [304, 66.9, 7],
    ];
    for (const [x, y, s] of demo) {
      expect(isFormat143PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(true);
    }
    const labels: Array<[number, number, number]> = [
      [356, 808.2, 7],
      [23, 791.5, 7],
      [23, 707.5, 7],
      [23, 624.5, 7],
      [302, 575.5, 7],
      [23, 541.5, 7],
      [153, 541.5, 7],
      [23, 513.5, 7],
      [153, 514.5, 7],
      [23, 483.5, 7],
      [153, 483.5, 7],
      [303, 483.5, 7],
      [240.8, 448.3, 8],
      [23, 432.5, 7],
      [132, 432.5, 7],
      [222.8, 432.5, 7],
      [448.5, 432.5, 7],
      [522.8, 432.5, 7],
      [23, 397.5, 7],
      [23, 388.1, 7],
      [23, 378.8, 7],
      [23, 341.2, 7],
      [433, 397.5, 7],
      [433, 351.5, 7],
      [199, 220.5, 7],
      [432, 220.5, 7],
      [21, 200.7, 7],
      [21, 178.2, 7],
      [201, 178.2, 7],
      [325, 178.2, 7],
      [452, 178.2, 7],
      [21, 161.5, 7],
      [128, 161.5, 7],
      [201, 161.5, 7],
      [303, 160.5, 7],
      [302, 125.5, 7],
      [302, 90.5, 7],
      [304, 31.5, 7],
      [519, 32.5, 7],
    ];
    for (const [x, y, s] of labels) {
      expect(isFormat143PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(false);
    }
    // RECEIVED legal (size 5, left) is always kept.
    for (const y of [92.7, 86, 79.3, 72.6, 65.9, 59.2, 52.5, 45.8, 39.1, 32.4, 23.7]) {
      expect(isFormat143LegalGlyph(22, y, 5)).toBe(true);
      expect(isFormat143PinDemoGlyph(22, y, 5, 'X'), `legal ${y}`).toBe(false);
    }
  });

  it(
    'LIVE Zayan: restores rules, keeps labels + DRAFT + For and on behalf of + As Carrier/Agent, replaces demo/Fresa values, logo paints, Zayan under logo AND delivery agent AND signature',
    { timeout: 120000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(HBL_DRAFT_FORMAT_143_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const { doc, page, items, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(1);
      const vp = page.getViewport({ scale: 1 });
      expect(Math.round(vp.width)).toBe(595);
      expect(Math.round(vp.height)).toBe(842);

      // Face labels kept.
      expect(text).toMatch(/BL NO \. :/);
      expect(text).toMatch(/SHIPPER/);
      expect(text).toMatch(/Consignee \(If To-Order to so Indicate\)/);
      expect(text).toMatch(/Notify Address \(No claim shall attach for failure to notify\)/);
      expect(text).toMatch(/For delivery of goods Please apply to/);
      expect(text).toMatch(/Pre-Carriage by/);
      expect(text).toMatch(/Place of Receipt/);
      expect(text).toMatch(/Vessel and voyage No:/);
      expect(text).toMatch(/Port of Loading/);
      expect(text).toMatch(/Port of Discharge/);
      expect(text).toMatch(/Place of Delivery/);
      expect(text).toMatch(/Final Destination/);
      expect(text).toMatch(/Particulars Declared By Shipper/);
      expect(text).toMatch(/Container Nos Seal No/);
      expect(text).toMatch(/Gross Wt\./);
      expect(text).toMatch(/FCL\/FCL/);
      expect(text).toMatch(/CNTR\. NO\. \/TYPE \/LINER/);
      expect(text).toMatch(/MARKS AND NUMBERS/);
      expect(text).toMatch(/Gross Weight:/);
      expect(text).toMatch(/Net Weight/);
      expect(text).toMatch(/SHIPPED ON BOARD :/);
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/Total No\. of Containers or packages \(in words\)/);
      expect(text).toMatch(/Freight Amount As Charges/);
      expect(text).toMatch(/\bCollect\b/);
      expect(text).toMatch(/Payble At/);
      expect(text).toMatch(/Place and Date of Issue/);
      expect(text).toMatch(/Number of Original MTD\(s\)/);
      expect(text).toMatch(/RECEIVED in apparent good order and condition/);
      expect(text).toMatch(/accomplished\. The other\(s\) to be void\./);
      expect(text).toMatch(/For and on behalf of/);
      expect(text).toMatch(/As Carrier/);
      expect(text).toMatch(/As Agent/);
      expect(text).toMatch(/Terms of Bill of Lading continued on the back hereof/);

      // Live values replace demo.
      expect(text).toMatch(/HBL-F143-1341-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/CHENNAI, INDIA/);
      expect(text).toMatch(/JEBEL ALI, UAE/);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/MSKU1234567/);
      expect(text).toMatch(/88 PACKAGES/);
      expect(text).toMatch(/STC: AUTO SPARE PARTS/);
      expect(text).toMatch(/9,500\.000 KGS/);
      expect(text).toMatch(/FREIGHT PREPAID/);
      expect(text).toMatch(/3 \(THREE\)/);
      expect(text).toMatch(/Zayan Logistics/);

      // No pin demo / Fresa leaks and no invented chrome.
      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/fresademocompany/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/PLMAAJEA/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/MUMBAI/i);
      expect(text).not.toMatch(/Level-1/i);
      expect(text).not.toMatch(/EVERGREEN/i);
      expect(text).not.toMatch(/UNITED ARAB/i);
      expect(text).not.toMatch(/EX MADRAS/i);
      expect(text).not.toMatch(/ABCU9877666/);
      expect(text).not.toMatch(/VALVE MATERIALS/i);
      expect(text).not.toMatch(/NIL MARKS/i);
      expect(text).not.toMatch(/18,000|17,000/);
      expect(text).not.toMatch(/0 \(ZERO\)/);
      expect(text).not.toMatch(/16-JAN-19|28-JAN-19/);
      expect(text).not.toMatch(/ALL DESTINATION CHARGES/i);
      expect(text).not.toMatch(/\bnull\b/i);
      expect(text).not.toMatch(/Printed By/i);
      expect(text.toLowerCase()).not.toContain('fresa');

      // Labels + DRAFT + For and on behalf of + As Carrier / Agent stay at the pin positions.
      expect(at(items, /^BL NO \. :/, 356, 808.2)).toBe(true);
      expect(at(items, /^SHIPPER$/, 23, 791.5)).toBe(true);
      expect(at(items, /^Consignee \(If To-Order/, 23, 707.5)).toBe(true);
      expect(at(items, /^Notify Address/, 23, 624.5)).toBe(true);
      expect(at(items, /^For delivery of goods Please apply to$/, 302, 575.5)).toBe(true);
      expect(at(items, /^Particulars Declared By Shipper$/, 240.8, 448.3)).toBe(true);
      expect(at(items, /^CNTR\. NO\. \/TYPE \/LINER$/, 23, 397.5)).toBe(true);
      expect(at(items, /^MARKS AND NUMBERS$/, 23, 341.2)).toBe(true);
      expect(at(items, /^Gross Weight:$/, 433, 397.5)).toBe(true);
      expect(at(items, /^Net Weight$/, 433, 351.5)).toBe(true);
      expect(at(items, /^SHIPPED ON BOARD :/, 199, 220.5)).toBe(true);
      expect(at(items, /^Collect$/, 452, 178.2)).toBe(true);
      expect(isFormat143FreightCollectHeader(452, 178.2, 'Collect')).toBe(true);
      expect(at(items, /^Payble At$/, 201, 161.5)).toBe(true);
      expect(at(items, /^DRAFT$/, 432, 220.5)).toBe(true);
      expect(items.filter((t) => /^DRAFT$/.test(t.str))).toHaveLength(1);
      expect(at(items, /^For and on behalf of$/, 302, 90.5)).toBe(true);
      expect(at(items, /^As Carrier$/, 304, 31.5)).toBe(true);
      expect(at(items, /^As Agent$/, 519, 32.5)).toBe(true);
      expect(at(items, /^RECEIVED in apparent good order/, 22, 92.7)).toBe(true);

      // BL value next to its label, once.
      expect(at(items, /HBL-F143-1341-001/, 402, 808.7)).toBe(true);
      expect(items.filter((t) => /HBL-F143-1341-001/.test(t.str))).toHaveLength(1);

      // Org: letterhead UNDER the logo (company @340,679 + hub / TEL / EMAIL), the delivery
      // agent cell (org / hub / TEL EMAIL) and the bare org under For and on behalf of.
      const zayan = items.filter((t) => /^Zayan Logistics$/i.test(t.str));
      expect(zayan).toHaveLength(3);
      expect(at(zayan, /Zayan/, 340, 679)).toBe(true);
      expect(at(zayan, /Zayan/, 302, 562.5)).toBe(true);
      expect(at(zayan, /Zayan/, 304, 66.9)).toBe(true);
      expect(at(items, /^Zayan Hub Tower/, 340, 664)).toBe(true);
      expect(at(items, /^TEL: \+971541266616$/, 340, 652)).toBe(true);
      expect(at(items, /^EMAIL: ops@zayan\.example$/, 340, 640)).toBe(true);
      expect(at(items, /^Zayan Hub Tower$/, 302, 553.1)).toBe(true);
      expect(at(items, /^TEL: \+971541266616 EMAIL: ops@zayan\.example$/, 302, 543.8)).toBe(true);
      expect(items.some((t) => /^For Zayan/i.test(t.str))).toBe(false);
      expect(items.some((t) => /Zayan/i.test(t.str) && t.y > 805)).toBe(false);
      // Nothing is painted under the logo apart from the logo image itself.
      const underLogo = items.filter((t) => t.x >= 300 && t.y > 692 && t.y < 800);
      expect(underLogo.filter((t) => !/^BL NO/.test(t.str))).toHaveLength(0);
      // Nothing between the letterhead and the delivery label.
      const gap = items.filter((t) => t.x >= 300 && t.y > 576 && t.y < 620);
      expect(gap).toHaveLength(0);

      // Parties inside their cells.
      expect(at(items, /Live Shipper LLC/, 23, 779.5)).toBe(true);
      expect(at(items, /Live Consignee LLC/, 23, 695.5)).toBe(true);
      expect(at(items, /Live Notify LLC/, 23, 612.5)).toBe(true);

      // Routing (POL/POD only — Place of Receipt / Delivery stay empty on the pin; do not mirror).
      expect(at(items, /CMA CGM/, 23, 499.5)).toBe(true);
      expect(at(items, /CHENNAI, INDIA/, 153, 500.5)).toBe(true);
      expect(at(items, /JEBEL ALI, UAE/, 22, 469.5)).toBe(true);
      expect(items.some((t) => /CHENNAI/.test(t.str) && Math.abs(t.y - 528.5) < 1)).toBe(false);
      expect(items.some((t) => /JEBEL/.test(t.str) && Math.abs(t.x - 153) < 1 && Math.abs(t.y - 469.5) < 1)).toBe(
        false,
      );

      // Cargo + totals.
      expect(at(items, /^MSKU1234567 \/ 40' HC$/, 23, 369.4)).toBe(true);
      expect(at(items, /^SL999111$/, 23, 360)).toBe(true);
      expect(at(items, /^LOT 77 MARKS$/, 23, 322.5)).toBe(true);
      expect(at(items, /^1X40' HC$/, 132, 397.5)).toBe(true);
      expect(at(items, /^Total: 88\.00$/, 133, 341.5)).toBe(true);
      expect(at(items, /^PACKAGES$/, 133, 332.1)).toBe(true);
      expect(at(items, /^88 PACKAGES$/, 203, 396.5)).toBe(true);
      expect(at(items, /^STC: AUTO SPARE PARTS$/, 203, 387.1)).toBe(true);
      expect(at(items, /^FREIGHT PREPAID$/, 203, 368.4)).toBe(true);
      expect(at(items, /^9,500\.000 KGS$/, 433, 388.1)).toBe(true);
      expect(at(items, /^ONE\(1X40' HC\) CONTAINER ONLY$/, 204, 201.2)).toBe(true);
      expect(at(items, /^PREPAID$/, 361, 177.7)).toBe(true);
      expect(at(items, /^3 \(THREE\)$/, 304, 104.9)).toBe(true);
      expect(at(items, /^CHENNAI 28-JAN-26$/, 305, 139.9)).toBe(true);
      // SOB date / net weight / payable-at have no record fields (data-model gap) — stay empty,
      // never derived or copied from the pin.
      const emptyCell = (x: number, y: number) =>
        items.some((t) => t.str.trim() && Math.abs(t.x - x) < 1 && Math.abs(t.y - y) < 1);
      expect(emptyCell(279, 220.5)).toBe(false);
      expect(emptyCell(433, 342.1)).toBe(false);
      expect(emptyCell(200, 134.9)).toBe(false);

      // Org logo paints into the logo slot (raw logo is null — normalized box is the only source).
      const { ops, OPS, hasH, hasV } = await readSegments(page);
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'logoUrl data-url must paint into logo slot').toBe(1);

      // Pin rules restored.
      expect(hasH(822, 40, 570), 'missing outer top H 822').toBe(true);
      expect(hasH(800.5, 40, 570), 'missing title floor H 800.5').toBe(true);
      expect(hasH(716.5, 40, 295), 'missing consignee top H 716.5').toBe(true);
      expect(hasH(632.5, 40, 295), 'missing notify top H 632.5').toBe(true);
      expect(hasH(584.5, 310, 570), 'missing delivery top H 584.5').toBe(true);
      expect(hasH(549.5, 40, 295), 'missing routing top H 549.5').toBe(true);
      expect(hasH(522.5, 40, 295), 'missing routing mid H 522.5').toBe(true);
      expect(hasH(491.5, 40, 570), 'missing routing floor H 491.5').toBe(true);
      expect(hasH(461.5, 40, 570), 'missing cargo top H 461.5').toBe(true);
      expect(hasH(441.5, 40, 570), 'missing cargo header top H 441.5').toBe(true);
      expect(hasH(418.5, 40, 570), 'missing cargo header floor H 418.5').toBe(true);
      expect(hasH(214.5, 40, 570), 'missing cargo floor H 214.5').toBe(true);
      expect(hasH(99.5, 40, 570), 'missing signature top H 99.5').toBe(true);
      expect(hasH(21, 40, 570), 'missing outer bottom H 21').toBe(true);
      expect(hasV(299.5, 470, 800), 'missing party | logo divider V 299.5').toBe(true);
      // Pin V 150.5 is three strokes (549-523, 523-492, 493-462).
      expect(hasV(150.5, 525, 547), 'missing routing divider V 150.5 (row 1)').toBe(true);
      expect(hasV(150.5, 494, 521), 'missing routing divider V 150.5 (row 2)').toBe(true);
      expect(hasV(150.5, 464, 491), 'missing routing divider V 150.5 (row 3)').toBe(true);
      // Pin V 298.5 is two strokes (170-100, 100-20).
      expect(hasV(298.5, 105, 165), 'missing freight | issue divider V 298.5').toBe(true);
      expect(hasV(298.5, 25, 95), 'missing legal | signature divider V 298.5').toBe(true);

      await doc.destroy();
    },
  );

  it(
    'unbound preview never leaks Fresa / demo party / BL / cargo / delivery-agent values or org, keeps labels + DRAFT + legal',
    { timeout: 120000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_143_CODE,
        { entityBound: false, companyName: 'Zayan Logistics' },
        { purpose: 'preview' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const { doc, items, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(1);
      expect(text).toMatch(/BL NO \. :/);
      expect(text).toMatch(/For delivery of goods Please apply to/);
      expect(text).toMatch(/Particulars Declared By Shipper/);
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/For and on behalf of/);
      expect(text).toMatch(/As Carrier/);
      expect(text).toMatch(/RECEIVED in apparent good order/);
      expect(at(items, /^BL NO \. :/, 356, 808.2)).toBe(true);
      expect(at(items, /^DRAFT$/, 432, 220.5)).toBe(true);
      expect(text).not.toMatch(/Printed By/i);
      expect(text).not.toMatch(/\bnull\b/i);
      expect(text).not.toMatch(
        /4G LOGISTICS|AL NASER|PLMAAJEA|FRESA DEMO|fresatechnologies|fresademocompany|MUMBAI|Level-1|EVERGREEN|JEBEL ALI|EX MADRAS|ABCU9877666|VALVE MATERIALS|NIL MARKS|18,000|17,000|0 \(ZERO\)|16-JAN-19|28-JAN-19|ALL DESTINATION|ONE\(1X20/i,
      );
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text.toLowerCase()).not.toContain('demo');
      await doc.destroy();
    },
  );
});
