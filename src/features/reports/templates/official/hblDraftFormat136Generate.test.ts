import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_136_LEGAL_CEILING,
  FORMAT_136_LOGO_BOX,
  FORMAT_136_PIN_LINES,
  FORMAT_136_PIN_LINES_P2,
  HBL_DRAFT_FORMAT_136_CODE,
  isFormat136PinDemoGlyph,
} from './hblDraftFormat136';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format136-1293',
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
  hblNo: 'HBL-F136-1293-001',
  jobNumber: 'JOB-AE-11-136-00136',
  referenceNo: 'REF/136/1293',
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

describe('HBL_DRAFT_REPORT_FORMAT_136 measured generate', () => {
  it('has measured face 595x842x2 and normalized org chrome (logo under chips, letterhead under logo, signatureBy, no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_136_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_136_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_136_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(385, 0);
    expect(chrome.logo!.y).toBeCloseTo(721, 0);
    expect(chrome.logo!.width).toBeCloseTo(101.5, 1);
    expect(chrome.logo!.height).toBeCloseTo(49, 1);
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_136_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_136_LOGO_BOX.y, 0);
    // Company under the logo, left-aligned (not on the Fresa glyph @374.3).
    expect(chrome.company?.x).toBeCloseTo(320, 0);
    expect(chrome.company?.y).toBeCloseTo(711.4, 1);
    expect(chrome.company!.y).toBeLessThan(FORMAT_136_LOGO_BOX.y);
    expect(chrome.addressLines.map((l) => Math.round(l.y))).toEqual([700, 690, 680]);
    expect(chrome.addressLines.every((l) => l.x >= 320)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y >= FORMAT_136_LEGAL_CEILING)).toBe(true);
    expect(chrome.companyWipes?.length).toBe(4);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.issuerAddressLines).toEqual([]);
    expect(chrome.signatureBy).toBeTruthy();
    expect(chrome.signatureBy!.x).toBeCloseTo(439.5, 1);
    expect(chrome.signatureBy!.y).toBeCloseTo(108.5, 1);
    expect(chrome.barcode).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(FORMAT_136_PIN_LINES).toHaveLength(31);
    expect(FORMAT_136_PIN_LINES_P2).toHaveLength(4);

    // Pin demo glyph predicate: always drops demo values, never matches static labels / legal.
    const demo: Array<[number, number, number]> = [
      [374.3, 711.4, 9],
      [412.9, 700.5, 7],
      [427.7, 691.1, 7],
      [320.4, 681.8, 7],
      [354.9, 658.3, 8],
      [457.3, 791.5, 8],
      [454.4, 776.5, 8],
      [23, 780.5, 8],
      [23, 705.5, 8],
      [23, 694.7, 8],
      [23, 673.3, 8],
      [166, 553.5, 8],
      [22, 526.5, 7],
      [166, 524.5, 8],
      [22, 497.4, 8],
      [304, 497.4, 8],
      [20, 458.4, 8],
      [20, 447.7, 8],
      [20, 437, 8],
      [257.4, 459.5, 7],
      [222, 444.4, 8],
      [468, 458.4, 8],
      [252.9, 174.3, 8],
      [52.4, 126.5, 8],
      [212.5, 126.5, 8],
      [348, 126.5, 8],
      [439.5, 108.5, 8],
    ];
    for (const [x, y, s] of demo) {
      expect(isFormat136PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(true);
    }
    const labels: Array<[number, number, number]> = [
      [191.8, 809.1, 11],
      [367, 790.4, 9],
      [335.7, 776.5, 8],
      [23, 794.5, 8],
      [23, 720.5, 8],
      [23, 645.5, 8],
      [22, 567.5, 8],
      [166, 567.5, 8],
      [22, 538.5, 8],
      [166, 538.5, 8],
      [22, 510.4, 8],
      [166, 510.4, 8],
      [304, 510.4, 8],
      [438, 510.4, 8],
      [304, 566.5, 8],
      [304.5, 647.6, 6],
      [303.5, 639.5, 6],
      [304.5, 593.5, 6],
      [349.8, 585.5, 6],
      [39.7, 483.4, 8],
      [133, 483.4, 8],
      [260.1, 472.7, 8],
      [459.6, 483.4, 8],
      [517, 483.4, 8],
      [42.2, 141.4, 8],
      [196.1, 141.4, 8],
      [319.5, 141.4, 8],
      [441, 141.4, 8],
      [211.1, 157.5, 7],
      [24, 109.5, 8],
      [110.1, 44.5, 7],
      [129.4, 35.1, 7],
      [466.4, 33.5, 8],
    ];
    for (const [x, y, s] of labels) {
      expect(isFormat136PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(false);
    }
  });

  it(
    'LIVE Zayan: restores rules, keeps title + labels + legal, replaces demo/Fresa values, org under logo, For Zayan once, 2 pages',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_136_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      expect(generated!.blob.size).toBeLessThan(4000_000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const { doc, page, items, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(2);
      const vp = page.getViewport({ scale: 1 });
      expect(Math.round(vp.width)).toBe(595);
      expect(Math.round(vp.height)).toBe(842);

      // Face labels + black title kept.
      expect(text).toMatch(/MULTIMODAL TRANSPORT DOCUMENT/);
      expect(text).toMatch(/MTD Number/);
      expect(text).toMatch(/Shipment Reference No/);
      expect(text).toMatch(/Consignor/);
      expect(text).toMatch(/Consignee \(or order\)/);
      expect(text).toMatch(/Notify Address/);
      expect(text).toMatch(/Delivery Agent/);
      expect(text).toMatch(/Port of Loading/);
      expect(text).toMatch(/Port of Discharge/);
      expect(text).toMatch(/Place of Delivery/);
      expect(text).toMatch(/Mode \/ Means of Transport/);
      expect(text).toMatch(/Authorised Signatory/);
      expect(text).toMatch(/description of goods \( said to contain\)/);
      expect(text).toMatch(/Registration No\./);
      // Taken-in-charge legal kept.
      expect(text).toMatch(/Taken in charge in apparently good condition/);
      expect(text).toMatch(/One of the MTD \(S\) must be surrendered/);
      expect(text).toMatch(/below one of which being accompolished/);

      // Live data.
      expect(text).toMatch(/HBL-F136-1293-001/);
      expect(text).toMatch(/REF\/136\/1293/);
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
      expect(text).toMatch(/18,000\.000/);
      expect(text).toMatch(/24\.000/);
      expect(text).toMatch(/FREIGHT PREPAID/);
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
      expect(text).not.toMatch(/BOM\/EXP/i);
      expect(text).not.toMatch(/MUMBAI/i);
      expect(text).not.toMatch(/NHAVA/i);
      expect(text).not.toMatch(/CAP SAN JUAN/i);
      expect(text).not.toMatch(/22,700|22700/);
      expect(text).not.toMatch(/Level-1/i);
      expect(text).not.toMatch(/7806805429/);
      expect(text).not.toMatch(/MTO\/DGS/i);
      expect(text).not.toMatch(/1544/);
      expect(text).not.toMatch(/FREIGHT COLLECT/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');

      // Title stays at the pin position (black).
      const title = items.find((t) => /^MULTIMODAL TRANSPORT DOCUMENT$/.test(t.str));
      expect(title).toBeTruthy();
      expect(title!.x).toBeCloseTo(191.8, 0);
      expect(title!.y).toBeCloseTo(809.1, 0);
      // Chip labels at the pin position.
      expect(at(items, /^MTD Number$/, 367, 790.4)).toBe(true);
      expect(at(items, /^Shipment Reference No$/, 335.7, 776.5)).toBe(true);
      expect(at(items, /^Consignor$/, 23, 794.5)).toBe(true);
      expect(at(items, /^Consignee \(or order\)$/, 23, 720.5)).toBe(true);
      expect(at(items, /^Notify Address$/, 23, 645.5)).toBe(true);
      expect(at(items, /^Delivery Agent$/, 304, 566.5)).toBe(true);
      expect(at(items, /^Authorised Signatory$/, 466.4, 33.5)).toBe(true);

      // Registration label restamped once, value blank.
      const reg = items.filter((t) => /Registration No\./.test(t.str));
      expect(reg).toHaveLength(1);
      expect(reg[0].x).toBeCloseTo(354.9, 0);
      expect(reg[0].y).toBeCloseTo(658.3, 0);
      expect(reg[0].str.replace(/\s+/g, ' ').trim()).toBe('Registration No. :');

      // Org letterhead under the logo: company @320,711.4, hub/TEL/EMAIL @700/690/680.
      const org = items.filter((t) => /^Zayan Logistics$/i.test(t.str));
      expect(org).toHaveLength(1);
      expect(org[0].x).toBeGreaterThanOrEqual(319);
      expect(org[0].y).toBeCloseTo(711.4, 0);
      const hub = items.find((t) => /QuickParcel hub/i.test(t.str));
      const tel = items.find((t) => /TEL:\s*\+971/i.test(t.str));
      const email = items.find((t) => /EMAIL:/i.test(t.str));
      expect(hub && tel && email).toBeTruthy();
      expect(hub!.y).toBeCloseTo(700, 0);
      expect(tel!.y).toBeCloseTo(690, 0);
      expect(email!.y).toBeCloseTo(680, 0);
      for (const t of [org[0], hub!, tel!, email!]) {
        expect(t.x).toBeGreaterThanOrEqual(319);
        expect(t.x + t.w).toBeLessThanOrEqual(572);
      }
      // Letterhead stays above the Registration row / legal.
      expect(email!.y).toBeGreaterThan(FORMAT_136_LEGAL_CEILING);

      // MTD + Ref values next to their labels.
      const mtd = items.filter((t) => /HBL-F136-1293-001/.test(t.str));
      expect(mtd).toHaveLength(1);
      expect(mtd[0].x).toBeCloseTo(457.3, 0);
      expect(mtd[0].y).toBeCloseTo(791.5, 0);
      const ref = items.filter((t) => /REF\/136\/1293/.test(t.str));
      expect(ref).toHaveLength(1);
      expect(ref[0].x).toBeCloseTo(454.4, 0);
      expect(ref[0].y).toBeCloseTo(776.5, 0);

      // Parties inside their cells.
      expect(at(items, /Live Shipper LLC/, 23, 780.5)).toBe(true);
      expect(at(items, /Live Consignee LLC/, 23, 705.5)).toBe(true);
      expect(at(items, /Live Notify LLC/, 23, 632)).toBe(true);

      // Routing rows.
      expect(at(items, /CHENNAI, INDIA/, 166, 553.5)).toBe(true);
      expect(at(items, /JEBEL ALI, UAE/, 22, 526.5)).toBe(true);
      expect(at(items, /JEBEL ALI, UAE/, 166, 524.5)).toBe(true);
      expect(at(items, /CMA CGM/, 22, 497.4)).toBe(true);
      expect(at(items, /^FCL$/, 304, 497.4)).toBe(true);

      // Cargo.
      expect(at(items, /^ABCU9877666/, 20, 458.4)).toBe(true);
      expect(at(items, /^125 PACKAGES$/, 20, 447.7)).toBe(true);
      expect(at(items, /^NIL MARKS$/, 133, 458.4)).toBe(true);
      expect(at(items, /VALVE MATERIALS/, 222, 444.4)).toBe(true);
      expect(at(items, /^18,000\.000$/, 468, 458.4)).toBe(true);
      expect(at(items, /^24\.000$/, 517, 458.4)).toBe(true);

      // Freight row.
      expect(at(items, /^FREIGHT PREPAID$/, 52, 126.5)).toBe(true);
      expect(at(items, /^FREIGHT PREPAID$/, 252.9, 174.3)).toBe(true);
      expect(at(items, /^3 \(THREE\)$/, 348, 126.5)).toBe(true);
      expect(at(items, /^CHENNAI$/, 441, 126.5)).toBe(true);

      // Delivery Agent stays EMPTY (never an org / invented agent).
      const agentBand = items.filter(
        (t) => t.x >= 300 && t.y > 548 && t.y < 575 && !/Delivery Agent/i.test(t.str),
      );
      expect(agentBand).toHaveLength(0);

      // For {org}: exactly one signature line @439.5,108.5, pin FOR FRESA… gone.
      const forLines = items.filter((t) => /^For\b/i.test(t.str) && t.y < 120 && t.x > 400);
      expect(forLines).toHaveLength(1);
      expect(forLines[0].str).toBe('For Zayan Logistics');
      expect(forLines[0].x).toBeCloseTo(439.5, 0);
      expect(forLines[0].y).toBeCloseTo(108.5, 0);

      // Taken-in-charge legal: kept, only the pin glyphs in x≥303, y 583→650.
      const legal = items.filter((t) => t.x >= 303 && t.y >= 583 && t.y <= 650);
      expect(legal.length).toBeGreaterThanOrEqual(8);
      expect(legal.some((t) => /Taken in charge/.test(t.str) && Math.abs(t.y - 647.6) < 1)).toBe(true);
      expect(
        legal.some((t) => /below one of which/.test(t.str) && Math.abs(t.y - 585.5) < 1),
      ).toBe(true);

      // Org logo paints into the logo slot (the pin Fresa image is replaced).
      const { ops, OPS, hasH, hasV } = await readSegments(page);
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'logoUrl data-url must paint into logo slot').toBe(1);

      // Title is black (not red).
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
      expect(hasH(822, 40, 570), 'missing outer top').toBe(true);
      expect(hasH(20, 40, 570), 'missing outer bottom').toBe(true);
      expect(hasV(20, 40, 800), 'missing outer left').toBe(true);
      expect(hasV(575, 40, 800), 'missing outer right').toBe(true);
      expect(hasH(804.5, 40, 570), 'missing title floor H 804.5').toBe(true);
      expect(hasH(730.5, 40, 295), 'missing consignee top H 730.5').toBe(true);
      expect(hasH(654.5, 40, 570), 'missing notify / registration H 654.5').toBe(true);
      expect(hasH(576.5, 40, 570), 'missing routing top H 576.5').toBe(true);
      expect(hasH(548.5, 40, 295), 'missing routing mid H 548.5').toBe(true);
      expect(hasH(519.5, 40, 570), 'missing routing floor H 519.5').toBe(true);
      expect(hasH(120.5, 40, 570), 'missing freight floor H 120.5').toBe(true);
      expect(hasH(151, 40, 570), 'missing freight top H 151').toBe(true);
      expect(hasV(299.5, 500, 800), 'missing party | logo divider V 299.5').toBe(true);
      expect(hasV(298.5, 40, 150), 'missing signature divider V 298.5').toBe(true);
      expect(hasH(800, 430, 570), 'missing MTD chip top').toBe(true);
      expect(hasH(770, 430, 570), 'missing Ref chip bottom').toBe(true);

      // Page 2 = blank terms back: outer box only, no text, no invented content.
      const p2 = await readPage(bytes, 2);
      expect(p2.items).toHaveLength(0);
      const p2Vp = p2.page.getViewport({ scale: 1 });
      expect(Math.round(p2Vp.width)).toBe(595);
      expect(Math.round(p2Vp.height)).toBe(842);
      const p2Segs = await readSegments(p2.page);
      expect(p2Segs.hasH(822, 40, 570), 'p2 outer top').toBe(true);
      expect(p2Segs.hasH(20, 40, 570), 'p2 outer bottom').toBe(true);
      expect(p2Segs.hasV(20, 40, 800), 'p2 outer left').toBe(true);
      expect(p2Segs.hasV(575, 40, 800), 'p2 outer right').toBe(true);
      expect(
        p2Segs.ops.fnArray.filter((fn) => fn === p2Segs.OPS.paintImageXObject),
        'page 2 has no logo / image',
      ).toHaveLength(0);
      // Only outer-box coordinates on page 2.
      const outerOnly = p2Segs.segs.every(
        (s) =>
          (Math.abs(s.y1 - s.y2) < 0.6 && (Math.abs(s.y1 - 822) < 0.6 || Math.abs(s.y1 - 20) < 0.6)) ||
          (Math.abs(s.x1 - s.x2) < 0.6 && (Math.abs(s.x1 - 20) < 0.6 || Math.abs(s.x1 - 575) < 0.6)),
      );
      expect(outerOnly, 'page 2 must hold the outer box only').toBe(true);
      await p2.doc.destroy();

      await doc.destroy();
    },
  );

  it(
    'unbound preview never leaks Fresa letterhead, demo party / MTD / cargo values or the MTO registration',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_136_CODE,
        { entityBound: false, companyName: 'Zayan Logistics' },
        { purpose: 'preview' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const { doc, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(2);
      expect(text).toMatch(/MULTIMODAL TRANSPORT DOCUMENT/);
      expect(text).toMatch(/Taken in charge in apparently good condition/);
      expect(text).toMatch(/Registration No\./);
      expect(text).not.toMatch(/Printed By/i);
      expect(text).not.toMatch(
        /DEMO-SHIPPER|DEMO STEEL|NSAJED|TTNU|BOM\/EXP|MUMBAI|Level-1|7806805429|NHAVA|CAP SAN JUAN|MTO\/DGS|1544|FREIGHT COLLECT|JEDDAH|22,700/i,
      );
      expect(text.toLowerCase()).not.toContain('fresa');
      await doc.destroy();
    },
  );
});
