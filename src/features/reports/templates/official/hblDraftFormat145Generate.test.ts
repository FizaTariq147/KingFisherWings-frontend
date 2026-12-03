import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_145_LOGO_BOX,
  FORMAT_145_PIN_LINES,
  HBL_DRAFT_FORMAT_145_CODE,
  isFormat145LegalGlyph,
  isFormat145PinDemoGlyph,
} from './hblDraftFormat145';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hbl-format145-1354');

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
  hblNo: 'HBL-F145-1354-001',
  jobNumber: 'JOB-AE-11-145-00145',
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

const at = (items: TextItem[], re: RegExp, x: number, y: number, tol = 1.5) =>
  items.some((t) => re.test(t.str) && Math.abs(t.x - x) < tol && Math.abs(t.y - y) < tol);

describe('HBL_DRAFT_REPORT_FORMAT_145 measured generate', () => {
  it('has measured face 595x842x1, normalized logo-only chrome and pin demo predicate', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_145_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_145_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_145_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_145_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_145_LOGO_BOX.y, 0);
    expect(chrome.company).toBeNull();
    expect(chrome.addressLines).toEqual([]);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(raw?.logo?.x).toBeCloseTo(304, 0);
    expect(FORMAT_145_PIN_LINES).toHaveLength(28);

    for (const [x, y, s] of [
      [402, 790.3, 10],
      [23, 781.5, 8],
      [24, 704.5, 8],
      [23, 622.5, 8],
      [304, 633.5, 8],
      [164, 537.5, 8],
      [22, 511.5, 7],
      [22, 477.4, 8],
      [402, 71.5, 8],
    ] as const) {
      expect(isFormat145PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(true);
    }
    for (const [x, y, s] of [
      [36, 805.8, 14],
      [450, 807.2, 12],
      [23, 792.5, 8],
      [303, 790.3, 10],
      [304, 645.5, 8],
      [23, 633.5, 8],
      [22, 551.5, 8],
      [22, 496.4, 8],
      [303, 56.5, 8],
      [306.5, 26.2, 8],
    ] as const) {
      expect(isFormat145PinDemoGlyph(x, y, s, 'LABEL'), `${x},${y}`).toBe(false);
    }
    expect(isFormat145LegalGlyph(302, 135.6, 6)).toBe(true);
    expect(isFormat145PinDemoGlyph(302, 135.6, 6, 'X')).toBe(false);
  });

  it(
    'LIVE Zayan: restores rules, keeps title/DRAFT/labels/legal/By, replaces demo, logo paints, Zayan in AGENT DETAILS only',
    { timeout: 120000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(HBL_DRAFT_FORMAT_145_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const { doc, page, items, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(1);

      expect(text).toMatch(/BILL OF LADING/);
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/NOT NEGOTIABLE UNLESS CONSIGNED TO ORDER/);
      expect(text).toMatch(/Bill of Lading No\.:/);
      expect(text).toMatch(/SHIPPER/);
      expect(text).toMatch(/CONSIGNEE/);
      expect(text).toMatch(/NOTIFY PARTY/);
      expect(text).toMatch(/AGENT DETAILS/);
      expect(text).toMatch(/Place of Receipt/);
      expect(text).toMatch(/Port of Loading/);
      expect(text).toMatch(/Freight Payable At/);
      expect(text).toMatch(/Vessel\/Voy No\./);
      expect(text).toMatch(/No\. of Bill of Lading/);
      expect(text).toMatch(/Container No\.\/Seal No\./);
      expect(text).toMatch(/Marks And Numbers/);
      expect(text).toMatch(/Gross Weight/);
      expect(text).toMatch(/LAW AND JURISDICTION/);
      expect(text).toMatch(/Signature on behalf of the carrier:/);
      expect(text).toMatch(/By:/);

      expect(text).toMatch(/HBL-F145-1354-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/CHENNAI, INDIA/);
      expect(text).toMatch(/JEBEL ALI, UAE/);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/MSKU1234567/);
      expect(text).toMatch(/AUTO SPARE PARTS/);
      expect(text).toMatch(/9500 KGS/);
      expect(text).toMatch(/24\.000 CBM/);
      expect(text).toMatch(/FREIGHT PREPAID/);
      expect(text).toMatch(/3 \(THREE\)/);
      expect(text).toMatch(/Zayan Logistics/);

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
      expect(text).not.toMatch(/18000|18,000/);
      expect(text).not.toMatch(/0 \(ZERO\)/);
      expect(text).not.toMatch(/28-JAN-19/);
      expect(text).not.toMatch(/Printed By/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      // By: stays blank of org (pin has no signature org).
      expect(text).not.toMatch(/Signed As Carrier/i);
      expect(items.filter((t) => /^Zayan Logistics$/i.test(t.str))).toHaveLength(1);

      expect(at(items, /^BILL OF LADING$/, 36, 805.8)).toBe(true);
      expect(at(items, /^DRAFT$/, 450, 807.2)).toBe(true);
      expect(at(items, /HBL-F145-1354-001/, 402, 790.3)).toBe(true);
      expect(at(items, /^AGENT DETAILS$/, 304, 645.5)).toBe(true);
      expect(at(items, /^Zayan Logistics$/, 304, 633.5)).toBe(true);
      expect(at(items, /^By:$/, 306.5, 26.2)).toBe(true);
      expect(at(items, /Live Shipper LLC/, 23, 781.5)).toBe(true);
      expect(at(items, /Live Consignee LLC/, 24, 704.5)).toBe(true);
      expect(at(items, /Live Notify LLC/, 23, 622.5)).toBe(true);
      expect(at(items, /CMA CGM/, 22, 511.5)).toBe(true);
      expect(at(items, /CHENNAI, INDIA/, 164, 537.5)).toBe(true);
      expect(at(items, /JEBEL ALI, UAE/, 164, 510.4)).toBe(true);

      const { ops, OPS, hasH, hasV } = await readSegments(page);
      expect(ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length).toBe(1);
      expect(hasH(822, 40, 570), 'missing outer top H 822').toBe(true);
      expect(hasH(801.5, 40, 570), 'missing title floor H 801.5').toBe(true);
      expect(hasH(786.5, 310, 570), 'missing BL floor H 786.5').toBe(true);
      expect(hasH(724.5, 40, 295), 'missing consignee top H 724.5').toBe(true);
      expect(hasH(656.5, 310, 570), 'missing agent top H 656.5').toBe(true);
      expect(hasH(560.5, 40, 570), 'missing routing top H 560.5').toBe(true);
      expect(hasH(505.5, 40, 570), 'missing routing floor H 505.5').toBe(true);
      expect(hasH(486.5, 40, 570), 'missing cargo header H 486.5').toBe(true);
      expect(hasH(184.5, 40, 570), 'missing cargo floor H 184.5').toBe(true);
      expect(hasV(299.5, 520, 790), 'missing mid V 299.5').toBe(true);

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
        HBL_DRAFT_FORMAT_145_CODE,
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
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/AGENT DETAILS/);
      expect(text).toMatch(/By:/);
    },
  );
});
