import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_138_LETTERHEAD_FLOOR,
  FORMAT_138_LOGO_BOX,
  FORMAT_138_PIN_LINES,
  HBL_DRAFT_FORMAT_138_CODE,
  isFormat138PinDemoGlyph,
} from './hblDraftFormat138';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hbl-format138-1321');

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
  hblNo: 'HBL-F138-1321-001',
  jobNumber: 'JOB-AE-11-138-00138',
  referenceNo: 'REF/138/1321',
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
  executedOn: '02-DEC-2026',
  printedBy: 'ops@zayan.example',
};

type TextItem = { str: string; x: number; y: number; w: number; size: number };

async function readPage(bytes: Uint8Array, pageNo: number) {
  // pdfjs transfers the buffer to its worker — hand it a copy so a re-read still works.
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

describe('HBL_DRAFT_REPORT_FORMAT_138 measured generate', () => {
  it('has measured face 595x842x2 (page 2 empty) and normalized org chrome (logo mid-right, org under logo, no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_138_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);
    expect(face!.pages).toHaveLength(2);
    expect(face!.pages[1].texts).toHaveLength(0);
    expect((face!.pages[1] as { lines?: unknown[] }).lines || []).toHaveLength(0);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_138_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_138_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(359, 0);
    expect(chrome.logo!.y).toBeCloseTo(672, 0);
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_138_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_138_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(151, 0);
    expect(chrome.logo!.height).toBeCloseTo(73, 0);
    // Company below AGENTE DESPACHANTE label (@662.5), under the logo (y 650 < logo y 672).
    expect(chrome.company?.x).toBeCloseTo(359, 0);
    expect(chrome.company?.y).toBeCloseTo(650, 1);
    expect(chrome.company!.y).toBeLessThan(chrome.logo!.y);
    expect(chrome.addressLines.map((l) => Math.round(l.y))).toEqual([639, 628, 617]);
    expect(chrome.addressLines.every((l) => l.x === 359)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y >= FORMAT_138_LETTERHEAD_FLOOR)).toBe(true);
    expect(chrome.companyWipes?.length).toBe(4);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.issuerAddressLines).toEqual([]);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.barcode).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.printedDateValue).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(FORMAT_138_PIN_LINES).toHaveLength(15);

    // Pin demo glyph predicate: always drops demo values, never matches static labels.
    const demo: Array<[number, number, number, string]> = [
      [23, 798.5, 8, '4G LOGISTICS INDIA PVT LTD'],
      [23, 787.7, 8, '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM'],
      [23, 777, 8, 'CHENNAI TAMILNADU INDIA600084 EMAIL: ram@fresatechnologies.com'],
      [488, 811.3, 10, 'PLMAAJEA00081'],
      [23, 725.5, 8, 'AL NASER TRADING COMPANY LLC'],
      [23, 714.7, 8, 'POST BOX : 12356 30 AL MAKTHOOM BUILDING NEAR MUBARAK'],
      [23, 704, 8, 'CENTRE ROUND ABOUT AL NABHA SHARJAH SHARJAH UAE'],
      [23, 650.5, 8, 'AL NASER TRADING COMPANY LLC'],
      [23, 639.7, 8, '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE ROUND ABOUT'],
      [23, 629, 8, 'AL NABHA SHARJAH SHARJAH UAE'],
      [164, 571.5, 8, 'CHENNAI (EX MADRAS), INDIA'],
      [300, 571.5, 8, 'null'],
      [22, 546.5, 7, 'JEBEL ALI, UNITED ARAB EMIRATES'],
      [24, 507.4, 8, 'NIL MARKS'],
      [164, 507.4, 8, '125 PACKAGES'],
      [164, 496.7, 8, 'STC: VALVE MATERIALS FOR MACHINERY PARTS'],
      [164, 475.3, 8, 'FREIGHT PREPAID'],
      [164, 464.6, 8, "ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT"],
      [430.9, 507.4, 8, '18,000.000 KGS'],
      [514.3, 507.4, 8, '24.000 CBM'],
      [23, 187.4, 8, 'Consol Number: CEXP190150'],
      [303, 173.4, 8, 'FCL'],
      [23, 167.4, 8, 'FREIGHT PREPAID'],
      [23, 87.5, 8, 'FRESA DEMO DUBAI UAE LLC'],
      [23, 76.7, 8, 'DUBAI UAE'],
      [23, 66, 8, 'TEL: 04-2339876 EMAIL: user@fresademocompany.com'],
      [24, 24.4, 8, 'CHENNAI (EX MADRAS), INDIA'],
    ];
    for (const [x, y, s, t] of demo) {
      expect(isFormat138PinDemoGlyph(x, y, s, t), `${x},${y} ${t}`).toBe(true);
    }
    const labels: Array<[number, number, number, string]> = [
      [23, 812.5, 8, 'SHIPPER'],
      [303, 809.2, 12, 'CARTA PORTE'],
      [23, 737.5, 8, 'CONSIGNEE'],
      [23, 662.5, 8, 'NOTIFY'],
      [302, 662.5, 8, 'AGENTE DESPACHANTE'],
      [22, 585.5, 8, 'Place of Receipt'],
      [164, 585.5, 8, 'Port of Loading'],
      [302, 583.5, 8, 'DATOS DEL TRANPORTISTA'],
      [22, 558.5, 8, 'Port of Discharge'],
      [164, 558.5, 8, 'Place of Delivery'],
      [22, 531.5, 8, 'MARKS AND NUMBERS'],
      [187.7, 531.5, 8, 'NUMBER AND KIND OF PACKAGES/DESCRIPTION OF'],
      [275.1, 520.7, 8, 'GOODS'],
      [429, 531.5, 8, 'GROSS WEIGHT'],
      [504.4, 531.5, 8, 'MEASUREMENT'],
      [24, 202.5, 7, 'SHIPPED ON BOARD'],
      [303, 186.4, 8, 'TYPE OF SERVICES'],
      [303, 159.4, 8, 'FREIGHT AND CHARGES'],
      [23, 101.5, 8, 'DELIVERY AGENT'],
      [303, 57.5, 8, 'AS CARRIER'],
      [24, 37.5, 8, 'PLACE(S) OF ACCEPTANCE'],
      [161, 37.5, 8, 'PLACE OF DELIVERY'],
    ];
    for (const [x, y, s, t] of labels) {
      expect(isFormat138PinDemoGlyph(x, y, s, t), `${x},${y} ${t}`).toBe(false);
    }
  });

  it(
    'LIVE Zayan: restores rules, keeps labels, replaces demo/Fresa values, org under logo AND in Delivery Agent, DATOS blank, page 2 blank',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(HBL_DRAFT_FORMAT_138_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(2000);
      expect(generated!.blob.size).toBeLessThan(4000_000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const { doc, page, items, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(2);
      const vp = page.getViewport({ scale: 1 });
      expect(Math.round(vp.width)).toBe(595);
      expect(Math.round(vp.height)).toBe(842);

      // Face labels kept.
      expect(text).toMatch(/CARTA PORTE/);
      expect(text).toMatch(/SHIPPER/);
      expect(text).toMatch(/CONSIGNEE/);
      expect(text).toMatch(/NOTIFY/);
      expect(text).toMatch(/AGENTE DESPACHANTE/);
      expect(text).toMatch(/DATOS DEL TRANPORTISTA/);
      expect(text).toMatch(/Place of Receipt/);
      expect(text).toMatch(/Port of Loading/);
      expect(text).toMatch(/Port of Discharge/);
      expect(text).toMatch(/Place of Delivery/);
      expect(text).toMatch(/MARKS AND NUMBERS/);
      expect(text).toMatch(/GROSS WEIGHT/);
      expect(text).toMatch(/MEASUREMENT/);
      expect(text).toMatch(/SHIPPED ON BOARD/);
      expect(text).toMatch(/TYPE OF SERVICES/);
      expect(text).toMatch(/FREIGHT AND CHARGES/);
      expect(text).toMatch(/DELIVERY AGENT/);
      expect(text).toMatch(/AS CARRIER/);
      expect(text).toMatch(/PLACE\(S\) OF ACCEPTANCE/);
      expect(text).toMatch(/PLACE OF DELIVERY/);

      // Live data.
      expect(text).toMatch(/HBL-F138-1321-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/CHENNAI, INDIA/);
      expect(text).toMatch(/JEBEL ALI, UAE/);
      expect(text).toMatch(/125 PACKAGES/);
      expect(text).toMatch(/STC: VALVE MATERIALS FOR MACHINERY PARTS/);
      expect(text).toMatch(/18,000\.000 KGS/);
      expect(text).toMatch(/24\.000 CBM/);
      expect(text).toMatch(/FREIGHT PREPAID/);
      expect(text).toMatch(/Consol Number:\s*JOB-AE-11-138-00138/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/QuickParcel hub/i);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*ops@zayan\.example/i);

      // Never Fresa / demo / invented identity.
      expect(text).not.toMatch(/Printed By/i);
      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/PLMAAJEA/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/USER@/i);
      expect(text).not.toMatch(/ALL DESTINATION CHARGES/i);
      expect(text).not.toMatch(/MAKTHOOM/i);
      expect(text).not.toMatch(/04-2339876/);
      expect(text).not.toMatch(/CEXP190150/);
      expect(text).not.toMatch(/EX MADRAS/i);
      expect(text.toLowerCase()).not.toContain('fresa');

      // Labels at the pin position.
      expect(at(items, /^CARTA PORTE$/, 303, 809.2)).toBe(true);
      expect(at(items, /^SHIPPER$/, 23, 812.5)).toBe(true);
      expect(at(items, /^CONSIGNEE$/, 23, 737.5)).toBe(true);
      expect(at(items, /^NOTIFY$/, 23, 662.5)).toBe(true);
      expect(at(items, /^AGENTE DESPACHANTE$/, 302, 662.5)).toBe(true);
      expect(at(items, /^Place of Receipt$/, 22, 585.5)).toBe(true);
      expect(at(items, /^Port of Loading$/, 164, 585.5)).toBe(true);
      expect(at(items, /^DATOS DEL TRANPORTISTA$/, 302, 583.5)).toBe(true);
      expect(at(items, /^Port of Discharge$/, 22, 558.5)).toBe(true);
      expect(at(items, /^Place of Delivery$/, 164, 558.5)).toBe(true);
      expect(at(items, /^MARKS AND NUMBERS$/, 22, 531.5)).toBe(true);
      expect(at(items, /^SHIPPED ON BOARD$/, 24, 202.5)).toBe(true);
      expect(at(items, /^TYPE OF SERVICES$/, 303, 186.4)).toBe(true);
      expect(at(items, /^FREIGHT AND CHARGES$/, 303, 159.4)).toBe(true);
      expect(at(items, /^DELIVERY AGENT$/, 23, 101.5)).toBe(true);
      expect(at(items, /^AS CARRIER$/, 303, 57.5)).toBe(true);
      expect(at(items, /^PLACE\(S\) OF ACCEPTANCE$/, 24, 37.5)).toBe(true);
      expect(at(items, /^PLACE OF DELIVERY$/, 161, 37.5)).toBe(true);

      // BL value at the pin position, stamped once.
      const bl = items.filter((t) => /HBL-F138-1321-001/.test(t.str));
      expect(bl).toHaveLength(1);
      expect(bl[0].x).toBeCloseTo(488, 0);
      expect(bl[0].y).toBeCloseTo(811.3, 0);

      // Parties inside their cells.
      expect(at(items, /Live Shipper LLC/, 23, 798.5)).toBe(true);
      expect(at(items, /Live Consignee LLC/, 23, 725.5)).toBe(true);
      expect(at(items, /Live Notify LLC/, 23, 650.5)).toBe(true);

      // Routing: Port of Loading / Discharge live; Place of Receipt / Delivery (top) are empty on the
      // pin but populate from the upstream placeOfReceipt / placeOfDelivery (pol / pod) fallbacks.
      expect(at(items, /^CHENNAI, INDIA$/, 164, 571.5)).toBe(true);
      expect(at(items, /^JEBEL ALI, UAE$/, 22, 546.5)).toBe(true);
      expect(at(items, /^CHENNAI, INDIA$/, 22, 571.5)).toBe(true);
      expect(at(items, /^JEBEL ALI, UAE$/, 164, 546.5)).toBe(true);
      // Nothing but live routing values in the two routing rows (no pin CHENNAI (EX MADRAS)).
      expect(items.filter((t) => t.x < 298 && t.y > 568 && t.y < 575 && t.str.trim())).toHaveLength(2);
      expect(items.filter((t) => t.x < 298 && t.y > 543 && t.y < 550 && t.str.trim())).toHaveLength(2);

      // DATOS DEL TRANPORTISTA value cell is blank — never the literal "null".
      expect(items.filter((t) => t.x >= 298 && t.y > 567.5 && t.y < 580)).toHaveLength(0);
      expect(text).not.toMatch(/\bnull\b/i);

      // Cargo row.
      expect(at(items, /^NIL MARKS$/, 24, 507.4)).toBe(true);
      expect(at(items, /^125 PACKAGES$/, 164, 507.4)).toBe(true);
      expect(at(items, /^18,000\.000 KGS$/, 430.9, 507.4)).toBe(true);
      expect(at(items, /^24\.000 CBM$/, 514.3, 507.4)).toBe(true);
      expect(at(items, /^STC: VALVE MATERIALS FOR MACHINERY PARTS$/, 164, 496.7)).toBe(true);
      expect(at(items, /^FREIGHT PREPAID$/, 164, 475.3)).toBe(true);

      // Consol / TYPE / terms / places.
      expect(at(items, /^Consol Number: JOB-AE-11-138-00138$/, 23, 187.4)).toBe(true);
      expect(at(items, /^FCL$/, 303, 173.4)).toBe(true);
      expect(at(items, /^FREIGHT PREPAID$/, 23, 167.4)).toBe(true);
      expect(at(items, /^CHENNAI, INDIA$/, 24, 24.4)).toBe(true);
      expect(at(items, /^JEBEL ALI, UAE$/, 161, 24.4)).toBe(true);

      // Org under the logo: company @359,650 then hub / TEL / EMAIL @639 / 628 / 617.
      const letterhead = items.filter(
        (t) => t.x >= 301 && t.y >= 600 && t.y <= 655 && !/AGENTE DESPACHANTE/i.test(t.str),
      );
      const underLogo = letterhead.filter((t) => /^Zayan Logistics$/i.test(t.str));
      expect(underLogo).toHaveLength(1);
      expect(underLogo[0].x).toBeCloseTo(359, 0);
      expect(underLogo[0].y).toBeCloseTo(650, 0);
      const hub = letterhead.find((t) => /QuickParcel hub/i.test(t.str));
      const tel = letterhead.find((t) => /^TEL:\s*\+971541266616/i.test(t.str));
      const email = letterhead.find((t) => /^EMAIL:\s*ops@zayan\.example/i.test(t.str));
      expect(hub && tel && email).toBeTruthy();
      expect(hub!.y).toBeCloseTo(639, 0);
      expect(tel!.y).toBeCloseTo(628, 0);
      expect(email!.y).toBeCloseTo(617, 0);
      for (const t of [underLogo[0], hub!, tel!, email!]) {
        expect(t.x).toBeCloseTo(359, 0);
        expect(t.x + t.w).toBeLessThanOrEqual(576);
      }
      expect(letterhead).toHaveLength(4);

      // Org also in the DELIVERY AGENT block (org destination contact, never Fresa Dubai).
      const agent = items.filter((t) => t.x < 298 && t.y >= 60 && t.y <= 95);
      expect(agent).toHaveLength(3);
      expect(at(agent, /^Zayan Logistics$/, 23, 87.5)).toBe(true);
      expect(at(agent, /QuickParcel hub/i, 23, 76.7)).toBe(true);
      expect(at(agent, /^TEL:\s*\+971541266616 EMAIL:\s*ops@zayan\.example$/i, 23, 66)).toBe(true);

      // Org logo paints into the logo slot; pin Fresa image is not copied.
      const { ops, OPS, hasH, hasV } = await readSegments(page);
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'logoUrl data-url must paint into logo slot').toBe(1);

      // Pin rules restored.
      expect(hasH(746.5, 40, 570), 'missing party/logo band top H 746.5').toBe(true);
      expect(hasH(671.5, 40, 570), 'missing notify/agent top H 671.5').toBe(true);
      expect(hasH(593.5, 40, 570), 'missing routing top H 593.5').toBe(true);
      expect(hasH(540.5, 40, 570), 'missing cargo top H 540.5').toBe(true);
      expect(hasH(197.5, 40, 570), 'missing cargo floor H 197.5').toBe(true);
      expect(hasV(299.5, 600, 740), 'missing party | agent divider V 299.5').toBe(true);
      expect(hasV(160.5, 545, 590), 'missing routing divider V 160.5').toBe(true);

      // Page 2 stays blank: no text, no image, no invented content.
      const p2 = await readPage(bytes, 2);
      expect(p2.items).toHaveLength(0);
      const p2seg = await readSegments(p2.page);
      expect(p2seg.ops.fnArray.filter((fn) => fn === p2seg.OPS.paintImageXObject).length).toBe(0);
      expect(p2.text).toBe('');
      const vp2 = p2.page.getViewport({ scale: 1 });
      expect(Math.round(vp2.width)).toBe(595);
      expect(Math.round(vp2.height)).toBe(842);
      await p2.doc.destroy();

      await doc.destroy();
    },
  );

  it(
    'unbound preview never leaks Fresa demo party / BL / cargo values, Consol Number, Delivery Agent stack or null',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_138_CODE,
        { entityBound: false, companyName: 'Zayan Logistics' },
        { purpose: 'preview' },
      );
      // Vector-only 2-page face (no raster underlay) — small but non-empty.
      expect(generated?.blob.size).toBeGreaterThan(1000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const { doc, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(2);
      expect(text).toMatch(/CARTA PORTE/);
      expect(text).toMatch(/AGENTE DESPACHANTE/);
      expect(text).toMatch(/DATOS DEL TRANPORTISTA/);
      expect(text).toMatch(/DELIVERY AGENT/);
      expect(text).toMatch(/AS CARRIER/);
      expect(text).not.toMatch(/Printed By/i);
      expect(text).not.toMatch(
        /4G LOGISTICS|AL NASER|PLMAAJEA|FRESA DEMO|USER@|CEXP190150|Consol Number|MAKTHOOM|CMA CGM|JEBEL ALI|CHENNAI \(EX|VALVE MATERIALS|ALL DESTINATION|04-2339876|\bnull\b/i,
      );
      expect(text.toLowerCase()).not.toContain('fresa');
      await doc.destroy();
    },
  );
});
