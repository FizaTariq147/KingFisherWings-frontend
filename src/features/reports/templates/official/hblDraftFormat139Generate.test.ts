import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_139_LEGAL_CEILING,
  FORMAT_139_LETTERHEAD_FLOOR,
  FORMAT_139_LOGO_BOX,
  FORMAT_139_PIN_LINES,
  HBL_DRAFT_FORMAT_139_CODE,
  isFormat139PinDemoGlyph,
} from './hblDraftFormat139';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format139-1324',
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
  hblNo: 'HBL-F139-1324-001',
  jobNumber: 'JOB-AE-11-139-00139',
  referenceNo: 'REF/139/1324',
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

describe('HBL_DRAFT_REPORT_FORMAT_139 measured generate', () => {
  it('has measured face 595x842x1 and normalized org chrome (logo under chips, letterhead right of logo, signatureBy, no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_139_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_139_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_139_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(300, 0);
    expect(chrome.logo!.y).toBeCloseTo(716, 0);
    expect(chrome.logo!.width).toBeCloseTo(50, 0);
    expect(chrome.logo!.height).toBeCloseTo(24, 0);
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_139_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_139_LOGO_BOX.y, 0);
    // Company RIGHT of the logo, under the chips (not on the Phone line @704.9).
    expect(chrome.company?.x).toBeCloseTo(360, 0);
    expect(chrome.company?.y).toBeCloseTo(742, 0);
    expect(chrome.company!.x).toBeGreaterThan(FORMAT_139_LOGO_BOX.x + FORMAT_139_LOGO_BOX.width);
    expect(chrome.addressLines.map((l) => Math.round(l.y))).toEqual([730, 718, 706]);
    expect(chrome.addressLines.every((l) => l.x >= 360)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y >= FORMAT_139_LETTERHEAD_FLOOR)).toBe(true);
    expect(chrome.companyWipes?.length).toBe(4);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.issuerAddressLines).toEqual([]);
    expect(chrome.signatureBy).toBeTruthy();
    expect(chrome.signatureBy!.x).toBeCloseTo(352, 1);
    expect(chrome.signatureBy!.y).toBeCloseTo(66.5, 1);
    expect(chrome.barcode).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(FORMAT_139_PIN_LINES).toHaveLength(30);
    expect(FORMAT_139_LEGAL_CEILING).toBeLessThan(FORMAT_139_LETTERHEAD_FLOOR);

    // Pin demo glyph predicate: always drops demo values, never matches static labels / legal.
    const demo: Array<[number, number, number]> = [
      [398.8, 742.4, 9],
      [430.5, 730.3, 9],
      [449.5, 718.3, 9],
      [377.4, 706.2, 9],
      [396.9, 694.1, 9],
      [406.8, 662.4, 9],
      [423.3, 649.4, 9],
      [422, 788.7, 7],
      [422, 768.7, 7],
      [23, 779.5, 7],
      [23, 695.5, 7],
      [23, 686.1, 7],
      [23, 676.8, 7],
      [23, 667.4, 7],
      [23, 658, 7],
      [23, 528.5, 7],
      [162, 528.5, 7],
      [23, 499.5, 7],
      [163, 499.5, 7],
      [22, 469.5, 7],
      [303, 469.5, 7],
      [23, 426.5, 7],
      [163, 425.5, 7],
      [163, 416.1, 7],
      [441, 426.5, 7],
      [123, 94.2, 7],
      [303, 94.2, 7],
      [433, 94.7, 7],
      [352, 66.5, 8],
    ];
    for (const [x, y, s] of demo) {
      expect(isFormat139PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(true);
    }
    const labels: Array<[number, number, number]> = [
      [50.9, 809.2, 11],
      [471, 810.2, 11],
      [332.8, 788.7, 7],
      [313.7, 768.7, 7],
      [21, 791.5, 7],
      [21, 707.5, 7],
      [21, 624.5, 7],
      [301, 567.5, 7],
      [22, 541.5, 7],
      [162, 541.5, 7],
      [23, 513.5, 7],
      [163, 513.5, 7],
      [23, 483.5, 7],
      [303, 482.5, 7],
      [442, 482.5, 7],
      [302, 637.6, 6],
      [302, 629.5, 6],
      [302, 605.4, 6],
      [302, 587.1, 6],
      [302, 579.1, 6],
      [221.8, 448.5, 7],
      [265.3, 439.1, 7],
      [450.6, 448.5, 7],
      [517.6, 448.5, 7],
      [61.6, 448.5, 7],
      [61, 439.1, 7],
      [23, 119.5, 7],
      [123, 119.5, 7],
      [304, 118.5, 7],
      [433, 119.5, 7],
      [23, 78.5, 7],
      [70.1, 31.3, 7],
      [89.4, 21.9, 7],
      [484, 21.9, 7],
    ];
    for (const [x, y, s] of labels) {
      expect(isFormat139PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(false);
    }
  });

  it(
    'LIVE Zayan: restores rules, keeps titles + labels + legal, replaces demo/Fresa/null values, org right of logo, For Zayan once, 1 page',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_139_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      expect(generated!.blob.size).toBeLessThan(4000_000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const { doc, page, items, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(1);
      const vp = page.getViewport({ scale: 1 });
      expect(Math.round(vp.width)).toBe(595);
      expect(Math.round(vp.height)).toBe(842);

      // Face labels + titles kept.
      expect(text).toMatch(/MULTI- MODAL TRANSPORT DOCUMENT/);
      expect(text).toMatch(/BILL OF LADING/);
      expect(text).toMatch(/BL\/MTD Number/);
      expect(text).toMatch(/Shipment Reference Number/);
      expect(text).toMatch(/Consignor/);
      expect(text).toMatch(/Consignee/);
      expect(text).toMatch(/Notify Address/);
      expect(text).toMatch(/To Obtain Delivery Contact/);
      expect(text).toMatch(/Taken in charge in apparently good condition/);
      expect(text).toMatch(/Place of Acceptance/);
      expect(text).toMatch(/Port of Loading/);
      expect(text).toMatch(/Port of Discharge/);
      expect(text).toMatch(/Port of Delivery/);
      expect(text).toMatch(/Authorised Signatory/);
      expect(text).toMatch(/TERMS CONTINUED/);
      expect(text).toMatch(/FMC Reg No\./);

      // Live values replace demo.
      expect(text).toMatch(/HBL-F139-1324-001/);
      expect(text).toMatch(/REF\/139\/1324/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/CHENNAI, INDIA/);
      expect(text).toMatch(/JEBEL ALI, UAE/);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/125 PACKAGES/);
      expect(text).toMatch(/18,000\.000 KGS/);
      expect(text).toMatch(/VALVE MATERIALS/);
      expect(text).toMatch(/For Zayan Logistics/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/QuickParcel hub/);

      // No pin demo / Fresa / null leaks.
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/NSAJED/i);
      expect(text).not.toMatch(/BOM\/EXP/i);
      expect(text).not.toMatch(/TTNU/i);
      expect(text).not.toMatch(/MUMBAI/i);
      expect(text).not.toMatch(/NHAVA/i);
      expect(text).not.toMatch(/JEDDAH/i);
      expect(text).not.toMatch(/22,700|22700/);
      expect(text).not.toMatch(/Level-1/i);
      expect(text).not.toMatch(/7806805429/);
      expect(text).not.toMatch(/MTO\/DGS/i);
      expect(text).not.toMatch(/1544/);
      expect(text).not.toMatch(/FMC.*null/i);
      expect(text).not.toMatch(/\bnull\b/i);
      expect(text).not.toMatch(/Printed By/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');

      // Titles stay at the pin positions.
      expect(at(items, /^MULTI- MODAL TRANSPORT DOCUMENT$/, 50.9, 809.2)).toBe(true);
      expect(at(items, /^BILL OF LADING$/, 471, 810.2)).toBe(true);
      // Chip labels / static labels at the pin position.
      expect(at(items, /^BL\/MTD Number$/, 332.8, 788.7)).toBe(true);
      expect(at(items, /^Shipment Reference Number$/, 313.7, 768.7)).toBe(true);
      expect(at(items, /^Consignor \/ Shipper$/, 21, 791.5)).toBe(true);
      expect(at(items, /^Consignee \(or order\)$/, 21, 707.5)).toBe(true);
      expect(at(items, /^Notify Address$/, 21, 624.5)).toBe(true);
      expect(at(items, /^To Obtain Delivery Contact$/, 301, 567.5)).toBe(true);
      expect(at(items, /^Authorised Signatory$/, 484, 21.9)).toBe(true);

      // FMC label restamped once, value blank.
      const fmc = items.filter((t) => /FMC Reg No\./.test(t.str));
      expect(fmc).toHaveLength(1);
      expect(fmc[0].x).toBeCloseTo(423.3, 0);
      expect(fmc[0].y).toBeCloseTo(649.4, 0);
      expect(fmc[0].str.replace(/\s+/g, ' ').trim()).toBe('FMC Reg No. :');

      // Org letterhead right of logo: company @360,742, hub/TEL/EMAIL @730/718/706.
      const org = items.filter((t) => /^Zayan Logistics$/i.test(t.str));
      expect(org).toHaveLength(1);
      expect(org[0].x).toBeGreaterThanOrEqual(359);
      expect(org[0].y).toBeCloseTo(742, 0);
      const hub = items.find((t) => /QuickParcel hub/i.test(t.str));
      const tel = items.find((t) => /TEL:\s*\+971/i.test(t.str));
      const email = items.find((t) => /EMAIL:/i.test(t.str));
      expect(hub && tel && email).toBeTruthy();
      expect(hub!.y).toBeCloseTo(730, 0);
      expect(tel!.y).toBeCloseTo(718, 0);
      expect(email!.y).toBeCloseTo(706, 0);
      for (const t of [org[0], hub!, tel!, email!]) {
        expect(t.x).toBeGreaterThanOrEqual(359);
        expect(t.x + t.w).toBeLessThanOrEqual(572);
      }
      // Letterhead stays above MTO / FMC rows and legal.
      expect(email!.y).toBeGreaterThan(FORMAT_139_LETTERHEAD_FLOOR);

      // BL + Ref values next to their labels.
      expect(at(items, /HBL-F139-1324-001/, 422, 788.7)).toBe(true);
      expect(at(items, /REF\/139\/1324/, 422, 768.7)).toBe(true);
      expect(items.filter((t) => /HBL-F139-1324-001/.test(t.str))).toHaveLength(1);
      expect(items.filter((t) => /REF\/139\/1324/.test(t.str))).toHaveLength(1);

      // Parties inside their cells.
      expect(at(items, /Live Shipper LLC/, 23, 779.5)).toBe(true);
      expect(at(items, /Live Consignee LLC/, 23, 695.5)).toBe(true);
      expect(at(items, /Live Notify LLC/, 23, 610)).toBe(true);

      // Routing rows.
      expect(at(items, /CHENNAI, INDIA/, 162, 528.5)).toBe(true);
      expect(at(items, /JEBEL ALI, UAE/, 23, 499.5)).toBe(true);
      expect(at(items, /CMA CGM/, 22, 469.5)).toBe(true);
      expect(at(items, /^FCL$/, 303, 469.5)).toBe(true);

      // Cargo.
      expect(at(items, /^ABCU9877666/, 23, 426.5)).toBe(true);
      expect(at(items, /^125 PACKAGES$/, 163, 425.5)).toBe(true);
      expect(at(items, /VALVE MATERIALS/, 163, 416.1)).toBe(true);
      expect(at(items, /^18,000\.000 KGS$/, 441, 426.5)).toBe(true);

      // Freight row.
      expect(at(items, /^3 \(THREE\)$/, 303, 94.2)).toBe(true);
      expect(at(items, /^CHENNAI$/, 433, 94.7)).toBe(true);

      // To Obtain Delivery Contact stays EMPTY (never an org / invented agent).
      const agentBand = items.filter(
        (t) => t.x >= 300 && t.y > 540 && t.y < 575 && !/To Obtain Delivery Contact/i.test(t.str),
      );
      expect(agentBand).toHaveLength(0);

      // For {org}: exactly one signature line @352,66.5, pin FOR FRESA… gone.
      const forLines = items.filter((t) => /^For\b/i.test(t.str) && t.y < 80 && t.x > 300);
      expect(forLines).toHaveLength(1);
      expect(forLines[0].str).toBe('For Zayan Logistics');
      expect(forLines[0].x).toBeCloseTo(352, 0);
      expect(forLines[0].y).toBeCloseTo(66.5, 0);

      // Taken-in-charge legal: kept, only the pin glyphs in x≥301, y 575→640.
      const legal = items.filter((t) => t.x >= 301 && t.y >= 575 && t.y <= 640);
      expect(legal.length).toBeGreaterThanOrEqual(6);
      expect(legal.some((t) => /Taken in charge/.test(t.str) && Math.abs(t.y - 637.6) < 1)).toBe(true);
      expect(
        legal.some((t) => /one of which being accomplished/.test(t.str) && Math.abs(t.y - 579.1) < 1),
      ).toBe(true);

      // Org logo paints into the logo slot (the pin Fresa image is replaced).
      const { ops, OPS, hasH, hasV } = await readSegments(page);
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'logoUrl data-url must paint into logo slot').toBe(1);

      // Pin rules restored.
      expect(hasH(822, 40, 570), 'missing outer top').toBe(true);
      expect(hasH(21, 40, 570), 'missing outer bottom').toBe(true);
      expect(hasV(20, 40, 800), 'missing outer left').toBe(true);
      expect(hasV(575, 40, 800), 'missing outer right').toBe(true);
      expect(hasH(799, 430, 570), 'missing BL chip top H 799').toBe(true);
      expect(hasH(760, 430, 570), 'missing Ref chip bottom H 760').toBe(true);
      expect(hasH(716.5, 40, 295), 'missing consignee top H 716.5').toBe(true);
      expect(hasH(632.5, 40, 295), 'missing notify top H 632.5').toBe(true);
      expect(hasH(576.5, 310, 570), 'missing legal floor H 576.5').toBe(true);
      expect(hasH(549.5, 40, 295), 'missing routing top H 549.5').toBe(true);
      expect(hasH(522.5, 40, 295), 'missing routing mid H 522.5').toBe(true);
      expect(hasH(491.5, 40, 570), 'missing routing floor H 491.5').toBe(true);
      expect(hasH(434.5, 40, 570), 'missing cargo header floor H 434.5').toBe(true);
      expect(hasH(126.5, 40, 570), 'missing freight top H 126.5').toBe(true);
      expect(hasH(86.5, 40, 570), 'missing freight floor H 86.5').toBe(true);
      expect(hasV(299.5, 470, 800), 'missing party | logo divider V 299.5').toBe(true);
      expect(hasV(301.5, 30, 120), 'missing signature divider V 301.5').toBe(true);

      await doc.destroy();
    },
  );

  it(
    'unbound preview never leaks Fresa letterhead, demo party / BL / cargo values, MTO or FMC null',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_139_CODE,
        { entityBound: false, companyName: 'Zayan Logistics' },
        { purpose: 'preview' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const { doc, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(1);
      expect(text).toMatch(/MULTI- MODAL TRANSPORT DOCUMENT/);
      expect(text).toMatch(/Taken in charge in apparently good condition/);
      expect(text).toMatch(/FMC Reg No\./);
      expect(text).not.toMatch(/Printed By/i);
      expect(text).not.toMatch(/\bnull\b/i);
      expect(text).not.toMatch(
        /DEMO-SHIPPER|DEMO STEEL|NSAJED|TTNU|BOM\/EXP|MUMBAI|Level-1|7806805429|NHAVA|CAP SAN JUAN|MTO\/DGS|1544|JEDDAH|22,700/i,
      );
      expect(text.toLowerCase()).not.toContain('fresa');
      await doc.destroy();
    },
  );
});