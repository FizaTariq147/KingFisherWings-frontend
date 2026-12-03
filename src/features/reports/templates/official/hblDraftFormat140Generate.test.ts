import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_140_LETTERHEAD_FLOOR,
  FORMAT_140_LOGO_BOX,
  FORMAT_140_PIN_LINES,
  HBL_DRAFT_FORMAT_140_CODE,
  isFormat140PinDemoGlyph,
} from './hblDraftFormat140';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format140-1326',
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
  hblNo: 'HBL-F140-1326-001',
  jobNumber: 'JOB-AE-11-140-00140',
  referenceNo: 'REF/140/1326',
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

describe('HBL_DRAFT_REPORT_FORMAT_140 measured generate', () => {
  it('has measured face 595x842x1 and normalized org chrome (logo mid-right, letterhead below logo, no signatureBy, no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_140_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_140_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_140_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(333, 0);
    expect(chrome.logo!.y).toBeCloseTo(683, 0);
    expect(chrome.logo!.width).toBeCloseTo(209, 0);
    expect(chrome.logo!.height).toBeCloseTo(101, 0);
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_140_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_140_LOGO_BOX.y, 0);
    // Company BELOW the logo (y 672 < 683), hub / TEL / EMAIL under it.
    expect(chrome.company?.x).toBeCloseTo(340, 0);
    expect(chrome.company?.y).toBeCloseTo(672, 0);
    expect(chrome.company!.y).toBeLessThan(FORMAT_140_LOGO_BOX.y);
    expect(chrome.addressLines.map((l) => Math.round(l.y))).toEqual([660, 648, 636]);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y >= FORMAT_140_LETTERHEAD_FLOOR)).toBe(true);
    expect(chrome.companyWipes?.length).toBe(4);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.issuerAddressLines).toEqual([]);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.barcode).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(FORMAT_140_PIN_LINES).toHaveLength(20);

    // Pin demo glyph predicate: always drops demo values, never matches static labels / legal.
    const demo: Array<[number, number, number]> = [
      [406, 672.4, 9],
      [425, 660.3, 9],
      [352.9, 648.3, 9],
      [372.4, 636.2, 9],
      [380, 793.3, 8],
      [23, 779.5, 8],
      [22, 697.5, 8],
      [22, 686.7, 8],
      [22, 676, 8],
      [22, 665.3, 8],
      [23, 535.5, 8],
      [163, 535.5, 8],
      [23, 505.4, 8],
      [163, 505.4, 8],
      [302, 506.4, 8],
      [439, 506.4, 8],
      [20, 449.4, 8],
      [120, 449.4, 8],
      [210, 449.4, 8],
      [450.9, 449.4, 8],
      [23, 135.4, 8],
      [160, 135.4, 8],
      [26, 62.5, 8],
    ];
    for (const [x, y, s] of demo) {
      expect(isFormat140PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(true);
    }
    const labels: Array<[number, number, number]> = [
      [22, 807.2, 8],
      [256.6, 809.1, 11],
      [392, 807.2, 8],
      [300, 793.3, 8],
      [491, 793.3, 8],
      [23, 792.3, 8],
      [22, 710.3, 8],
      [71, 711, 5],
      [22, 631.5, 8],
      [304, 605.5, 8],
      [23, 550.5, 8],
      [164, 550.5, 8],
      [22, 519.5, 8],
      [163, 519.5, 8],
      [302, 519.5, 8],
      [439, 519.5, 8],
      [122.7, 491.4, 8],
      [130.1, 481.5, 7],
      [24, 470.5, 7],
      [121, 470.5, 7],
      [24, 461.1, 7],
      [23, 149.4, 8],
      [159, 149.4, 8],
      [23, 121.5, 8],
      [159, 121.5, 8],
      [24, 91.5, 8],
      [24, 80.7, 8],
      [24, 47.5, 8],
      [301, 152.8, 6],
      [301, 77.3, 6],
      [303, 60.4, 9],
      [303, 49.5, 7],
      [303, 30.8, 7],
    ];
    for (const [x, y, s] of labels) {
      expect(isFormat140PinDemoGlyph(x, y, s, 'X'), `${x},${y}`).toBe(false);
    }
  });

  it(
    'LIVE Zayan: restores rules, keeps titles + labels + legal + CREATED, replaces demo/Fresa values, org under logo AND at By line, 1 page',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_140_CODE,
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
      expect(text).toMatch(/BILL OF LADING/);
      expect(text).toMatch(/Combined Transport or Port to Port/);
      expect(text).toMatch(/Not Negotiable unless consigned/);
      expect(text).toMatch(/Bill of Lading No\./);
      expect(text).toMatch(/CREATED/);
      expect(text).toMatch(/Shipper/);
      expect(text).toMatch(/Consignee/);
      expect(text).toMatch(/Notify Address/);
      expect(text).toMatch(/Agent at Destination/);
      expect(text).toMatch(/Vessel \/ Voy No\./);
      expect(text).toMatch(/No\. of Original Bs\/L/);
      expect(text).toMatch(/Port of Loading/);
      expect(text).toMatch(/Port of Discharge/);
      expect(text).toMatch(/Freight Payable at/);
      expect(text).toMatch(/Type of Service/);
      expect(text).toMatch(/PARTICULARS DECLARED/);
      expect(text).toMatch(/RECEIVED by the CARRIER/);
      expect(text).toMatch(/JURISDICTION AND LAW CLAUSE/);
      expect(text).toMatch(/Authorise Signatory/);
      expect(text).toMatch(/By :/);

      // Live values replace demo.
      expect(text).toMatch(/HBL-F140-1326-001/);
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
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/QuickParcel hub/);

      // No pin demo / Fresa leaks.
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/NSAJED/i);
      expect(text).not.toMatch(/TTNU/i);
      expect(text).not.toMatch(/MUMBAI/i);
      expect(text).not.toMatch(/NHAVA/i);
      expect(text).not.toMatch(/JEDDAH/i);
      expect(text).not.toMatch(/CAP SAN JUAN/i);
      expect(text).not.toMatch(/22,700|22700/);
      expect(text).not.toMatch(/Level-1/i);
      expect(text).not.toMatch(/7806805429/);
      expect(text).not.toMatch(/\bnull\b/i);
      expect(text).not.toMatch(/Printed By/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');

      // Titles / chips stay at the pin positions.
      expect(at(items, /^Combined Transport or Port to Port$/, 22, 807.2)).toBe(true);
      expect(at(items, /^BILL OF LADING$/, 256.6, 809.1)).toBe(true);
      expect(at(items, /^Not Negotiable unless consigned/, 392, 807.2)).toBe(true);
      expect(at(items, /^Bill of Lading No\. :/, 300, 793.3)).toBe(true);
      expect(at(items, /^CREATED$/, 491, 793.3)).toBe(true);
      expect(at(items, /^Shipper$/, 23, 792.3)).toBe(true);
      expect(at(items, /^Consignee$/, 22, 710.3)).toBe(true);
      expect(at(items, /^Notify Address$/, 22, 631.5)).toBe(true);
      expect(at(items, /^Agent at Destination$/, 304, 605.5)).toBe(true);
      expect(at(items, /^Authorise Signatory$/, 24, 47.5)).toBe(true);
      expect(at(items, /^By :$/, 24, 80.7)).toBe(true);

      // BL value next to its label, once.
      expect(at(items, /HBL-F140-1326-001/, 380, 793.3)).toBe(true);
      expect(items.filter((t) => /HBL-F140-1326-001/.test(t.str))).toHaveLength(1);

      // Org letterhead BELOW the logo: company @340,672, hub/TEL/EMAIL @660/648/636.
      const org = items.filter((t) => /^Zayan Logistics$/i.test(t.str));
      expect(org).toHaveLength(2);
      const underLogo = org.find((t) => t.x >= 300);
      const atBy = org.find((t) => t.x < 100);
      expect(underLogo, 'org under logo').toBeTruthy();
      expect(atBy, 'org at By line').toBeTruthy();
      expect(underLogo!.x).toBeCloseTo(340, 0);
      expect(underLogo!.y).toBeCloseTo(672, 0);
      expect(atBy!.x).toBeCloseTo(26, 0);
      expect(atBy!.y).toBeCloseTo(62.5, 0);
      // No For prefix on the signature line.
      expect(items.some((t) => /^For\b/i.test(t.str) && t.y < 80)).toBe(false);
      const hub = items.find((t) => /QuickParcel hub/i.test(t.str));
      const tel = items.find((t) => /TEL:\s*\+971/i.test(t.str));
      const email = items.find((t) => /EMAIL:/i.test(t.str));
      expect(hub && tel && email).toBeTruthy();
      expect(hub!.y).toBeCloseTo(660, 0);
      expect(tel!.y).toBeCloseTo(648, 0);
      expect(email!.y).toBeCloseTo(636, 0);
      for (const t of [underLogo!, hub!, tel!, email!]) {
        expect(t.x).toBeGreaterThanOrEqual(339);
        expect(t.x + t.w).toBeLessThanOrEqual(574);
      }
      // Letterhead stays above the Agent at Destination band.
      expect(email!.y).toBeGreaterThan(FORMAT_140_LETTERHEAD_FLOOR);

      // Parties inside their cells.
      expect(at(items, /Live Shipper LLC/, 23, 779.5)).toBe(true);
      expect(at(items, /Live Consignee LLC/, 22, 697.5)).toBe(true);
      expect(at(items, /Live Notify LLC/, 22, 618)).toBe(true);

      // Routing rows.
      expect(at(items, /CMA CGM/, 23, 535.5)).toBe(true);
      expect(at(items, /^3 \(THREE\)$/, 163, 535.5)).toBe(true);
      expect(at(items, /CHENNAI, INDIA/, 23, 505.4)).toBe(true);
      expect(at(items, /JEBEL ALI, UAE/, 163, 505.4)).toBe(true);
      expect(at(items, /^FCL$/, 439, 506.4)).toBe(true);

      // Cargo.
      expect(at(items, /^ABCU9877666/, 20, 449.4)).toBe(true);
      expect(at(items, /^125 PACKAGES/, 210, 449.4)).toBe(true);
      expect(at(items, /^18,000\.000 KGS$/, 450.9, 449.4)).toBe(true);

      // Totals row + place of issue.
      expect(at(items, /^ONE CONTAINERS$/, 23, 135.4)).toBe(true);

      // Agent at Destination stays EMPTY (never an org / invented agent).
      const agentBand = items.filter(
        (t) => t.x >= 300 && t.y > 560 && t.y < 614 && !/Agent at Destination/i.test(t.str),
      );
      expect(agentBand).toHaveLength(0);

      // RECEIVED legal + JURISDICTION kept as pin glyphs.
      const legal = items.filter((t) => t.x >= 300 && t.y >= 20 && t.y <= 155);
      expect(legal.length).toBeGreaterThanOrEqual(10);
      expect(
        legal.some((t) => /RECEIVED by the CARRIER/.test(t.str) && Math.abs(t.y - 152.8) < 1),
      ).toBe(true);
      expect(
        legal.some((t) => /JURISDICTION AND LAW CLAUSE/.test(t.str) && Math.abs(t.y - 60.4) < 1),
      ).toBe(true);

      // Org logo paints into the logo slot (the pin Fresa image is replaced).
      const { ops, OPS, hasH, hasV } = await readSegments(page);
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'logoUrl data-url must paint into logo slot').toBe(1);

      // Pin rules restored.
      expect(hasH(804.5, 40, 570), 'missing title floor H 804.5').toBe(true);
      expect(hasH(721.5, 40, 295), 'missing consignee top H 721.5').toBe(true);
      expect(hasH(640.5, 40, 295), 'missing notify top H 640.5').toBe(true);
      expect(hasH(560.5, 40, 295), 'missing agent/routing H 560.5').toBe(true);
      expect(hasH(529.5, 40, 570), 'missing routing mid H 529.5').toBe(true);
      expect(hasH(500.5, 40, 570), 'missing routing floor H 500.5').toBe(true);
      expect(hasH(478.5, 40, 570), 'missing cargo header H 478.5').toBe(true);
      expect(hasH(458.5, 40, 570), 'missing cargo floor H 458.5').toBe(true);
      expect(hasH(615.5, 310, 570), 'missing agent floor H 615.5').toBe(true);
      expect(hasH(786.5, 310, 570), 'missing BL chip floor H 786.5').toBe(true);
      expect(hasH(159, 40, 570), 'missing totals top H 159').toBe(true);
      expect(hasH(130.5, 40, 295), 'missing place/date top H 130.5').toBe(true);
      expect(hasH(101.5, 40, 295), 'missing signed-on H 101.5').toBe(true);
      expect(hasH(20, 40, 570), 'missing outer bottom H 20').toBe(true);
      expect(hasV(298.5, 510, 800), 'missing party | logo divider V 298.5').toBe(true);
      expect(hasV(299.5, 30, 155), 'missing legal divider V 299.5').toBe(true);
      expect(hasV(160.5, 505, 555), 'missing routing divider V 160.5').toBe(true);

      await doc.destroy();
    },
  );

  it(
    'unbound preview never leaks Fresa letterhead or demo party / BL / cargo values, keeps CREATED + legal',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_140_CODE,
        { entityBound: false, companyName: 'Zayan Logistics' },
        { purpose: 'preview' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const { doc, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(1);
      expect(text).toMatch(/BILL OF LADING/);
      expect(text).toMatch(/CREATED/);
      expect(text).toMatch(/RECEIVED by the CARRIER/);
      expect(text).toMatch(/JURISDICTION AND LAW CLAUSE/);
      expect(text).not.toMatch(/Printed By/i);
      expect(text).not.toMatch(/\bnull\b/i);
      expect(text).not.toMatch(
        /DEMO-SHIPPER|DEMO STEEL|NSAJED|TTNU|MUMBAI|Level-1|7806805429|NHAVA|CAP SAN JUAN|JEDDAH|22,700/i,
      );
      expect(text.toLowerCase()).not.toContain('fresa');
      await doc.destroy();
    },
  );
});
