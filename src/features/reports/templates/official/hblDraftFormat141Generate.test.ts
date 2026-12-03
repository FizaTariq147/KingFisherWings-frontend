import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_141_LOGO_BOX,
  FORMAT_141_PIN_LINES,
  HBL_DRAFT_FORMAT_141_CODE,
  isFormat141LegalGlyph,
  isFormat141PinDemoGlyph,
} from './hblDraftFormat141';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hbl-format141-1327');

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
  hblNo: 'HBL-F141-1327-001',
  jobNumber: 'JOB-AE-11-141-00141',
  referenceNo: 'REF/141/1327',
  pol: 'CHENNAI, INDIA',
  pod: 'JEBEL ALI, UAE',
  placeOfReceipt: 'CHENNAI ICD',
  placeOfDelivery: 'DUBAI CITY',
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

describe('HBL_DRAFT_REPORT_FORMAT_141 measured generate', () => {
  it('has measured face 595x842x1 and normalized org chrome (logo only; company null, no addressLines, no signatureBy, no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_141_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_141_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_141_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(301, 0);
    expect(chrome.logo!.y).toBeCloseTo(656, 0);
    expect(chrome.logo!.width).toBeCloseTo(273, 0);
    expect(chrome.logo!.height).toBeCloseTo(132, 0);
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_141_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_141_LOGO_BOX.y, 0);
    // Raw defects must not recur: company parked on the title band, address on BL chip labels.
    expect(chrome.company).toBeNull();
    expect(chrome.addressLines).toEqual([]);
    expect(chrome.companyWipes ?? []).toEqual([]);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.issuerAddressLines).toEqual([]);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.barcode).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    // The raw (catalogue) slots are normalized too.
    expect(raw?.company).toBeNull();
    expect(raw?.addressLines).toEqual([]);
    expect(FORMAT_141_PIN_LINES).toHaveLength(36);

    // Pin demo glyph predicate: always drops demo values, never matches static labels / legal.
    const demo: Array<[number, number, number]> = [
      [372, 798.7, 7],
      [23, 784.5, 7],
      [23, 703.5, 7],
      [23, 694.1, 7],
      [23, 684.8, 7],
      [23, 555.5, 7],
      [156, 555.5, 7],
      [303, 555.5, 7],
      [384, 555.5, 7],
      [493, 555.5, 7],
      [23, 519.5, 7],
      [125, 518.5, 7],
      [195, 518.5, 7],
      [331, 518.5, 7],
      [453, 518.5, 7],
      [25, 459.5, 7],
      [105, 459.5, 7],
      [174, 459.5, 7],
      [443.3, 459.5, 7],
      [132, 172.5, 7],
      [22, 138.5, 7],
      [44, 110.8, 8],
      [37, 58.2, 8],
    ];
    for (const [x, y, s] of demo) {
      expect(isFormat141PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(true);
    }
    const labels: Array<[number, number, number]> = [
      [22, 814.5, 7],
      [263.1, 812.8, 8],
      [460.8, 814.5, 7],
      [303, 798.7, 7],
      [537.6, 798.7, 7],
      [23, 800.5, 7],
      [23, 716.5, 7],
      [23, 642.5, 7],
      [303, 642.5, 7],
      [23, 569.5, 7],
      [92, 569.5, 7],
      [156, 569.5, 7],
      [303, 569.5, 7],
      [384, 569.5, 7],
      [493, 569.5, 7],
      [48.2, 533.5, 7],
      [137.7, 532.5, 7],
      [236.3, 532.5, 7],
      [360.5, 533.5, 7],
      [476.7, 533.5, 7],
      [31.5, 486.5, 7],
      [29.6, 477.1, 7],
      [109.2, 486.5, 7],
      [184.5, 486.5, 7],
      [261.9, 477.1, 7],
      [437.3, 486.5, 7],
      [531.1, 486.5, 7],
      [24, 172.5, 7],
      [24, 155.2, 7],
      [132, 154.7, 7],
      [26, 111.2, 7],
      [24, 93.5, 7],
      [24, 57.9, 7],
      [205, 56.9, 7],
      [24, 28.9, 7],
      [37, 28.9, 7],
    ];
    for (const [x, y, s] of labels) {
      expect(isFormat141PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(false);
    }
    // Dense legal is always kept.
    for (const y of [163.2, 120, 76.5, 48.6]) {
      expect(isFormat141LegalGlyph(300, y, 3.6)).toBe(true);
      expect(isFormat141PinDemoGlyph(300, y, 3.6, 'X'), `legal ${y}`).toBe(false);
    }
  });

  it(
    'LIVE Zayan: restores rules, keeps titles + labels + legal + CREATED, replaces demo/Fresa values, logo paints, org at For + By, no letterhead, 1 page',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(HBL_DRAFT_FORMAT_141_CODE, LIVE, {
        purpose: 'generate',
      });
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
      expect(text).toMatch(/BILL OF LADING/);
      expect(text).toMatch(/Combined Transport or Port to Port/);
      expect(text).toMatch(/Not Negotiable unless consigned/);
      expect(text).toMatch(/Bill of Lading No\./);
      expect(text).toMatch(/CREATED/);
      expect(text).toMatch(/Exporter/);
      expect(text).toMatch(/Consignee/);
      expect(text).toMatch(/Notify Address/);
      expect(text).toMatch(/Agent at Destination/);
      expect(text).toMatch(/Type of Service/);
      expect(text).toMatch(/Place of Receipt/);
      expect(text).toMatch(/Freight Payable at/);
      expect(text).toMatch(/Port of Loading/);
      expect(text).toMatch(/Port of Discharge/);
      expect(text).toMatch(/Place of Final Delivery/);
      expect(text).toMatch(/Signed on behalf of the Carrier/);
      expect(text).toMatch(/\(as agents only\)/);
      expect(text).toMatch(/Authorise Signatory/);
      expect(text).toMatch(/Neither Carrier of the Forwarding Agent/);

      // Live values replace demo.
      expect(text).toMatch(/HBL-F141-1327-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/CHENNAI ICD/);
      expect(text).toMatch(/CHENNAI, INDIA/);
      expect(text).toMatch(/JEBEL ALI, UAE/);
      expect(text).toMatch(/DUBAI CITY/);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/125 PACKAGES/);
      expect(text).toMatch(/18,000\.000 KGS/);
      expect(text).toMatch(/VALVE MATERIALS/);
      expect(text).toMatch(/FOR\b|For/);
      expect(text).toMatch(/Zayan Logistics/);

      // No pin demo / Fresa leaks and no invented chrome.
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/NSAJED/i);
      expect(text).not.toMatch(/TTNU/i);
      expect(text).not.toMatch(/MUMBAI/i);
      expect(text).not.toMatch(/NHAVA/i);
      expect(text).not.toMatch(/JEDDAH/i);
      expect(text).not.toMatch(/CAP SAN JUAN/i);
      expect(text).not.toMatch(/22,700|22700/);
      expect(text).not.toMatch(/\bnull\b/i);
      expect(text).not.toMatch(/Printed By/i);
      expect(text).not.toMatch(/QuickParcel/i);
      expect(text).not.toMatch(/ops@zayan/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');

      // Titles / chips stay at the pin positions.
      expect(at(items, /^Not Negotiable unless consigned/, 22, 814.5)).toBe(true);
      expect(at(items, /^BILL OF LADING$/, 263.1, 812.8)).toBe(true);
      expect(at(items, /^Combined Transport or Port to Port$/, 460.8, 814.5)).toBe(true);
      expect(at(items, /^Bill of Lading No\./, 303, 798.7)).toBe(true);
      expect(at(items, /^CREATED$/, 537.6, 798.7)).toBe(true);
      expect(at(items, /^Exporter$/, 23, 800.5)).toBe(true);
      expect(at(items, /^Consignee/, 23, 716.5)).toBe(true);
      expect(at(items, /^Notify Address/, 23, 642.5)).toBe(true);
      expect(at(items, /^Agent at Destination$/, 303, 642.5)).toBe(true);
      expect(at(items, /^Signed on behalf of the Carrier$/, 24, 93.5)).toBe(true);
      expect(at(items, /^By$/, 24, 57.9)).toBe(true);
      expect(at(items, /^\(as agents only\)$/, 205, 56.9)).toBe(true);
      expect(at(items, /^By$/, 24, 28.9)).toBe(true);
      expect(at(items, /^Authorise Signatory$/, 37, 28.9)).toBe(true);

      // BL value next to its label, once.
      expect(at(items, /HBL-F141-1327-001/, 372, 798.7)).toBe(true);
      expect(items.filter((t) => /HBL-F141-1327-001/.test(t.str))).toHaveLength(1);

      // Org appears exactly at For (@44,110.8) and By (@37,58.2); nowhere on the title band.
      const org = items.filter((t) => /^Zayan Logistics$/i.test(t.str));
      expect(org).toHaveLength(2);
      expect(at(org, /Zayan/, 44, 110.8)).toBe(true);
      expect(at(org, /Zayan/, 37, 58.2)).toBe(true);
      expect(at(items, /^For$/, 26, 111.2)).toBe(true);
      expect(items.some((t) => /Zayan/i.test(t.str) && t.y > 805)).toBe(false);
      // No "For For" / "By By" double prefix.
      expect(text).not.toMatch(/For For|By By/);

      // Parties inside their cells; Notify below its label; Agent at Destination EMPTY.
      expect(at(items, /Live Shipper LLC/, 23, 784.5)).toBe(true);
      expect(at(items, /Live Consignee LLC/, 23, 703.5)).toBe(true);
      expect(at(items, /Live Notify LLC/, 23, 628)).toBe(true);
      const agentBand = items.filter(
        (t) => t.x >= 300 && t.y > 578 && t.y < 650 && !/Agent at Destination/i.test(t.str),
      );
      expect(agentBand).toHaveLength(0);
      // Nothing is painted under the logo apart from the logo image itself.
      const underLogo = items.filter((t) => t.x >= 300 && t.y > 652 && t.y < 790);
      expect(underLogo).toHaveLength(0);

      // Routing rows.
      expect(at(items, /^FCL$/, 23, 555.5)).toBe(true);
      expect(at(items, /CHENNAI ICD/, 156, 555.5)).toBe(true);
      expect(at(items, /^FREIGHT PREPAID$/, 303, 555.5)).toBe(true);
      expect(at(items, /^3\(THREE\)$/, 493, 555.5)).toBe(true);
      expect(at(items, /CMA CGM/, 23, 519.5)).toBe(true);
      expect(at(items, /^8887$/, 125, 518.5)).toBe(true);
      expect(at(items, /CHENNAI, INDIA/, 195, 518.5)).toBe(true);
      expect(at(items, /JEBEL ALI, UAE/, 331, 518.5)).toBe(true);
      expect(at(items, /DUBAI CITY/, 453, 518.5)).toBe(true);

      // Cargo + totals + place of issue.
      expect(at(items, /^ABCU9877666/, 25, 459.5)).toBe(true);
      expect(at(items, /^1 X 20' DC$/, 105, 459.5)).toBe(true);
      expect(at(items, /^125 PACKAGES/, 174, 459.5)).toBe(true);
      expect(at(items, /^18,000\.000 KGS$/, 443.3, 459.5)).toBe(true);
      expect(at(items, /^ONE\(1X20' DC\) CONTAINER ONLY$/, 132, 172.5)).toBe(true);
      expect(at(items, /^CHENNAI/, 22, 138.5)).toBe(true);

      // Dense legal kept as pin glyphs.
      const legal = items.filter((t) => t.x >= 298 && t.y >= 45 && t.y <= 170 && t.size < 5);
      expect(legal.length).toBeGreaterThanOrEqual(25);

      // Org logo paints into the logo slot (pin image replaced by the org logo).
      const { ops, OPS, hasH, hasV } = await readSegments(page);
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'logoUrl data-url must paint into logo slot').toBe(1);

      // Pin rules restored.
      expect(hasH(809.5, 40, 570), 'missing title floor H 809.5').toBe(true);
      expect(hasH(793.5, 310, 570), 'missing BL chip floor H 793.5 (right)').toBe(true);
      expect(hasH(793.5, 40, 295), 'missing exporter floor H 793.5 (left)').toBe(true);
      expect(hasH(724.5, 40, 295), 'missing consignee top H 724.5').toBe(true);
      expect(hasH(651.5, 40, 570), 'missing logo / notify floor H 651.5').toBe(true);
      expect(hasH(577.5, 40, 570), 'missing routing top H 577.5').toBe(true);
      expect(hasH(541.5, 40, 570), 'missing routing mid H 541.5').toBe(true);
      expect(hasH(495.5, 40, 570), 'missing routing floor H 495.5').toBe(true);
      expect(hasH(468.5, 40, 570), 'missing cargo top H 468.5').toBe(true);
      expect(hasH(180, 40, 570), 'missing cargo floor H 180').toBe(true);
      expect(hasH(169, 40, 570), 'missing totals top H 169').toBe(true);
      expect(hasH(20, 40, 570), 'missing outer bottom H 20').toBe(true);
      expect(hasV(299.5, 550, 800), 'missing party | logo divider V 299.5').toBe(true);
      expect(hasV(296.5, 30, 165), 'missing legal divider V 296.5').toBe(true);
      expect(hasV(90.5, 545, 575), 'missing routing divider V 90.5').toBe(true);

      await doc.destroy();
    },
  );

  it(
    'unbound preview never leaks Fresa / demo party / BL / cargo values or For / By orgs, keeps CREATED + titles + legal',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_141_CODE,
        { entityBound: false, companyName: 'Zayan Logistics' },
        { purpose: 'preview' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const { doc, items, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(1);
      expect(text).toMatch(/BILL OF LADING/);
      expect(text).toMatch(/Not Negotiable unless consigned/);
      expect(text).toMatch(/Combined Transport or Port to Port/);
      expect(text).toMatch(/CREATED/);
      expect(text).toMatch(/Agent at Destination/);
      expect(text).toMatch(/Neither Carrier of the Forwarding Agent/);
      expect(at(items, /^CREATED$/, 537.6, 798.7)).toBe(true);
      expect(text).not.toMatch(/Printed By/i);
      expect(text).not.toMatch(/\bnull\b/i);
      expect(text).not.toMatch(
        /DEMO-SHIPPER|DEMO STEEL|NSAJED|TTNU|MUMBAI|NHAVA|CAP SAN JUAN|JEDDAH|22,700|INMAA|3\(THREE\)/i,
      );
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text.toLowerCase()).not.toContain('demo');
      await doc.destroy();
    },
  );
});
