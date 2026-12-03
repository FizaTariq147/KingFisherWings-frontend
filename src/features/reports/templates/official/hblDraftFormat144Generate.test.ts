import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_144_LOGO_BOX,
  FORMAT_144_PIN_LINES,
  HBL_DRAFT_FORMAT_144_CODE,
  isFormat144LegalGlyph,
  isFormat144PinDemoGlyph,
} from './hblDraftFormat144';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hbl-format144-1353');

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
  hblNo: 'HBL-F144-1353-001',
  jobNumber: 'JOB-AE-11-144-00144',
  pol: 'CHENNAI, INDIA',
  pod: 'JEBEL ALI, UAE',
  vesselFlight: 'CMA CGM / 8887',
  pieces: '88',
  grossWeight: '9500',
  measurement: '24',
  commodity: 'AUTO SPARE PARTS',
  marks: 'LOT 77 MARKS',
  containerNo: "MSKU1234567 - 40' HC",
  sealNo: 'SL999111',
  incoterm: 'FREIGHT PREPAID',
  numberOfBls: '3',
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

describe('HBL_DRAFT_REPORT_FORMAT_144 measured generate', () => {
  it('has measured face 595x842x2, normalized logo-only chrome (logo from null, no Printed By) and pin demo predicate', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_144_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_144_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_144_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    // Catalog measured logo is null — flat normalizer must set the pin logo box.
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_144_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_144_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_144_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_144_LOGO_BOX.height, 0);
    // Logo-only: no under-logo letterhead; delivery agent + Signed As Carrier live in bound chrome.
    expect(chrome.company).toBeNull();
    expect(chrome.addressLines).toEqual([]);
    expect(chrome.companyWipes).toEqual([]);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(raw?.logo?.x).toBeCloseTo(312, 0);
    expect(raw?.company).toBeNull();
    expect(raw?.footer.printedByLabel).toBeNull();

    expect(FORMAT_144_PIN_LINES).toHaveLength(20);

    // Demo cells skipped.
    for (const [x, y, s] of [
      [342, 786.3, 10],
      [23, 773.5, 8],
      [23, 700.5, 8],
      [23, 621.5, 8],
      [304, 640.5, 8],
      [164, 542.5, 8],
      [22, 515.5, 7],
      [24, 480.4, 8],
      [442, 341.5, 7],
      [402, 81.5, 8],
      [303, 50.5, 8],
    ] as const) {
      expect(isFormat144PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(true);
    }
    // Labels / legal kept.
    for (const [x, y, s] of [
      [242.5, 803.9, 14],
      [23, 788.5, 8],
      [303, 786.3, 10],
      [304, 652.5, 8],
      [22, 555.5, 8],
      [22, 499.4, 8],
      [452.9, 420.4, 8],
      [303, 33.5, 8],
      [302, 22.4, 8],
      [301, 81.5, 8],
    ] as const) {
      expect(isFormat144PinDemoGlyph(x, y, s, 'LABEL'), `${x},${y}`).toBe(false);
    }
    expect(isFormat144LegalGlyph(302, 202.6, 6)).toBe(true);
    expect(isFormat144PinDemoGlyph(302, 202.6, 6, 'X')).toBe(false);
    expect(isFormat144LegalGlyph(24, 198.4, 8)).toBe(true);
  });

  it(
    'LIVE Zayan: restores rules, keeps title/labels/legal/By/As Agents, replaces demo, logo paints, Zayan in delivery agent AND Signed As Carrier',
    { timeout: 120000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(HBL_DRAFT_FORMAT_144_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const { doc, page, items, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(2);

      expect(text).toMatch(/BILL OF LADING/);
      expect(text).toMatch(/\bB\/L\b/);
      expect(text).toMatch(/Shipper/);
      expect(text).toMatch(/Consignee/);
      expect(text).toMatch(/Notify/);
      expect(text).toMatch(/Delivery Agent's Address :/);
      expect(text).toMatch(/Place of Receipt/);
      expect(text).toMatch(/Port of Loading/);
      expect(text).toMatch(/Port of Discharge/);
      expect(text).toMatch(/Vessel\/Voy No\./);
      expect(text).toMatch(/Number of Original B\/L/);
      expect(text).toMatch(/Freight Payable at/);
      expect(text).toMatch(/Marks and Nos\/ Container No\.\/ Seal No\./);
      expect(text).toMatch(/Gross Weight/);
      expect(text).toMatch(/Measurement/);
      expect(text).toMatch(/NET WT\. :/);
      expect(text).toMatch(/SHIPPERS LOAD/);
      expect(text).toMatch(/Received by the carrier from the Shipper/);
      expect(text).toMatch(/Place and date of issue/);
      expect(text).toMatch(/^By:$| By: /);
      expect(text).toMatch(/As Agents/);

      expect(text).toMatch(/HBL-F144-1353-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/CHENNAI, INDIA/);
      expect(text).toMatch(/JEBEL ALI, UAE/);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/MSKU1234567/);
      expect(text).toMatch(/AUTO SPARE PARTS/);
      expect(text).toMatch(/9500 KGS/);
      expect(text).toMatch(/24 CBM/);
      expect(text).toMatch(/FREIGHT PREPAID/);
      expect(text).toMatch(/3 \(THREE\)/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/Signed As Carrier Zayan Logistics/);

      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/fresademocompany/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/PLMAAJEA/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/EVERGREEN/i);
      expect(text).not.toMatch(/EX MADRAS/i);
      expect(text).not.toMatch(/ABCU9877666/);
      expect(text).not.toMatch(/VALVE MATERIALS/i);
      expect(text).not.toMatch(/NIL MARKS/i);
      expect(text).not.toMatch(/18000|17000/);
      expect(text).not.toMatch(/0 \(ZERO\)/);
      expect(text).not.toMatch(/16-JAN-19|28-JAN-19/);
      expect(text).not.toMatch(/Printed By/i);
      expect(text.toLowerCase()).not.toContain('fresa');

      expect(at(items, /^BILL OF LADING$/, 242.5, 803.9)).toBe(true);
      expect(at(items, /^B\/L$/, 303, 786.3)).toBe(true);
      expect(at(items, /HBL-F144-1353-001/, 342, 786.3)).toBe(true);
      expect(at(items, /^Delivery Agent's Address :$/, 304, 652.5)).toBe(true);
      expect(at(items, /^By:$/, 303, 33.5)).toBe(true);
      expect(at(items, /^As Agents$/, 302, 22.4)).toBe(true);
      expect(at(items, /^NET WT\. :$/, 452.9, 420.4)).toBe(true);

      expect(at(items, /Live Shipper LLC/, 23, 773.5)).toBe(true);
      expect(at(items, /Live Consignee LLC/, 23, 700.5)).toBe(true);
      expect(at(items, /Live Notify LLC/, 23, 621.5)).toBe(true);
      expect(at(items, /^Zayan Logistics$/, 304, 640.5)).toBe(true);
      expect(at(items, /^Zayan Hub Tower$/, 304, 629.7)).toBe(true);
      expect(at(items, /Signed As Carrier Zayan Logistics/, 303, 50.5)).toBe(true);

      expect(at(items, /CMA CGM/, 22, 515.5)).toBe(true);
      expect(at(items, /CHENNAI, INDIA/, 164, 542.5)).toBe(true);
      expect(at(items, /JEBEL ALI, UAE/, 303, 542.5)).toBe(true);
      // Place of Receipt / Delivery stay empty (no pol/pod mirror).
      expect(items.some((t) => /CHENNAI/.test(t.str) && Math.abs(t.x - 22) < 2 && Math.abs(t.y - 542.5) < 1)).toBe(
        false,
      );
      expect(items.some((t) => /JEBEL/.test(t.str) && Math.abs(t.x - 441) < 2 && Math.abs(t.y - 542.5) < 1)).toBe(
        false,
      );

      const { ops, OPS, hasH, hasV } = await readSegments(page);
      expect(ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length).toBe(1);
      expect(hasH(797, 40, 570), 'missing outer top H 797').toBe(true);
      expect(hasH(781.5, 310, 570), 'missing B/L floor H 781.5').toBe(true);
      expect(hasH(721.5, 40, 295), 'missing consignee top H 721.5').toBe(true);
      expect(hasH(661.5, 310, 570), 'missing delivery top H 661.5').toBe(true);
      expect(hasH(564.5, 40, 570), 'missing routing top H 564.5').toBe(true);
      expect(hasH(508.5, 40, 570), 'missing routing floor H 508.5').toBe(true);
      expect(hasH(489.5, 40, 570), 'missing cargo header H 489.5').toBe(true);
      expect(hasH(209.5, 40, 570), 'missing cargo floor H 209.5').toBe(true);
      expect(hasV(299.5, 520, 790), 'missing mid V 299.5').toBe(true);

      try {
        const { createCanvas } = await import('@napi-rs/canvas');
        const vp = page.getViewport({ scale: 150 / 72 });
        const canvas = createCanvas(vp.width, vp.height);
        await page.render({ canvasContext: canvas.getContext('2d') as never, viewport: vp }).promise;
        fs.writeFileSync(path.join(OUT, 'GENERATED-1.png'), canvas.toBuffer('image/png'));
      } catch {
        // optional png
      }
    },
  );

  it(
    'unbound preview: no Fresa / demo party leak into generated bytes',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_144_CODE,
        { entityBound: false, companyName: 'Zayan Logistics', logoUrl: TINY_PNG },
        { purpose: 'preview' },
      );
      expect(generated?.blob.size).toBeGreaterThan(1500);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const { text } = await readPage(bytes, 1);
      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/PLMAAJEA/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/Printed By/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).toMatch(/BILL OF LADING/);
      expect(text).toMatch(/Delivery Agent's Address :/);
      expect(text).toMatch(/By:/);
      expect(text).toMatch(/As Agents/);
    },
  );
});
