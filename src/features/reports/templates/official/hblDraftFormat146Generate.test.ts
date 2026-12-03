import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_146_LOGO_BOX,
  FORMAT_146_PIN_LINES,
  HBL_DRAFT_FORMAT_146_CODE,
  isFormat146LegalGlyph,
  isFormat146PinDemoGlyph,
} from './hblDraftFormat146';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hbl-format146-1358');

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
  hblNo: 'HBL-F146-1358-001',
  jobNumber: 'JOB-AE-11-146-00146',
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

const at = (items: TextItem[], re: RegExp, x: number, y: number, tol = 1.5) =>
  items.some((t) => re.test(t.str) && Math.abs(t.x - x) < tol && Math.abs(t.y - y) < tol);

describe('HBL_DRAFT_REPORT_FORMAT_146 measured generate', () => {
  it('has measured face 595x842x1, normalized logo-only chrome and pin demo predicate', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_146_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_146_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_146_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_146_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_146_LOGO_BOX.y, 0);
    expect(chrome.company).toBeNull();
    expect(chrome.addressLines).toEqual([]);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(FORMAT_146_PIN_LINES).toHaveLength(24);

    for (const [x, y, s] of [
      [420, 800.4, 9],
      [22, 797.5, 8],
      [22, 713.5, 8],
      [306, 713.5, 8],
      [22, 643.5, 8],
      [166, 572.5, 8],
      [22, 545.5, 8],
      [22, 476.4, 8],
      [240, 134.4, 8],
    ] as const) {
      expect(isFormat146PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(true);
    }
    for (const [x, y, s] of [
      [22, 811.5, 8],
      [22, 725.5, 8],
      [22, 655.5, 8],
      [166, 585.5, 8],
      [22, 558.5, 8],
      [22, 504.4, 8],
      [463.8, 476.4, 8],
      [40, 90.5, 8],
      [369, 119.5, 8],
    ] as const) {
      expect(isFormat146PinDemoGlyph(x, y, s, 'GRS WT:'), `${x},${y}`).toBe(false);
    }
    expect(isFormat146LegalGlyph(39, 204.5, 7)).toBe(true);
  });

  it(
    'LIVE Zayan: restores rules, keeps labels/legal, replaces demo, logo paints, Zayan mid-right agent only, delivery apply-to empty',
    { timeout: 120000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(HBL_DRAFT_FORMAT_146_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const { doc, page, items, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(1);

      expect(text).toMatch(/Consigner/);
      expect(text).toMatch(/Consigned to order of/);
      expect(text).toMatch(/Notify address/);
      expect(text).toMatch(/Place of receipt/);
      expect(text).toMatch(/Ocean vessel/);
      expect(text).toMatch(/Port of loading/);
      expect(text).toMatch(/Port of discharge/);
      expect(text).toMatch(/Place of delivery/);
      expect(text).toMatch(/Marks and numbers/);
      expect(text).toMatch(/Number and kind of packages/);
      expect(text).toMatch(/Description of goods/);
      expect(text).toMatch(/GRS WT:/);
      expect(text).toMatch(/NET WT:/);
      expect(text).toMatch(/Freight payable at/);
      expect(text).toMatch(/PLACE AND DATE OF ISSUE/);
      expect(text).toMatch(/Number of Original FBL/);
      expect(text).toMatch(/Stamp and signature/);
      expect(text).toMatch(/For delivery of goods please apply to:/);
      expect(text).toMatch(/Taken in charge in apparent good order/);

      expect(text).toMatch(/HBL-F146-1358-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/CHENNAI, INDIA/);
      expect(text).toMatch(/JEBEL ALI, UAE/);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/MSKU1234567/);
      expect(text).toMatch(/AUTO SPARE PARTS/);
      expect(text).toMatch(/9,500\.000 KGS/);
      expect(text).toMatch(/24 CBM/);
      expect(text).toMatch(/FREIGHT PREPAID/);
      expect(text).toMatch(/Zayan Logistics/);

      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/fresatechnologies|FRESATECHNOLOGIES/i);
      expect(text).not.toMatch(/fresademocompany|FRESADEMOCOMPANY/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/PLMAAJEA/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/ABCU9877666/);
      expect(text).not.toMatch(/VALVE MATERIALS/i);
      expect(text).not.toMatch(/NIL MARKS/i);
      expect(text).not.toMatch(/18,000|17,000/);
      expect(text).not.toMatch(/28-JAN-19/);
      expect(text).not.toMatch(/Printed By/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(items.filter((t) => /^Zayan Logistics$/i.test(t.str))).toHaveLength(1);

      expect(at(items, /^Consigner$/, 22, 811.5)).toBe(true);
      expect(at(items, /HBL-F146-1358-001/, 420, 800.4)).toBe(true);
      expect(at(items, /^Zayan Logistics$/, 306, 713.5)).toBe(true);
      expect(at(items, /Live Shipper LLC/, 22, 797.5)).toBe(true);
      expect(at(items, /Live Consignee LLC/, 22, 713.5)).toBe(true);
      expect(at(items, /Live Notify LLC/, 22, 643.5)).toBe(true);
      expect(at(items, /CMA CGM/, 22, 545.5)).toBe(true);
      expect(at(items, /CHENNAI, INDIA/, 166, 545.5)).toBe(true);
      expect(at(items, /JEBEL ALI, UAE/, 22, 518.5)).toBe(true);
      expect(at(items, /^For delivery of goods please apply to:$/, 40, 90.5)).toBe(true);
      // Bottom delivery cell stays empty (no org invented there).
      expect(items.some((t) => /Zayan/i.test(t.str) && t.y < 100)).toBe(false);

      const { ops, OPS, hasH, hasV } = await readSegments(page);
      expect(ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length).toBe(1);
      expect(hasH(734.5, 40, 570), 'missing logo floor H 734.5').toBe(true);
      expect(hasH(663.5, 40, 295), 'missing notify top H 663.5').toBe(true);
      expect(hasH(513.5, 40, 570), 'missing cargo top H 513.5').toBe(true);
      expect(hasH(295.5, 40, 570), 'missing cargo floor H 295.5').toBe(true);
      expect(hasV(300.5, 520, 800), 'missing mid V 300.5').toBe(true);

      try {
        const { createCanvas } = await import('@napi-rs/canvas');
        const vp = page.getViewport({ scale: 150 / 72 });
        const canvas = createCanvas(vp.width, vp.height);
        await page.render({ canvasContext: canvas.getContext('2d') as never, viewport: vp }).promise;
        fs.writeFileSync(path.join(OUT, 'GENERATED-1.png'), canvas.toBuffer('image/png'));
      } catch {
        // optional
      }
    },
  );

  it(
    'unbound preview: no Fresa / demo party leak',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_146_CODE,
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
      expect(text).not.toMatch(/Printed By/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).toMatch(/Consigner/);
      expect(text).toMatch(/For delivery of goods please apply to:/);
    },
  );
});
