import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_149_LOGO_BOX,
  FORMAT_149_PIN_LINES,
  HBL_DRAFT_FORMAT_149_CODE,
  isFormat149LegalGlyph,
  isFormat149PinDemoGlyph,
} from './hblDraftFormat149';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hbl-format149-1365');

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
  hblNo: 'HBL-F149-1365-001',
  jobNumber: 'JOB-AE-11-149-00149',
  pol: 'CHENNAI, INDIA',
  pod: 'JEBEL ALI, UAE',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  measurement: '24',
  commodity: 'VALVE MATERIALS FOR MACHINERY PARTS',
  marks: 'LOT 149 MARKS',
  containerNo: "MSKU1490001 - 20' DC",
  sealNo: 'SL149001',
  incoterm: 'FREIGHT PREPAID',
  freightTermsNote: "ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  numberOfBls: '0',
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

describe('HBL_DRAFT_REPORT_FORMAT_149 measured generate', () => {
  it('has measured face 595x842x2, normalized logo-only chrome and pin demo predicate', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_149_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_149_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_149_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_149_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_149_LOGO_BOX.y, 0);
    expect(chrome.company).toBeNull();
    expect(chrome.addressLines).toEqual([]);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(FORMAT_149_PIN_LINES).toHaveLength(19);

    for (const [x, y, s] of [
      [362, 781.4, 9],
      [23, 751.5, 8],
      [23, 683.5, 8],
      [23, 613.5, 8],
      [23, 537.5, 8],
      [23, 425.4, 8],
      [23, 112.5, 8],
      [295, 122.5, 8],
    ] as const) {
      expect(isFormat149PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(true);
    }
    for (const [x, y, s] of [
      [23, 811.5, 9],
      [421.5, 806.9, 9],
      [303, 782.5, 8],
      [23, 762.5, 8],
      [23, 694.5, 8],
      [23, 624.5, 8],
      [23, 548.5, 8],
      [305, 625.5, 7],
      [23, 123.3, 8],
      [489.8, 40.8, 8],
    ] as const) {
      expect(isFormat149PinDemoGlyph(x, y, s, 'LABEL'), `${x},${y}`).toBe(false);
    }
    expect(isFormat149LegalGlyph(305, 625.5, 7)).toBe(true);
    expect(isFormat149LegalGlyph(68, 24.3, 8)).toBe(true);
  });

  it(
    'LIVE Zayan: restores rules, keeps labels/legal, replaces demo, logo paints, Destination Agent + For org',
    { timeout: 120000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(HBL_DRAFT_FORMAT_149_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const { doc, page, items, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(2);

      expect(text).toMatch(/BILL OF LADING/);
      expect(text).toMatch(/MULTIMODAL/);
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/BL \/ MTD No/);
      expect(text).toMatch(/Shipper \/ Consignor/);
      expect(text).toMatch(/Consignee \(or Order\)/);
      expect(text).toMatch(/Notify Party Address/);
      expect(text).toMatch(/Place of Receipt/);
      expect(text).toMatch(/Port of Loading/);
      expect(text).toMatch(/Ocean Vessel \/ Voyage No/);
      expect(text).toMatch(/Port of Discharge/);
      expect(text).toMatch(/Final Place of Delivery/);
      expect(text).toMatch(/PARTICULARS FURNISHED BY CONSIGNOR/);
      expect(text).toMatch(/Destination Agent/);
      expect(text).toMatch(/Authorised Signatory/);
      expect(text).toMatch(/Taken in charge of the sealed containers/);

      expect(text).toMatch(/HBL-F149-1365-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/CHENNAI, INDIA/);
      expect(text).toMatch(/JEBEL ALI, UAE/);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/MSKU1490001/);
      expect(text).toMatch(/LOT 149 MARKS/);
      expect(text).toMatch(/VALVE MATERIALS/);
      expect(text).toMatch(/18,000\.000 KGS/);
      expect(text).toMatch(/24\.000 CBM/);
      expect(text).toMatch(/FREIGHT PREPAID/);
      expect(text).toMatch(/ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/For Zayan Logistics/);
      expect(text).toMatch(/28-JAN-26/);
      expect(text).toMatch(/0 \(ZERO\)/);

      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/fresatechnologies|FRESATECHNOLOGIES/i);
      expect(text).not.toMatch(/fresademocompany|FRESADEMOCOMPANY/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/PLMAAJEA/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/ABCU9877666/);
      expect(text).not.toMatch(/NIL MARKS/i);
      expect(text).not.toMatch(/Printed By/i);
      expect(text.toLowerCase()).not.toContain('fresa');

      expect(at(items, /HBL-F149-1365-001/, 362, 781.4)).toBe(true);
      expect(at(items, /^DRAFT$/, 421.5, 806.9)).toBe(true);
      expect(at(items, /Live Shipper LLC/, 23, 751.5)).toBe(true);
      expect(at(items, /Live Consignee LLC/, 23, 683.5)).toBe(true);
      expect(at(items, /Live Notify LLC/, 23, 613.5)).toBe(true);
      expect(at(items, /^Zayan Logistics$/, 23, 112.5)).toBe(true);
      expect(at(items, /For Zayan Logistics/, 295, 122.5)).toBe(true);
      expect(at(items, /CHENNAI, INDIA/, 23, 513.5)).toBe(true);
      expect(at(items, /CMA CGM/, 163, 512.5)).toBe(true);

      const { ops, OPS, hasH, hasV } = await readSegments(page);
      expect(ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length).toBe(1);
      expect(hasH(822, 20, 575), 'missing outer top H 822').toBe(true);
      expect(hasH(771.5, 20, 575), 'missing title floor H 771.5').toBe(true);
      expect(hasH(633.5, 20, 575), 'missing logo floor H 633.5').toBe(true);
      expect(hasH(507.5, 20, 575), 'missing routing H 507.5').toBe(true);
      expect(hasH(203.5, 20, 575), 'missing freight top H 203.5').toBe(true);
      expect(hasV(299.5, 490, 820), 'missing mid V 299.5').toBe(true);
      expect(hasV(20, 40, 820), 'missing outer left V 20').toBe(true);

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
        HBL_DRAFT_FORMAT_149_CODE,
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
      expect(text).toMatch(/BILL OF LADING/);
      expect(text).toMatch(/Destination Agent/);
      expect(text).toMatch(/DRAFT/);
    },
  );
});
