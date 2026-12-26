import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_142_LOGO_BOX,
  FORMAT_142_PIN_LINES,
  FORMAT_142_PIN_LINES_P2,
  HBL_DRAFT_FORMAT_142_CODE,
  isFormat142LegalGlyph,
  isFormat142PinDemoGlyph,
} from './hblDraftFormat142';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hbl-format142-1339');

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
  hblNo: 'HBL-F142-1339-001',
  jobNumber: 'JOB-AE-11-142-00142',
  referenceNo: 'REF/142/1339',
  pol: 'CHENNAI, INDIA',
  pod: 'JEBEL ALI, UAE',
  vesselFlight: 'CMA CGM / 8887',
  pieces: '88',
  grossWeight: '9500',
  measurement: '12.5',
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
  // pdfjs transfers the buffer to its worker — hand it a copy so a page-2 read still works.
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

describe('HBL_DRAFT_REPORT_FORMAT_142 measured generate', () => {
  it('has measured face 595x842x2, normalized org chrome (logo, company + address under logo, For signatureBy, no Printed By) and pin demo predicate', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_142_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_142_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_142_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(331, 0);
    expect(chrome.logo!.y).toBeCloseTo(663, 0);
    expect(chrome.logo!.width).toBeCloseTo(207, 0);
    expect(chrome.logo!.height).toBeCloseTo(100, 0);
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_142_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_142_LOGO_BOX.y, 0);
    // Company sits UNDER the logo (not on the title band / BL chip).
    expect(chrome.company).toBeTruthy();
    expect(chrome.company!.x).toBeCloseTo(340, 0);
    expect(chrome.company!.y).toBeCloseTo(650, 0);
    expect(chrome.company!.y).toBeLessThan(chrome.logo!.y);
    expect(chrome.addressLines.map((b) => b.y)).toEqual([636, 624, 612]);
    expect(chrome.addressLines.every((b) => b.x === 340)).toBe(true);
    // Wipes stay above the MTO row (@588) and right of V 299.5.
    expect(chrome.companyWipes?.length).toBe(4);
    for (const w of chrome.companyWipes ?? []) {
      expect(w.x).toBeGreaterThanOrEqual(301);
      expect(w.y).toBeGreaterThanOrEqual(595);
    }
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.issuerAddressLines).toEqual([]);
    expect(chrome.signatureBy).toBeTruthy();
    expect(chrome.signatureBy!.x).toBeCloseTo(304, 0);
    expect(chrome.signatureBy!.y).toBeCloseTo(76.5, 1);
    expect(chrome.barcode).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    // The raw (catalogue) slots are normalized too.
    expect(raw?.company?.y).toBeCloseTo(650, 0);
    expect(raw?.footer.printedByLabel).toBeNull();
    expect(FORMAT_142_PIN_LINES).toHaveLength(27);
    expect(FORMAT_142_PIN_LINES_P2).toHaveLength(4);

    // Pin demo glyph predicate: drops letterhead / MTO / demo values, never static labels / legal.
    const demo: Array<[number, number, number]> = [
      [360.9, 650.2, 11],
      [406.5, 636.4, 9],
      [425.5, 624.3, 9],
      [353.4, 612.3, 9],
      [372.9, 600.2, 9],
      [314.6, 588.1, 9],
      [387, 788.7, 7],
      [23, 779.5, 7],
      [23, 770.1, 7],
      [23, 760.8, 7],
      [23, 695.5, 7],
      [23, 648.6, 7],
      [23, 612.5, 7],
      [23, 593.8, 7],
      [23, 499.5, 7],
      [303, 498.5, 7],
      [22, 469.5, 7],
      [534.1, 426.5, 7],
      [194, 425.5, 7],
      [23, 417.1, 7],
      [194, 416.1, 7],
      [441, 417.1, 7],
      [194, 397.4, 7],
      [194, 388, 7],
      [23, 379.6, 7],
      [441, 371.1, 7],
      [23, 199.5, 7],
      [292, 199.5, 7],
      [123, 95.7, 7],
      [304, 95.7, 7],
      [433, 95.7, 7],
      [304, 76.5, 8],
    ];
    for (const [x, y, s] of demo) {
      expect(isFormat142PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(true);
    }
    const labels: Array<[number, number, number]> = [
      [92.2, 809.2, 11],
      [302, 788.7, 7],
      [376.5, 788.7, 7],
      [302, 773.7, 7],
      [23, 791.5, 7],
      [23, 707.5, 7],
      [23, 624.5, 7],
      [22, 541.5, 7],
      [303, 541.5, 7],
      [443, 541.5, 7],
      [23, 513.5, 7],
      [303, 512.5, 7],
      [23, 483.5, 7],
      [303, 482.5, 7],
      [442, 482.5, 7],
      [23, 448.5, 7],
      [102, 448.5, 7],
      [228.9, 448.5, 7],
      [450.6, 448.5, 7],
      [517.6, 448.5, 7],
      [23, 426.5, 7],
      [23, 398.4, 7],
      [441, 426.5, 7],
      [441, 380.5, 7],
      [191, 199.5, 7],
      [207.6, 176.2, 8],
      [23, 118.5, 7],
      [123, 118.5, 7],
      [304, 118.5, 7],
      [433, 118.5, 7],
      [23, 78.5, 7],
      [23, 23.7, 7],
      [481.7, 21.9, 7],
    ];
    for (const [x, y, s] of labels) {
      expect(isFormat142PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(false);
    }
    // Take in Charge legal is always kept.
    for (const y of [166.5, 157.1, 147.8, 138.4]) {
      expect(isFormat142LegalGlyph(23, y, 7)).toBe(true);
      expect(isFormat142PinDemoGlyph(23, y, 7, 'X'), `legal ${y}`).toBe(false);
    }
  });

  it(
    'LIVE Zayan: restores rules, keeps titles + labels + legal, replaces demo/Fresa values, MTO wiped, logo paints, Zayan under logo + For Zayan, page 2 terms back, 2 pages',
    { timeout: 120000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(HBL_DRAFT_FORMAT_142_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const { doc, page, items, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(2);
      const vp = page.getViewport({ scale: 1 });
      expect(Math.round(vp.width)).toBe(595);
      expect(Math.round(vp.height)).toBe(842);

      // Face labels + titles kept.
      expect(text).toMatch(/BILL OF LADING FOR COMBINED TRANSPORT OR MULTIMODAL TRANSPORT/);
      expect(text).toMatch(/Consignor \/ Shipper/);
      expect(text).toMatch(/Consignee/);
      expect(text).toMatch(/Notify Party/);
      expect(text).toMatch(/MTD\/ B\/L Number/);
      expect(text).toMatch(/Reference/);
      expect(text).toMatch(/Pre-Carriage by/);
      expect(text).toMatch(/Place of Receipt/);
      expect(text).toMatch(/Date of Receipt/);
      expect(text).toMatch(/Port of Loading/);
      expect(text).toMatch(/Port of Discharge/);
      expect(text).toMatch(/Vessel\/Voyage/);
      expect(text).toMatch(/Place of Delivery/);
      expect(text).toMatch(/CNTR\. NO\. \/ SEAL NO\. \/ TYPE/);
      expect(text).toMatch(/MARKS AND NUMBERS/);
      expect(text).toMatch(/GR\. WT \(KGS\)/);
      expect(text).toMatch(/NT\. WT \(KGS\)/);
      expect(text).toMatch(/SHIPPED ON BOARD DATE/);
      expect(text).toMatch(/Above particulars furnished by Shipper\/Consignee/);
      expect(text).toMatch(/Take in Charge in apparently good condition/);
      expect(text).toMatch(/where of the original MTD/);
      // Legal is restamped in full (face runs are cut at 120 glyphs) and exactly once.
      expect(text).toMatch(/as mentioned above, unless otherwise stated\. The MTO, in accordance with/);
      expect(text).toMatch(/to be void/);
      expect(items.filter((t) => /^Take in Charge in apparently/.test(t.str))).toHaveLength(1);
      expect(text).toMatch(/Freight Amount/);
      expect(text).toMatch(/Freight Payable at/);
      expect(text).toMatch(/Number of Original BL\/MTD\(s\)/);
      expect(text).toMatch(/Place and Date of Issue/);
      expect(text).toMatch(/Other Particulars/);
      expect(text).toMatch(/\(TERMS CONTINUED ON BACK HEREOF\)/);
      expect(text).toMatch(/Authorised Signatory/);

      // Live values replace demo.
      expect(text).toMatch(/HBL-F142-1339-001/);
      expect(text).toMatch(/REF\/142\/1339/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/CHENNAI, INDIA/);
      expect(text).toMatch(/JEBEL ALI, UAE/);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/MSKU1234567/);
      expect(text).toMatch(/88 PACKAGES/);
      expect(text).toMatch(/STC: AUTO SPARE PARTS/);
      expect(text).toMatch(/9,500\.000/);
      expect(text).toMatch(/12\.500 CBM/);
      expect(text).toMatch(/FREIGHT PREPAID/);
      expect(text).toMatch(/3 \(THREE\)/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/For Zayan Logistics/);

      // No pin demo / Fresa leaks and no invented chrome.
      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/PLMAAJEA/i);
      expect(text).not.toMatch(/MTO\/DGS/i);
      // The official form prints this label. Its number stays blank.
      expect(text).not.toMatch(/MTO REGISTRATION NUMBER:\s*MTO/i);
      expect(text).not.toMatch(/MUMBAI/i);
      expect(text).not.toMatch(/EVERGREEN/i);
      expect(text).not.toMatch(/UNITED ARAB/i);
      expect(text).not.toMatch(/EX MADRAS/i);
      expect(text).not.toMatch(/ABCU9877666/);
      expect(text).not.toMatch(/18,000|17,000|24\.000/);
      expect(text).not.toMatch(/0 \(ZERO\)/);
      expect(text).not.toMatch(/16-JAN-19|28-JAN-19/);
      expect(text).not.toMatch(/ALL DESTINATION CHARGES/i);
      expect(text).not.toMatch(/\bnull\b/i);
      expect(text).not.toMatch(/Printed By/i);
      expect(text.toLowerCase()).not.toContain('fresa');

      // Titles / chips stay at the pin positions.
      expect(at(items, /^BILL OF LADING FOR COMBINED TRANSPORT OR MULTIMODAL TRANSPORT$/, 92.2, 809.2)).toBe(
        true,
      );
      expect(at(items, /^MTD\/ B\/L Number/, 302, 788.7)).toBe(true);
      expect(at(items, /^Reference/, 302, 773.7)).toBe(true);
      expect(at(items, /^Consignor \/ Shipper/, 23, 791.5)).toBe(true);
      expect(at(items, /^Consignee/, 23, 707.5)).toBe(true);
      expect(at(items, /^Notify Party/, 23, 624.5)).toBe(true);
      expect(at(items, /^CNTR\. NO\. \/ SEAL NO\. \/ TYPE$/, 23, 426.5)).toBe(true);
      expect(at(items, /^MARKS AND NUMBERS$/, 23, 398.4)).toBe(true);
      expect(at(items, /^GR\. WT \(KGS\)$/, 441, 426.5)).toBe(true);
      expect(at(items, /^NT\. WT \(KGS\)$/, 441, 380.5)).toBe(true);
      expect(at(items, /^SHIPPED ON BOARD DATE/, 191, 199.5)).toBe(true);
      expect(at(items, /^Take in Charge in apparently good condition/, 23, 166.5)).toBe(true);
      expect(at(items, /^\(Authorised Signatory\)$/, 481.7, 21.9)).toBe(true);

      // BL value next to its label, once; reference value in its row.
      expect(at(items, /HBL-F142-1339-001/, 387, 788.7)).toBe(true);
      expect(items.filter((t) => /HBL-F142-1339-001/.test(t.str))).toHaveLength(1);
      expect(at(items, /REF\/142\/1339/, 387, 773.7)).toBe(true);

      // Org: letterhead UNDER the logo (company @340,650 + hub / TEL / EMAIL) and `For {org}`.
      const company = items.filter((t) => /^Zayan Logistics$/i.test(t.str));
      expect(company).toHaveLength(1);
      expect(at(company, /Zayan/, 340, 650)).toBe(true);
      expect(at(items, /^Zayan Hub Tower/, 340, 636)).toBe(true);
      expect(at(items, /^TEL: \+971541266616/, 340, 624)).toBe(true);
      expect(at(items, /^EMAIL: ops@zayan\.example/, 340, 612)).toBe(true);
      expect(at(items, /^For Zayan Logistics$/, 304, 76.5)).toBe(true);
      expect(items.some((t) => /Zayan/i.test(t.str) && t.y > 805)).toBe(false);
      // Nothing between the letterhead and the routing top except the legal-free band (MTO wiped).
      const mtoBand = items.filter((t) => t.x >= 300 && t.y > 575 && t.y < 595);
      expect(mtoBand).toHaveLength(0);
      // Nothing is painted under the logo apart from the logo image itself.
      const underLogo = items.filter((t) => t.x >= 300 && t.y > 664 && t.y < 765);
      expect(underLogo).toHaveLength(0);

      // Parties inside their cells.
      expect(at(items, /Live Shipper LLC/, 23, 779.5)).toBe(true);
      expect(at(items, /Live Consignee LLC/, 23, 695.5)).toBe(true);
      expect(at(items, /Live Notify LLC/, 23, 612.5)).toBe(true);

      // Routing.
      expect(at(items, /CHENNAI, INDIA/, 23, 499.5)).toBe(true);
      expect(at(items, /JEBEL ALI, UAE/, 303, 498.5)).toBe(true);
      expect(at(items, /CMA CGM/, 22, 469.5)).toBe(true);

      // Cargo + freight row.
      expect(at(items, /^MSKU1234567 \/ SL999111 \/ 40' HC$/, 23, 417.1)).toBe(true);
      expect(at(items, /^LOT 77 MARKS$/, 23, 379.6)).toBe(true);
      expect(at(items, /^88 PACKAGES$/, 194, 425.5)).toBe(true);
      expect(at(items, /^STC: AUTO SPARE PARTS$/, 194, 416.1)).toBe(true);
      expect(at(items, /^FREIGHT PREPAID$/, 194, 397.4)).toBe(true);
      expect(at(items, /^FREIGHT PREPAID$/, 23, 199.5)).toBe(true);
      expect(at(items, /^9,500\.000$/, 441, 417.1)).toBe(true);
      expect(at(items, /^12\.500 CBM$/, 534.1, 426.5)).toBe(true);
      // Freight Payable at: pin CHENNAI is demo and the record has no payable-at field (data-model
      // gap, same as 136/139/141) — the cell stays empty, never derived from POL / POD.
      expect(
        items.some((t) => t.str.trim() && Math.abs(t.x - 123) < 1 && Math.abs(t.y - 95.7) < 1),
      ).toBe(false);
      expect(at(items, /^3 \(THREE\)$/, 304, 95.7)).toBe(true);
      expect(at(items, /^CHENNAI 28-JAN-26$/, 433, 95.7)).toBe(true);

      // Org logo paints into the logo slot (pin image replaced by the org logo).
      const { ops, OPS, hasH, hasV } = await readSegments(page);
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'logoUrl data-url must paint into logo slot').toBe(1);

      // Pin rules restored.
      expect(hasH(822, 40, 570), 'missing outer top H 822').toBe(true);
      expect(hasH(800.5, 40, 570), 'missing title floor H 800.5').toBe(true);
      expect(hasH(783.5, 310, 570), 'missing BL chip floor H 783.5').toBe(true);
      expect(hasH(768.5, 310, 570), 'missing Reference floor H 768.5').toBe(true);
      expect(hasH(716.5, 40, 295), 'missing consignee top H 716.5').toBe(true);
      expect(hasH(632.5, 40, 295), 'missing notify top H 632.5').toBe(true);
      expect(hasH(549.5, 40, 295), 'missing routing top H 549.5 (left)').toBe(true);
      expect(hasH(549.5, 310, 570), 'missing routing top H 549.5 (right)').toBe(true);
      expect(hasH(520.5, 40, 570), 'missing routing mid H 520.5').toBe(true);
      expect(hasH(491.5, 40, 570), 'missing routing floor H 491.5').toBe(true);
      expect(hasH(456.5, 40, 570), 'missing cargo top H 456.5').toBe(true);
      expect(hasH(434.5, 40, 570), 'missing cargo header floor H 434.5').toBe(true);
      expect(hasH(174, 40, 570), 'missing legal top H 174').toBe(true);
      expect(hasH(126.5, 40, 570), 'missing freight top H 126.5').toBe(true);
      expect(hasH(86.5, 40, 570), 'missing signature top H 86.5').toBe(true);
      expect(hasH(21, 40, 570), 'missing outer bottom H 21').toBe(true);
      expect(hasV(299.5, 460, 800), 'missing party | logo divider V 299.5').toBe(true);
      expect(hasV(441.5, 460, 490), 'missing routing divider V 441.5').toBe(true);
      expect(hasV(301.5, 30, 125), 'missing signature divider V 301.5').toBe(true);
      expect(hasV(120.5, 90, 125), 'missing freight divider V 120.5').toBe(true);

      await doc.destroy();

      // Page 2: terms back — no text, underlay raster painted, outer box restroked.
      const p2 = await readPage(bytes, 2);
      expect(p2.items).toHaveLength(0);
      expect(Math.round(p2.page.getViewport({ scale: 1 }).width)).toBe(595);
      expect(Math.round(p2.page.getViewport({ scale: 1 }).height)).toBe(842);
      const seg2 = await readSegments(p2.page);
      const p2Images = seg2.ops.fnArray.filter((fn) => fn === seg2.OPS.paintImageXObject).length;
      expect(p2Images, 'page-2 terms underlay must paint').toBe(1);
      expect(seg2.hasH(822, 40, 570), 'page 2 outer top').toBe(true);
      expect(seg2.hasH(21, 40, 570), 'page 2 outer bottom').toBe(true);
      expect(seg2.hasV(20, 40, 800), 'page 2 outer left').toBe(true);
      expect(seg2.hasV(575, 40, 800), 'page 2 outer right').toBe(true);
      await p2.doc.destroy();
    },
  );

  it(
    'unbound preview never leaks Fresa / demo party / BL / cargo / MTO values or For org, keeps titles + labels + legal, 2 pages',
    { timeout: 120000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_142_CODE,
        { entityBound: false, companyName: 'Zayan Logistics' },
        { purpose: 'preview' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const { doc, items, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(2);
      expect(text).toMatch(/BILL OF LADING FOR COMBINED TRANSPORT OR MULTIMODAL TRANSPORT/);
      expect(text).toMatch(/MTD\/ B\/L Number/);
      expect(text).toMatch(/Take in Charge in apparently good condition/);
      expect(text).toMatch(/\(Authorised Signatory\)/);
      expect(at(items, /^MTD\/ B\/L Number/, 302, 788.7)).toBe(true);
      expect(text).not.toMatch(/Printed By/i);
      expect(text).not.toMatch(/\bnull\b/i);
      expect(text).not.toMatch(
        /4G LOGISTICS|AL NASER|PLMAAJEA|MTO\/DGS|MUMBAI|EVERGREEN|JEBEL ALI|EX MADRAS|ABCU9877666|18,000|17,000|24\.000|0 \(ZERO\)|16-JAN-19|28-JAN-19|ALL DESTINATION/i,
      );
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text.toLowerCase()).not.toContain('demo');
      await doc.destroy();
    },
  );
});
