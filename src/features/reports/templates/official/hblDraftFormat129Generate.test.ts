import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import {
  ensureReportBrandingChrome,
  getReportBrandingSlots,
} from './brandingSlots';
import {
  FORMAT_129_LOGO_BOX,
  FORMAT_129_PIN_LINES,
  HBL_DRAFT_FORMAT_129_CODE,
} from './hblDraftFormat129';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format129-1259',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const LIVE = {
  entityBound: true,
  companyName: 'Zayan Logistics',
  companyAddress: 'QuickParcel hub, Dubai Airport Free Zone, Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'oliviacontentmarketing@gmail.com',
  logoUrl: TINY_PNG,
  shipperLines: ['Live Shipper LLC', 'Chennai, India'],
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali, UAE'],
  notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
  hblNo: 'HBL-F129-1259-001',
  jobNumber: 'JOB-AE-11-129-00129',
  referenceNo: 'REF/129/1259',
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
  vesselFlight: 'CMA CGM / 9807',
  pieces: '125',
  grossWeight: '18000',
  measurement: '24',
  commodity: 'VALVE MATERIALS FOR MACHINERY PARTS',
  marks: 'NIL MARKS',
  containerNo: "ABCU9877666 - 20' DC",
  sealNo: 'SL945566',
  numberOfBls: '3',
  incoterm: 'FREIGHT COLLECT',
  executedAt: 'CHENNAI',
  executedOn: '02-DEC-2026',
  printedBy: 'ops@zayan.example',
};

type TextItem = { str: string; x: number; y: number; w: number; size: number };

async function readPage(bytes: Uint8Array) {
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
        size: Math.abs(Number(tr[0])),
      };
    });
  const text = items.map((i) => i.str).join(' ');
  return { doc, page, items, text };
}

describe('HBL_DRAFT_REPORT_FORMAT_129 measured generate', () => {
  it('has measured face 595x842x1; logo + issuer under logo; Agent empty; no Printed By', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_129_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_129_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_129_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_129_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_129_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_129_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_129_LOGO_BOX.height, 0);
    expect(chrome.logo!.x).toBeCloseTo(375, 0);
    expect(chrome.logo!.y).toBeCloseTo(732, 0);
    // Org chrome lives ONLY under the logo (issuer) — pin Agent at Destination is empty.
    expect(chrome.issuerCompany?.x).toBeCloseTo(380.8, 0);
    expect(chrome.issuerCompany?.y).toBeCloseTo(723.5, 0);
    expect(chrome.issuerCompany!.y).toBeLessThan(732);
    expect(chrome.company).toBeNull();
    expect(chrome.addressLines).toEqual([]);
    expect(chrome.signatureBy).toBeNull();
    expect((chrome.issuerAddressLines || []).length).toBe(2);
    // TEL / EMAIL stay under the issuer name and above the Agent band (H 651.5).
    expect(chrome.issuerAddressLines!.every((l) => l.y > 660 && l.y < 723.5)).toBe(true);
    expect(chrome.issuerAddressLines!.every((l) => l.x >= 301)).toBe(true);
    // Nothing lands in the B/L chip (y ≥ 793.5).
    const boxes = [chrome.issuerCompany, ...chrome.issuerAddressLines!, ...chrome.companyWipes];
    expect(boxes.every((b) => !b || b.y < 732)).toBe(true);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.printedDateValue).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
  });

  it(
    'restores the 16 pin rules; stamps live B/L + parties + routing + cargo; legal stays in its column',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_129_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const { doc, page, items, text } = await readPage(bytes);
      expect(doc.numPages).toBe(1);
      const view = page.view;
      expect(Math.round(view[2] - view[0])).toBe(595);
      expect(Math.round(view[3] - view[1])).toBe(842);

      // Pin static labels survive.
      expect(text).toMatch(/Combined Transport or Port to Port/i);
      expect(text).toMatch(/BILL OF LADING/);
      expect(text).toMatch(/Not Negotiable unless consigned/i);
      expect(text).toMatch(/Bill of Lading No\./i);
      expect(text).toMatch(/Shipper/);
      expect(text).toMatch(/Consignee \(if/i);
      expect(text).toMatch(/Notify Address/i);
      expect(text).toMatch(/Agent at Destination/i);
      expect(text).toMatch(/Place of Receipt/i);
      expect(text).toMatch(/Port of Loading/i);
      expect(text).toMatch(/Voyage No\./i);
      expect(text).toMatch(/Type of Service/i);
      expect(text).toMatch(/Mark and Number/i);
      expect(text).toMatch(/shipper load stow and count said to contain/i);
      expect(text).toMatch(/Gross Weight/i);
      expect(text).toMatch(/Freight Prepaid \/ Collect/i);
      expect(text).toMatch(/Freight Destination/i);
      expect(text).toMatch(/Signed on behalf of the Carrier/i);
      expect(text).toMatch(/By Authorise Signatory/i);
      expect(text).toMatch(/\(as agents only\)/i);
      expect(text).toMatch(/Place and Date of Issue/i);
      expect(text).toMatch(/Total No\. of Containers/i);
      expect(text).toMatch(/Shipped on Board Date/i);

      // Live values.
      expect(text).toMatch(/HBL-F129-1259-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/By\s+Zayan Logistics/);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*oliviacontentmarketing@gmail\.com/i);
      expect(text).toMatch(/CHENNAI/i);
      expect(text).toMatch(/JEBEL\s*ALI/i);
      expect(text).toMatch(/CMA CGM/i);
      expect(text).toMatch(/9807/);
      expect(text).toMatch(/125 PACKAGES/i);
      expect(text).toMatch(/VALVE MATERIALS/i);
      expect(text).toMatch(/18,000\.000 KGS/i);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/SL945566/);
      expect(text).toMatch(/3 \(THREE\)/);
      expect(text).toMatch(/FREIGHT COLLECT/);
      expect(text).toMatch(/02-DEC-2026/);

      // Never invent Printed By / copy Fresa demo identity / leave pin demo values.
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/Printed Date\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/NSAJED/i);
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/DEMO\b/i);
      expect(text).not.toMatch(/TTNU/i);
      expect(text).not.toMatch(/CAP SAN JUAN/i);
      expect(text).not.toMatch(/NHAVA/i);
      expect(text).not.toMatch(/INMAA/i);
      expect(text).not.toMatch(/GENERAL CARGO/i);
      expect(text).not.toMatch(/22,?700/);
      expect(text).not.toMatch(/406, 4TH FLOOR/i);
      expect(text).not.toMatch(/\b400001\b/);
      expect(text).not.toMatch(/\bCREATED\b/);
      expect(text).not.toMatch(/\b310W\b/);

      // B/L value stamped exactly once, in the chip right of the label (never in title / logo box).
      const bl = items.filter((t) => /HBL-F129-1259-001/.test(t.str));
      expect(bl.length).toBe(1);
      expect(bl[0].x).toBeCloseTo(385, 0);
      expect(bl[0].y).toBeCloseTo(798.3, 0);
      const blLabel = items.filter((t) => /^Bill of Lading No\.$/.test(t.str));
      expect(blLabel.length).toBe(1);
      expect(blLabel[0].x).toBeCloseTo(321.6, 0);
      expect(bl[0].x).toBeGreaterThan(blLabel[0].x + blLabel[0].w - 1);
      // Title row keeps pin glyphs and never carries the BL / org.
      const titleRow = items.filter((t) => t.y >= 809);
      expect(titleRow.some((t) => /Combined Transport or Port to Port/i.test(t.str))).toBe(true);
      expect(titleRow.some((t) => /^BILL OF LADING$/.test(t.str))).toBe(true);
      expect(titleRow.some((t) => /Not Negotiable/i.test(t.str))).toBe(true);
      expect(titleRow.some((t) => /HBL-F129|Zayan/i.test(t.str))).toBe(false);

      // Org under the logo — never in the B/L chip, never in Agent at Destination.
      const org = items.filter((t) => /^Zayan Logistics$/i.test(t.str) && t.y > 690);
      expect(org.length).toBe(1);
      expect(org[0].x).toBeCloseTo(380.8, 0);
      expect(org[0].y).toBeCloseTo(723.5, 0);
      expect(org[0].y).toBeLessThan(732);
      expect(items.filter((t) => /Zayan Logistics/i.test(t.str) && t.y >= 793).length).toBe(0);
      const contact = items.filter((t) => /^(TEL|EMAIL):/i.test(t.str) && t.y > 690);
      expect(contact.length).toBe(2);
      for (const t of contact) {
        expect(t.x).toBeGreaterThanOrEqual(380);
        expect(t.y).toBeLessThan(723.5);
        expect(t.y).toBeGreaterThan(660);
      }
      // Pin Agent at Destination cell is EMPTY — label only.
      const agentLabel = items.filter((t) => /^Agent at Destination$/i.test(t.str));
      expect(agentLabel.length).toBe(1);
      expect(agentLabel[0].x).toBeCloseTo(301, 0);
      expect(agentLabel[0].y).toBeCloseTo(641.5, 0);
      const agentCell = items.filter(
        (t) => t.x >= 300 && t.y > 580 && t.y < 650 && !/^Agent at Destination$/i.test(t.str),
      );
      expect(agentCell.map((t) => t.str)).toEqual([]);

      // Signature: "By" @300,177.4 + "Zayan Logistics" @315,177.4; Authorise Signatory kept.
      const by = items.filter((t) => /^By$/.test(t.str));
      expect(by.length).toBe(1);
      expect(by[0].x).toBeCloseTo(300, 0);
      expect(by[0].y).toBeCloseTo(177.4, 0);
      const sigOrg = items.filter((t) => /^Zayan Logistics$/i.test(t.str) && t.y < 200);
      expect(sigOrg.length).toBe(1);
      expect(sigOrg[0].x).toBeCloseTo(315, 0);
      expect(sigOrg[0].y).toBeCloseTo(177.4, 0);
      expect(items.filter((t) => /^By Authorise Signatory$/i.test(t.str)).length).toBe(1);

      // Parties (left column, V 299.5) — Notify lives in its own cell, not the routing band.
      const shipper = items.filter((t) => /Live Shipper LLC/.test(t.str));
      expect(shipper.length).toBe(1);
      expect(shipper[0].x).toBeCloseTo(23, 0);
      expect(shipper[0].y).toBeCloseTo(786.5, 0);
      const consignee = items.filter((t) => /Live Consignee LLC/.test(t.str));
      expect(consignee.length).toBe(1);
      expect(consignee[0].x).toBeCloseTo(23, 0);
      expect(consignee[0].y).toBeCloseTo(702.5, 0);
      const notify = items.filter((t) => /Live Notify LLC/.test(t.str));
      expect(notify.length).toBe(1);
      expect(notify[0].x).toBeCloseTo(23, 0);
      expect(notify[0].y).toBeGreaterThan(578);
      expect(notify[0].y).toBeLessThan(641);
      for (const t of [...shipper, ...consignee, ...notify]) {
        expect(t.x + t.w).toBeLessThanOrEqual(299);
      }

      // Routing + originals + service type.
      const receipt = items.filter((t) => /CHENNAI/i.test(t.str) && t.x < 100 && t.y > 548 && t.y < 560);
      expect(receipt.length).toBe(1);
      const pol = items.filter((t) => /CHENNAI/i.test(t.str) && t.x >= 180 && t.x < 300 && t.y > 548 && t.y < 560);
      expect(pol.length).toBe(1);
      const vessel = items.filter((t) => /^CMA CGM$/.test(t.str) && t.x >= 370 && t.y > 548 && t.y < 560);
      expect(vessel.length).toBe(1);
      const voyage = items.filter((t) => /^9807$/.test(t.str) && t.x >= 505 && t.y > 548 && t.y < 560);
      expect(voyage.length).toBe(1);
      const pod = items.filter((t) => /JEBEL\s*ALI/i.test(t.str) && t.x < 100 && t.y > 512 && t.y < 523);
      expect(pod.length).toBe(1);
      const delivery = items.filter((t) => /JEBEL\s*ALI/i.test(t.str) && t.x >= 180 && t.x < 300 && t.y > 512 && t.y < 523);
      expect(delivery.length).toBe(1);
      const originals = items.filter((t) => /^3 \(THREE\)$/.test(t.str));
      expect(originals.length).toBe(2);
      expect(originals.some((t) => t.y > 510 && t.y < 525 && t.x >= 370)).toBe(true);
      expect(originals.some((t) => t.y > 245 && t.y < 254 && t.x >= 415)).toBe(true);
      const service = items.filter((t) => /^FCL$/.test(t.str) && t.x >= 505 && t.y > 512 && t.y < 523);
      expect(service.length).toBe(1);

      // Cargo row @467.4.
      const containerRow = items.filter((t) => /^ABCU9877666$/.test(t.str) && t.y > 462 && t.y < 472);
      expect(containerRow.length).toBe(1);
      expect(containerRow[0].x).toBeCloseTo(25, 0);
      const sealRow = items.filter((t) => /^SL945566$/.test(t.str));
      expect(sealRow.length).toBe(1);
      expect(sealRow[0].x).toBeCloseTo(25, 0);
      expect(sealRow[0].y).toBeLessThan(467.4);
      const count = items.filter((t) => /^1 X 20' DC$/i.test(t.str));
      expect(count.length).toBe(1);
      expect(count[0].x).toBeCloseTo(105, 0);
      const desc = items.filter((t) => /125 PACKAGES OF VALVE MATERIALS/i.test(t.str));
      expect(desc.length).toBe(1);
      expect(desc[0].x).toBeCloseTo(174, 0);
      expect(desc[0].x + desc[0].w).toBeLessThanOrEqual(435);
      const gross = items.filter((t) => /18,000\.000 KGS/.test(t.str));
      expect(gross.length).toBe(1);
      expect(gross[0].x).toBeCloseTo(435.9, 0);
      expect(gross[0].y).toBeCloseTo(467.4, 0);
      const cbm = items.filter((t) => /24 CBM/.test(t.str));
      expect(cbm.length).toBe(1);
      expect(cbm[0].x).toBeCloseTo(523.1, 0);

      // Freight values stay inside the right column.
      const collect = items.filter((t) => /^FREIGHT COLLECT$/.test(t.str));
      expect(collect.length).toBe(1);
      expect(collect[0].x).toBeCloseTo(425, 0);
      expect(collect[0].y).toBeCloseTo(229.4, 0);
      const freightDest = items.filter((t) => /JEBEL\s*ALI/i.test(t.str) && t.y > 205 && t.y < 218);
      expect(freightDest.length).toBe(1);
      expect(freightDest[0].x).toBeCloseTo(425, 0);
      const issue = items.filter((t) => /CHENNAI 02-DEC-2026/.test(t.str));
      expect(issue.length).toBe(1);
      expect(issue[0].x).toBeCloseTo(391, 0);
      expect(issue[0].y).toBeCloseTo(97.5, 0);

      // Legal: left paragraph clipped inside x 22→V 295.5; right paragraph inside 298→575.
      // Nothing may cross the signature-column divider V 295.5 between H 258 and the page floor
      // (the large decorative DRAFT watermark is excluded — it is a pin background).
      const crossing = items.filter(
        (t) => t.size < 12 && t.y > 20 && t.y < 258 && t.x < 295.5 && t.x + t.w > 295.5,
      );
      expect(crossing.map((t) => t.str)).toEqual([]);
      const leftLegal = items.filter((t) => t.size < 5.8 && t.y > 20 && t.y < 254);
      expect(leftLegal.length).toBeGreaterThanOrEqual(28);
      for (const t of leftLegal) {
        expect(t.x).toBeGreaterThanOrEqual(21.5);
        expect(t.x + t.w).toBeLessThanOrEqual(295);
      }
      // Nothing from the left legal sits in the signature column (x ≥ 296, y 30→253) at legal size.
      expect(items.filter((t) => t.size < 5.8 && t.x >= 296 && t.y > 20 && t.y < 254)).toEqual([]);
      // Freight Prepaid / Signed / By / Number-of-Originals labels are free of legal overlap.
      const sigColLabels = items.filter(
        (t) =>
          t.x >= 296 &&
          /^(Number of Original BL\/Copies|Freight Prepaid \/ Collect :|Freight Destination :|Signed on behalf of the Carrier|By Authorise Signatory)$/.test(
            t.str,
          ),
      );
      expect(sigColLabels.length).toBe(5);
      const rightLegal = items.filter((t) => t.size >= 5.8 && t.size <= 6.5 && t.x >= 296 && t.y > 28 && t.y < 76);
      expect(rightLegal.length).toBeGreaterThanOrEqual(6);
      for (const t of rightLegal) {
        expect(t.x).toBeGreaterThanOrEqual(297);
        expect(t.x + t.w).toBeLessThanOrEqual(575);
      }
      expect(text).toMatch(/Bill of lading cannot be shared with any Third party/i);
      expect(text).toMatch(/other Bill of Lading shall be void/i);
      expect(text).toMatch(/Neither Carrier of the Forwarding Agent/i);
      expect(text).toMatch(/damage resulting thereof shipping instruction/i);

      // Logo: org PNG painted into the pin box @375×732 124.3×60 (never in the BL chip).
      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageIdx = ops.fnArray
        .map((fn, i) => (fn === OPS.paintImageXObject ? i : -1))
        .filter((i) => i >= 0);
      expect(imageIdx.length, 'logoUrl data-url must paint into logo slot').toBeGreaterThanOrEqual(1);
      const logoDraws = imageIdx.filter((idx) => {
        for (let j = idx - 1; j >= Math.max(0, idx - 8); j--) {
          if (ops.fnArray[j] !== OPS.transform) continue;
          const m = ops.argsArray[j] as number[];
          if (
            m[0] > 0 &&
            m[3] > 0 &&
            m[0] <= 124.3 + 0.5 &&
            m[3] <= 60 + 0.5 &&
            m[4] >= 375 - 0.5 &&
            m[4] + m[0] <= 375 + 124.3 + 0.5 &&
            m[5] >= 732 - 0.5 &&
            m[5] + m[3] <= 732 + 60 + 0.5 &&
            !(m[0] === 1 && m[3] === 1 && m[4] === 0 && m[5] === 0)
          ) {
            return true;
          }
        }
        return false;
      });
      expect(logoDraws.length, 'logo must sit in pin box 375×732 124.3×60').toBeGreaterThanOrEqual(1);
      // No full-page PNG underlay (only the org logo image may paint).
      expect(imageIdx.length).toBeLessThanOrEqual(2);

      // Vector rules: the pin's 16 strokes are all present.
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
      const hasH = (y: number, xMin: number, xMax: number) =>
        segs.some(
          (s) =>
            Math.abs(s.y1 - y) < 0.6 &&
            Math.abs(s.y2 - y) < 0.6 &&
            Math.min(s.x1, s.x2) <= xMin + 2 &&
            Math.max(s.x1, s.x2) >= xMax - 2,
        );
      const hasV = (x: number, yMin: number, yMax: number) =>
        segs.some(
          (s) =>
            Math.abs(s.x1 - x) < 0.6 &&
            Math.abs(s.x2 - x) < 0.6 &&
            Math.min(s.y1, s.y2) <= yMin + 2 &&
            Math.max(s.y1, s.y2) >= yMax - 2,
        );
      expect(FORMAT_129_PIN_LINES.length).toBe(16);
      for (const [x1, y1, x2, y2] of FORMAT_129_PIN_LINES) {
        if (Math.abs(y1 - y2) < 0.01) {
          expect(hasH(y1, Math.min(x1, x2), Math.max(x1, x2)), `missing H ${y1} ${x1}→${x2}`).toBe(true);
        } else {
          expect(hasV(x1, Math.min(y1, y2), Math.max(y1, y2)), `missing V ${x1} ${y1}→${y2}`).toBe(true);
        }
      }
      expect(hasH(809.5, 20, 575)).toBe(true);
      expect(hasH(793.5, 300, 575)).toBe(true);
      expect(hasH(577.5, 20, 575)).toBe(true);
      expect(hasV(299.5, 578, 810)).toBe(true);
      expect(hasV(295.5, 20, 258)).toBe(true);
      // Pin has NO full outer page Vs — do not invent them.
      expect(hasV(20, 30, 820), 'must not invent full outer V 20').toBe(false);
      expect(hasV(575, 30, 820), 'must not invent full outer V 575').toBe(false);

      await doc.destroy();
    },
  );

  it(
    'unbound generate keeps legal / By label with no Fresa identity, Printed By or pin issuer crumbs',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(HBL_DRAFT_FORMAT_129_CODE, {}, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const { doc, items, text } = await readPage(bytes);
      expect(text).toMatch(/Agent at Destination/i);
      expect(text).toMatch(/Signed on behalf of the Carrier/i);
      expect(text).toMatch(/Neither Carrier of the Forwarding Agent/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/406, 4TH FLOOR/i);
      expect(items.filter((t) => /^By$/.test(t.str)).length).toBe(1);
      // Even unbound, legal never crosses V 295.5.
      expect(
        items.filter(
          (t) => t.str.trim() && t.size < 12 && t.y > 20 && t.y < 258 && t.x < 295.5 && t.x + t.w > 295.5,
        ),
      ).toEqual([]);
      await doc.destroy();
    },
  );
});
