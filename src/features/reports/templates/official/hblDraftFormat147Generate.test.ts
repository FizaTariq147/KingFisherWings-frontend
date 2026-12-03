import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_147_LOGO_BOX,
  FORMAT_147_PIN_LINES_P1,
  FORMAT_147_PIN_LINES_P2,
  HBL_DRAFT_FORMAT_147_CODE,
  isFormat147LegalGlyph,
  isFormat147PinDemoGlyph,
} from './hblDraftFormat147';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hbl-format147-1359');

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
  hblNo: 'HBL-F147-1359-001',
  referenceNo: 'BK-F147-001',
  jobNumber: 'JOB-AE-11-147-00147',
  pol: 'CHENNAI, INDIA',
  pod: 'JEBEL ALI, UAE',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  netWeight: '17000',
  measurement: '24',
  commodity: 'VALVE MATERIALS FOR MACHINERY PARTS',
  marks: 'LOT 147 MARKS',
  containerNo: "MSKU1470001 - 20' DC",
  sealNo: 'SL147001',
  incoterm: 'FREIGHT PREPAID',
  loadType: 'FCL',
  shippedOnBoardDate: '16-JAN-26',
  freightPayableAt: 'CHENNAI',
  numberOfBls: '0',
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

describe('HBL_DRAFT_REPORT_FORMAT_147 measured generate', () => {
  it('has measured face 595x842x2, normalized logo-only chrome and pin demo predicate', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_147_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_147_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_147_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_147_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_147_LOGO_BOX.y, 0);
    expect(chrome.company).toBeNull();
    expect(chrome.addressLines).toEqual([]);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(FORMAT_147_PIN_LINES_P1).toHaveLength(33);
    expect(FORMAT_147_PIN_LINES_P2).toHaveLength(16);

    for (const [x, y, s] of [
      [303, 663.2, 7],
      [439, 663.2, 7],
      [303, 644.5, 7],
      [23, 803.5, 7],
      [23, 732.5, 7],
      [23, 661.5, 7],
      [153, 578.5, 7],
      [23, 557.5, 7],
      [23, 484.5, 7],
      [23, 225.5, 7],
      [404, 133.2, 7],
      [404, 110.2, 7],
    ] as const) {
      expect(isFormat147PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(true);
    }
    for (const [x, y, s] of [
      [23, 813.5, 7],
      [23, 742.5, 7],
      [23, 671.5, 7],
      [303, 673.5, 7],
      [303, 654.5, 7],
      [303, 686.4, 9],
      [153, 600.5, 7],
      [23, 567.5, 7],
      [433, 465.8, 7],
      [402, 143.5, 7],
      [402, 120.5, 7],
      [402, 99.5, 7],
      [230.6, 215.9, 7],
    ] as const) {
      expect(isFormat147PinDemoGlyph(x, y, s, 'LABEL'), `${x},${y}`).toBe(false);
    }
    expect(isFormat147LegalGlyph(40, 120, 7)).toBe(true);
    expect(isFormat147PinDemoGlyph(24, 803.2, 7, 'ABCU9877666', 1)).toBe(true);
    expect(isFormat147PinDemoGlyph(24, 813.2, 7, 'CONTAINER. SEAL NO.', 1)).toBe(false);
    expect(isFormat147PinDemoGlyph(99.7, 793.2, 7, 'TOTAL', 1)).toBe(false);
  });

  it(
    'LIVE Zayan: restores rules, keeps labels/legal, replaces demo, logo paints, Zayan party-to-contact only, page-2 annex live',
    { timeout: 120000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(HBL_DRAFT_FORMAT_147_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const { doc, page, items, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(2);

      expect(text).toMatch(/SHIPPER \/ EXPORTER/);
      expect(text).toMatch(/CONSIGNEE \(NAME & ADDRESS\)/);
      expect(text).toMatch(/NOTIFY \(NAME & ADDRESS\)/);
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/OCEAN BILL OF LADING/);
      expect(text).toMatch(/BOOKING NO\./);
      expect(text).toMatch(/BILL OF LADING NO\./);
      expect(text).toMatch(/PARTY TO CONTACT FOR CARGO RELEASE/);
      expect(text).toMatch(/PLACE OF RECEIPT OF GOODS/);
      expect(text).toMatch(/LOADING VESSEL/);
      expect(text).toMatch(/PORT OF LOADING/);
      expect(text).toMatch(/PORT OF DISCHARGE/);
      expect(text).toMatch(/FINAL DESTINATION/);
      expect(text).toMatch(/NET WEIGHT/);
      expect(text).toMatch(/Number of original BL/);
      expect(text).toMatch(/Place and date of issue/);
      expect(text).toMatch(/Stamp and Signature/);
      expect(text).toMatch(/SHIPPER'S LOAD STOWAGE/);

      expect(text).toMatch(/HBL-F147-1359-001/);
      expect(text).toMatch(/BK-F147-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/CHENNAI, INDIA/);
      expect(text).toMatch(/JEBEL ALI, UAE/);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/LOT 147 MARKS/);
      expect(text).toMatch(/VALVE MATERIALS/);
      expect(text).toMatch(/18,000\.00 KGS/);
      expect(text).toMatch(/17,000\.00 KGS/);
      expect(text).toMatch(/24\.00 CBM/);
      expect(text).toMatch(/FREIGHT PREPAID/);
      expect(text).toMatch(/SHIPPED ON BOARD : 16-JAN-26/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/FCL/);
      expect(at(items, /^CHENNAI$/, 420, 557.5)).toBe(true);

      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/fresatechnologies|FRESATECHNOLOGIES/i);
      expect(text).not.toMatch(/fresademocompany|FRESADEMOCOMPANY/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/PLMAAJEA/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/ABCU9877666/);
      expect(text).not.toMatch(/NIL MARKS/i);
      expect(text).not.toMatch(/B\/EXP\/19\/0254/);
      expect(text).not.toMatch(/Printed By/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(items.filter((t) => /^Zayan Logistics$/i.test(t.str))).toHaveLength(1);

      expect(at(items, /^SHIPPER \/ EXPORTER/, 23, 813.5)).toBe(true);
      expect(at(items, /HBL-F147-1359-001/, 439, 663.2)).toBe(true);
      expect(at(items, /BK-F147-001/, 303, 663.2)).toBe(true);
      expect(at(items, /^Zayan Logistics$/, 303, 644.5)).toBe(true);
      expect(at(items, /Live Shipper LLC/, 23, 803.5)).toBe(true);
      expect(at(items, /Live Consignee LLC/, 23, 732.5)).toBe(true);
      expect(at(items, /Live Notify LLC/, 23, 661.5)).toBe(true);
      expect(at(items, /CMA CGM/, 23, 557.5)).toBe(true);
      expect(at(items, /CHENNAI, INDIA/, 153, 557.5)).toBe(true);
      expect(at(items, /JEBEL ALI, UAE/, 22, 526.5)).toBe(true);
      expect(at(items, /^NET WEIGHT/, 433, 465.8)).toBe(true);

      const { ops, OPS, hasH, hasV } = await readSegments(page);
      expect(ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length).toBe(1);
      expect(hasH(821.5, 20, 300), 'missing shipper top H 821.5').toBe(true);
      expect(hasH(750.5, 20, 299), 'missing consignee top H 750.5').toBe(true);
      expect(hasH(608.5, 20, 300), 'missing notify floor H 608.5').toBe(true);
      expect(hasH(523.5, 20, 575), 'missing routing floor H 523.5').toBe(true);
      expect(hasH(213.5, 20, 575), 'missing cargo floor H 213.5').toBe(true);
      expect(hasV(299.5, 530, 820), 'missing mid V 299.5').toBe(true);

      const page2 = await readPage(bytes, 2);
      expect(page2.text).toMatch(/CONTAINER\. SEAL NO\./);
      expect(page2.text).toMatch(/BAGS/);
      expect(page2.text).toMatch(/GROSS WT\(KGS\)/);
      expect(page2.text).toMatch(/NET WT\(KGS\)/);
      expect(page2.text).toMatch(/TOTAL/);
      expect(page2.text).toMatch(/MSKU1470001/);
      expect(page2.text).toMatch(/SL147001/);
      expect(page2.text).toMatch(/125/);
      expect(page2.text).toMatch(/18,000\.00/);
      expect(page2.text).toMatch(/17,000\.00/);
      expect(page2.text).not.toMatch(/ABCU9877666/);
      expect(page2.text.toLowerCase()).not.toContain('fresa');
      expect(at(page2.items, /MSKU1470001/, 24, 803.2)).toBe(true);

      const seg2 = await readSegments(page2.page);
      expect(seg2.hasH(821, 22, 202), 'missing p2 header top').toBe(true);
      expect(seg2.hasH(801, 22, 202), 'missing p2 data top').toBe(true);
      expect(seg2.hasH(791, 22, 202), 'missing p2 total bottom').toBe(true);

      try {
        const { createCanvas } = await import('@napi-rs/canvas');
        for (const [p, name] of [
          [page, 'GENERATED-1.png'],
          [page2.page, 'GENERATED-2.png'],
        ] as const) {
          const vp = p.getViewport({ scale: 150 / 72 });
          const canvas = createCanvas(vp.width, vp.height);
          await p.render({ canvasContext: canvas.getContext('2d') as never, viewport: vp }).promise;
          fs.writeFileSync(path.join(OUT, name), canvas.toBuffer('image/png'));
        }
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
        HBL_DRAFT_FORMAT_147_CODE,
        { entityBound: false, companyName: 'Zayan Logistics', logoUrl: TINY_PNG },
        { purpose: 'preview' },
      );
      expect(generated?.blob.size).toBeGreaterThan(1500);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const { doc, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(2);
      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/PLMAAJEA/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/NIL MARKS/i);
      expect(text).not.toMatch(/Printed By/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).toMatch(/SHIPPER \/ EXPORTER/);
      expect(text).toMatch(/PARTY TO CONTACT FOR CARGO RELEASE/);
      expect(text).toMatch(/DRAFT/);

      const page2 = await readPage(bytes, 2);
      expect(page2.text).toMatch(/CONTAINER\. SEAL NO\./);
      expect(page2.text).not.toMatch(/ABCU9877666/);
      expect(page2.text.toLowerCase()).not.toContain('fresa');
    },
  );
});
