import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_134_LEGAL_CEILING,
  FORMAT_134_LEGAL_CLIP,
  FORMAT_134_LOGO_BOX,
  FORMAT_134_PIN_LINES,
  HBL_DRAFT_FORMAT_134_CODE,
} from './hblDraftFormat134';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format134-1287',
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
  hblNo: 'HBL-F134-1287-001',
  jobNumber: 'JOB-AE-11-134-00134',
  referenceNo: 'REF/134/1287',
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

async function readFirstPage(bytes: Uint8Array) {
  const doc = await getDocument({ data: bytes }).promise;
  const page = await doc.getPage(1);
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
  const text = items.map((i) => i.str).join(' ');
  return { doc, page, items, text };
}

describe('HBL_DRAFT_REPORT_FORMAT_134 measured generate', () => {
  it('has measured face 595x842 and normalized org chrome (no top-right company, no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_134_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_134_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_134_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    // Logo keeps the pin image's left / right / top (302 → 573, top 780).
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(302, 0);
    expect(chrome.logo!.width).toBeCloseTo(271, 0);
    expect(chrome.logo!.y + chrome.logo!.height).toBeCloseTo(780, 0);
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_134_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_134_LOGO_BOX.y, 0);
    // Company NOT parked top-right on the title / B/L band (raw company@353,812).
    expect(chrome.company?.x).toBeCloseTo(316, 0);
    expect(chrome.company?.y).toBeCloseTo(686, 0);
    expect(chrome.company!.y).toBeLessThan(FORMAT_134_LOGO_BOX.y);
    // Hub / TEL / EMAIL replace the Head Office stack under the logo, above the legal.
    expect(chrome.addressLines.map((l) => Math.round(l.y))).toEqual([672, 659, 646]);
    expect(chrome.addressLines.every((l) => l.x >= 316)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y > FORMAT_134_LEGAL_CEILING)).toBe(true);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(FORMAT_134_PIN_LINES).toHaveLength(26);
  });

  it(
    'LIVE Zayan: restores rules, keeps title + legal, replaces demo/Fresa values, stamps org under logo + By',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_134_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      expect(generated!.blob.size).toBeLessThan(4000_000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const { doc, page, items, text } = await readFirstPage(bytes);
      expect(doc.numPages).toBe(1);

      // Face labels + red title glyph kept.
      expect(text).toMatch(/COMBINED TRANSPORT BILL OF LADING/);
      expect(text).toMatch(/B\/L Number/);
      expect(text).toMatch(/Shipper/);
      expect(text).toMatch(/Consignee \(if 'To Order So Indicate'\)/);
      expect(text).toMatch(/Notify Party/);
      expect(text).toMatch(/Place Of Acceptance/);
      expect(text).toMatch(/Ocean Vessel \/ Voyage/);
      expect(text).toMatch(/To Obtain Delivery Contact/);
      expect(text).toMatch(/Signed as Agents of the Carrier/);
      expect(text).toMatch(/Place and date of issue/);
      // RECEIVED legal + Singapore jurisdiction kept.
      expect(text).toMatch(/RECEIVED By the Carrier/);
      expect(text).toMatch(/Lading must be surrendered duly endorsed/);
      expect(text).toMatch(/Merchant\s+agrees\s+by\s+accepting\s+this\s+Bill\s+of\s+Lading/);
      expect(text).toMatch(/LAW AND JURISDICTION ON CLAUSE/);
      expect(text).toMatch(/Singapore/);
      expect(text).toMatch(/Courts of Singapore/);

      // Live data.
      expect(text).toMatch(/HBL-F134-1287-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/CHENNAI, INDIA/);
      expect(text).toMatch(/JEBEL ALI, UAE/);
      expect(text).toMatch(/CMA CGM \/ 8887/);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/SEAL: SL345566/);
      expect(text).toMatch(/125 PACKAGES/);
      expect(text).toMatch(/VALVE MATERIALS FOR MACHINERY PARTS/);
      expect(text).toMatch(/18,000\.000 KGS/);
      expect(text).toMatch(/24\.000/);
      expect(text).toMatch(/3 \(THREE\)/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/QuickParcel hub/i);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*ops@zayan\.example/i);
      expect(text).toMatch(/\bBy\b/);

      // Never Fresa / demo / invented identity.
      expect(text).not.toMatch(/Printed By/i);
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/NSAJED/i);
      expect(text).not.toMatch(/TTNU/i);
      expect(text).not.toMatch(/INMAA/i);
      expect(text).not.toMatch(/NHAVA/i);
      expect(text).not.toMatch(/22,700/);
      expect(text).not.toMatch(/MUMBAI/i);
      expect(text).not.toMatch(/Head Office/i);
      expect(text).not.toMatch(/Peninsula/i);
      expect(text).not.toMatch(/Postal Code/i);
      expect(text).not.toMatch(/Tel\.No/i);
      expect(text).not.toMatch(/esseshipping/i);
      expect(text).not.toMatch(/P\.O BOX 11700/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');

      // Title glyph stays red @178.1,808.2 (face color kept; position intact).
      const title = items.find((t) => /COMBINED TRANSPORT BILL OF LADING/.test(t.str));
      expect(title).toBeTruthy();
      expect(title!.x).toBeCloseTo(178.1, 0);
      expect(title!.y).toBeCloseTo(808.2, 0);

      // No company on the title / B/L band (the raw company@353,812 defect).
      const topBand = items.filter((t) => t.y > 801 && /Zayan|QuickParcel|\+971/i.test(t.str));
      expect(topBand).toHaveLength(0);

      // Zayan letterhead stack sits under the logo: company @316,686, hub/TEL/EMAIL below.
      const org = items.filter((t) => /^Zayan Logistics$/i.test(t.str) && t.y > 640);
      expect(org).toHaveLength(1);
      expect(org[0].x).toBeGreaterThanOrEqual(315);
      expect(org[0].y).toBeCloseTo(686, 0);
      const hub = items.find((t) => /QuickParcel hub/i.test(t.str));
      const tel = items.find((t) => /TEL:\s*\+971/i.test(t.str));
      const email = items.find((t) => /EMAIL:/i.test(t.str));
      expect(hub && tel && email).toBeTruthy();
      expect(hub!.y).toBeCloseTo(672, 0);
      expect(tel!.y).toBeCloseTo(659, 0);
      expect(email!.y).toBeCloseTo(646, 0);
      for (const t of [org[0], hub!, tel!, email!]) {
        // Not clipped: whole run sits inside the page box (V 575) and right of V 299.5.
        expect(t.x).toBeGreaterThanOrEqual(315);
        expect(t.x + t.w).toBeLessThanOrEqual(570);
      }
      // …and above the RECEIVED legal first line (@628.6).
      expect(email!.y).toBeGreaterThan(FORMAT_134_LEGAL_CEILING);

      // B/L value next to its label @359,789.4.
      const bl = items.find((t) => /HBL-F134-1287-001/.test(t.str));
      expect(bl).toBeTruthy();
      expect(bl!.x).toBeCloseTo(359, 0);
      expect(bl!.y).toBeCloseTo(789.4, 0);

      // Parties inside their cells.
      for (const [needle, minY, maxY] of [
        [/Live Shipper LLC/i, 770, 785],
        [/Live Consignee LLC/i, 690, 705],
        [/Live Notify LLC/i, 606, 622],
      ] as const) {
        const hit = items.find((t) => needle.test(t.str));
        expect(hit, String(needle)).toBeTruthy();
        expect(hit!.x).toBeCloseTo(22, 0);
        expect(hit!.y).toBeGreaterThan(minY);
        expect(hit!.y).toBeLessThan(maxY);
      }

      // Routing rows: acceptance @536.5, POL @513.5 / POD @513.5, vessel + delivery + payable @490.5.
      const polItems = items.filter((t) => /CHENNAI, INDIA/.test(t.str));
      expect(polItems.some((t) => Math.abs(t.y - 536.5) < 1 && t.x < 100)).toBe(true);
      expect(polItems.some((t) => Math.abs(t.y - 513.5) < 1 && t.x < 100)).toBe(true);
      const podItems = items.filter((t) => /JEBEL ALI, UAE/.test(t.str));
      expect(podItems.some((t) => Math.abs(t.y - 513.5) < 1 && Math.abs(t.x - 162) < 1)).toBe(true);
      expect(podItems.some((t) => Math.abs(t.y - 490.5) < 1 && Math.abs(t.x - 162) < 1)).toBe(true);
      const vessel = items.find((t) => /CMA CGM/.test(t.str));
      expect(vessel).toBeTruthy();
      expect(vessel!.x).toBeCloseTo(22, 0);
      expect(vessel!.y).toBeCloseTo(490.5, 0);
      const payable = items.find((t) => Math.abs(t.x - 302) < 1 && Math.abs(t.y - 490.5) < 1);
      expect(payable?.str).toMatch(/CHENNAI/);
      const originals = items.find((t) => /3 \(THREE\)/.test(t.str));
      expect(originals!.x).toBeCloseTo(440, 0);
      expect(originals!.y).toBeCloseTo(490.5, 0);

      // Cargo row.
      const pk = items.find((t) => /125 PACKAGES/.test(t.str));
      expect(pk!.x).toBeCloseTo(121.8, 0);
      expect(pk!.y).toBeCloseTo(456.5, 0);
      const desc = items.find((t) => /VALVE MATERIALS/.test(t.str));
      expect(desc!.x).toBeCloseTo(192, 0);
      const gw = items.find((t) => /18,000\.000 KGS/.test(t.str));
      expect(gw!.x).toBeCloseTo(438.6, 0);
      expect(gw!.x + gw!.w).toBeLessThanOrEqual(500);

      // Place + By: place @374,100.6; org right of pin "By" label @303,71.6.
      const issue = items.find((t) => /^CHENNAI$/.test(t.str) && t.y < 110);
      expect(issue).toBeTruthy();
      expect(issue!.x).toBeCloseTo(374, 0);
      expect(issue!.y).toBeCloseTo(100.6, 0);
      const byItems = items.filter((t) => /^By$/.test(t.str) && t.y < 80);
      expect(byItems, 'exactly one "By" label (no doubled glyph)').toHaveLength(1);
      const by = byItems[0];
      expect(by!.x).toBeCloseTo(303, 0);
      const byOrg = items.find((t) => /^Zayan Logistics$/.test(t.str) && t.y < 80);
      expect(byOrg).toBeTruthy();
      expect(byOrg!.x).toBeCloseTo(315, 0);
      expect(byOrg!.y).toBeCloseTo(71.6, 0);
      expect(byOrg!.x + byOrg!.w).toBeLessThanOrEqual(460);

      // RECEIVED legal is intact: 9 pin lines (628.6 → 564.3), none spills past the page box.
      const legal = items.filter(
        (t) =>
          t.x >= FORMAT_134_LEGAL_CLIP.x - 2 &&
          t.y >= FORMAT_134_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_134_LEGAL_CLIP.topY + 1,
      );
      expect(legal.length).toBeGreaterThanOrEqual(9);
      for (const t of legal) {
        expect(t.x + t.w).toBeLessThanOrEqual(FORMAT_134_LEGAL_CLIP.maxX);
      }
      expect(new Set(legal.map((t) => Math.round(t.y))).size).toBe(9);

      // Org logo paints (no Fresa image), inside the logo slot.
      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'logoUrl data-url must paint into logo slot').toBe(1);

      // Title keeps its pin red (#de0804): a fill colour of ~(222,8,4) is set before text.
      const redFill = ops.fnArray.some((fn, i) => {
        if (fn !== OPS.setFillRGBColor) return false;
        // pdfjs hands the colour back as a Uint8ClampedArray (0–255).
        const nums = Array.from((ops.argsArray[i] || []) as ArrayLike<number>).map(Number);
        return (
          nums.length >= 3 &&
          Math.abs(nums[0] - 222) < 2 &&
          Math.abs(nums[1] - 8) < 2 &&
          Math.abs(nums[2] - 4) < 2
        );
      });
      expect(redFill, 'title must be painted in pin red #de0804').toBe(true);

      // Pin rules restored.
      type Seg = { x1: number; y1: number; x2: number; y2: number };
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
      expect(hasH(800.5, 40, 570), 'missing title floor H 800.5').toBe(true);
      expect(hasH(719.5, 40, 295), 'missing consignee top H 719.5').toBe(true);
      expect(hasH(635.5, 40, 295), 'missing notify top H 635.5').toBe(true);
      expect(hasH(555.5, 40, 570), 'missing routing top H 555.5').toBe(true);
      expect(hasH(509.5, 40, 570), 'missing routing floor H 509.5').toBe(true);
      expect(hasH(463.5, 40, 570), 'missing cargo header floor H 463.5').toBe(true);
      expect(hasV(299.5, 500, 790), 'missing party | logo divider V 299.5').toBe(true);
      expect(hasV(575, 30, 810), 'missing outer right V 575').toBe(true);
      expect(hasV(20, 30, 810), 'missing outer left V 20').toBe(true);

      await doc.destroy();
    },
  );

  it(
    'unbound preview never leaks Fresa letterhead or demo party/BL/cargo values',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_134_CODE,
        { entityBound: false, companyName: 'Zayan Logistics' },
        { purpose: 'preview' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const { doc, text } = await readFirstPage(bytes);
      expect(text).toMatch(/COMBINED TRANSPORT BILL OF LADING/);
      expect(text).toMatch(/RECEIVED By the Carrier/);
      expect(text).not.toMatch(/Printed By/i);
      expect(text).not.toMatch(/DEMO-SHIPPER|DEMO STEEL|NSAJED|TTNU|esseshipping|Head Office/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      await doc.destroy();
    },
  );
});
