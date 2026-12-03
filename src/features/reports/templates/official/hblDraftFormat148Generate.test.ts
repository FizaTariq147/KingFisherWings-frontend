import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_148_LETTERHEAD_FLOOR,
  FORMAT_148_LOGO_BOX,
  FORMAT_148_PIN_LINES,
  HBL_DRAFT_FORMAT_148_CODE,
  isFormat148LegalGlyph,
  isFormat148PinDemoGlyph,
} from './hblDraftFormat148';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hbl-format148-1361');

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
  hblNo: 'HBL-F148-1361-001',
  jobNumber: 'JOB-AE-11-148-00148',
  pol: 'CHENNAI, INDIA',
  pod: 'JEBEL ALI, UAE',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  measurement: '24',
  commodity: 'VALVE MATERIALS FOR MACHINERY PARTS',
  marks: 'LOT 148 MARKS',
  containerNo: "MSKU1480001 - 20' DC",
  sealNo: 'SL148001',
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

describe('HBL_DRAFT_REPORT_FORMAT_148 measured generate', () => {
  it('has measured face 595x842x1, normalized letterhead chrome and pin demo predicate', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_148_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_148_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_148_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_148_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_148_LOGO_BOX.y, 0);
    expect(chrome.company?.x).toBeCloseTo(340, 0);
    expect(chrome.company?.y).toBeCloseTo(728, 0);
    expect(chrome.company!.y).toBeLessThan(FORMAT_148_LOGO_BOX.y);
    expect(chrome.addressLines.map((l) => Math.round(l.y))).toEqual([717, 706, 695]);
    expect(chrome.addressLines.every((l) => l.y >= FORMAT_148_LETTERHEAD_FLOOR)).toBe(true);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(FORMAT_148_PIN_LINES).toHaveLength(23);

    for (const [x, y, s] of [
      [409.4, 728.5, 8],
      [380, 794.8, 8],
      [22, 782.5, 8],
      [22, 704.5, 8],
      [22, 626.5, 8],
      [301, 597.5, 8],
      [23, 547.8, 8],
      [23, 522.8, 8],
      [20, 471.4, 8],
      [165, 121.3, 8],
    ] as const) {
      expect(isFormat148PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(true);
    }
    for (const [x, y, s] of [
      [256.6, 809.1, 11],
      [22, 807.2, 8],
      [302, 794.8, 8],
      [518.7, 794.8, 8],
      [23, 794.8, 8],
      [23, 715.8, 8],
      [23, 638.5, 8],
      [301, 609.5, 8],
      [23, 559.8, 8],
      [23, 534.8, 8],
      [149, 133.7, 7],
      [394.2, 121.3, 8],
    ] as const) {
      expect(isFormat148PinDemoGlyph(x, y, s, 'LABEL'), `${x},${y}`).toBe(false);
    }
    expect(isFormat148LegalGlyph(301, 670, 5)).toBe(true);
    expect(isFormat148LegalGlyph(22, 90, 4.5)).toBe(true);
  });

  it(
    'LIVE Zayan: restores rules, keeps labels/legal, replaces demo, logo paints, letterhead + agent + By org',
    { timeout: 120000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(HBL_DRAFT_FORMAT_148_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const { doc, page, items, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(1);

      expect(text).toMatch(/BILL OF LADING/);
      expect(text).toMatch(/Combined Transport or Port to Port/);
      expect(text).toMatch(/Not Negotiable/);
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/Shipper/);
      expect(text).toMatch(/Consignee/);
      expect(text).toMatch(/Notify Address/);
      expect(text).toMatch(/Agent at Destination/);
      expect(text).toMatch(/Vessel \/ Voy No/);
      expect(text).toMatch(/Port of Loading/);
      expect(text).toMatch(/Port of Discharge/);
      expect(text).toMatch(/Freight Payable at/);
      expect(text).toMatch(/Freight Status/);
      expect(text).toMatch(/Type of Service/);
      expect(text).toMatch(/PARTICULARS DECLARED BY THE SHIPPER/);
      expect(text).toMatch(/Signed on Behalf of the Carrier/);
      expect(text).toMatch(/By Authorise Signatory/);
      expect(text).toMatch(/RECEIVED by the CARRIER/);

      expect(text).toMatch(/HBL-F148-1361-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/CHENNAI, INDIA/);
      expect(text).toMatch(/JEBEL ALI, UAE/);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/MSKU1480001/);
      expect(text).toMatch(/VALVE MATERIALS/);
      expect(text).toMatch(/18,000\.000/);
      expect(text).toMatch(/24\.000 CBM/);
      expect(text).toMatch(/PREPAID/);
      expect(text).toMatch(/FCL/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/16-JAN-26/);
      expect(text).toMatch(/28-JAN-26/);

      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/fresatechnologies|FRESATECHNOLOGIES/i);
      expect(text).not.toMatch(/fresademocompany|FRESADEMOCOMPANY/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/PLMAAJEA/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/ABCU9877666/);
      expect(text).not.toMatch(/MUMBAI--1111/);
      expect(text).not.toMatch(/Printed By/i);
      expect(text.toLowerCase()).not.toContain('fresa');

      expect(at(items, /^BILL OF LADING$/, 256.6, 809.1, 2)).toBe(true);
      expect(at(items, /HBL-F148-1361-001/, 380, 794.8)).toBe(true);
      expect(at(items, /^DRAFT$/, 518.7, 794.8)).toBe(true);
      expect(at(items, /Live Shipper LLC/, 22, 782.5)).toBe(true);
      expect(at(items, /Live Consignee LLC/, 22, 704.5)).toBe(true);
      expect(at(items, /Live Notify LLC/, 22, 626.5)).toBe(true);
      expect(at(items, /^Zayan Logistics$/, 301, 597.5)).toBe(true);
      expect(at(items, /CMA CGM/, 23, 547.8)).toBe(true);
      expect(at(items, /CHENNAI, INDIA/, 23, 522.8)).toBe(true);
      expect(at(items, /^CHENNAI$/, 301, 523.3)).toBe(true);
      expect(at(items, /^PREPAID$/, 448, 523.3)).toBe(true);
      expect(at(items, /^FCL$/, 508, 523.3)).toBe(true);
      expect(items.some((t) => /^Zayan Logistics$/i.test(t.str) && Math.abs(t.y - 121.3) < 2)).toBe(
        true,
      );

      const { ops, OPS, hasH, hasV } = await readSegments(page);
      expect(ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length).toBe(1);
      expect(hasH(804.5, 20, 575), 'missing title floor H 804.5').toBe(true);
      expect(hasH(725.5, 20, 298), 'missing shipper floor H 725.5').toBe(true);
      expect(hasH(618.5, 299, 575), 'missing agent top H 618.5').toBe(true);
      expect(hasH(520.5, 20, 575), 'missing routing floor H 520.5').toBe(true);
      expect(hasH(169, 20, 575), 'missing cargo floor H 169').toBe(true);
      expect(hasV(298.5, 520, 800), 'missing mid V 298.5').toBe(true);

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
        HBL_DRAFT_FORMAT_148_CODE,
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
      expect(text).not.toMatch(/MUMBAI--1111/);
      expect(text).not.toMatch(/Printed By/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).toMatch(/BILL OF LADING/);
      expect(text).toMatch(/Agent at Destination/);
      expect(text).toMatch(/DRAFT/);
    },
  );
});
