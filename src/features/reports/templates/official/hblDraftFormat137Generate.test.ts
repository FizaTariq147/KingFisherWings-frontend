import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_137_LETTERHEAD_FLOOR,
  FORMAT_137_LOGO_BOX,
  FORMAT_137_PIN_LINES,
  HBL_DRAFT_FORMAT_137_CODE,
  isFormat137ByLabelGlyph,
  isFormat137FreightCollectHeader,
  isFormat137LegalGlyph,
  isFormat137PinDemoGlyph,
} from './hblDraftFormat137';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format137-1317',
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
  hblNo: 'HBL-F137-1317-001',
  jobNumber: 'JOB-AE-11-137-00137',
  referenceNo: 'REF/137/1317',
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

describe('HBL_DRAFT_REPORT_FORMAT_137 measured generate', () => {
  it('has measured face 595x842x1 and normalized org chrome (logo top-left, org in FOR DELIVERY cell, signatureBy, no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_137_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_137_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_137_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(31, 0);
    expect(chrome.logo!.y).toBeCloseTo(767, 0);
    expect(chrome.logo!.width).toBeCloseTo(93, 0);
    expect(chrome.logo!.height).toBeCloseTo(45, 0);
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_137_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_137_LOGO_BOX.y, 0);
    // Company in the FOR DELIVERY cell (right of V 300.5), not under the logo.
    expect(chrome.company?.x).toBeCloseTo(302, 0);
    expect(chrome.company?.y).toBeCloseTo(574.5, 1);
    expect(chrome.company!.x).toBeGreaterThan(301);
    expect(chrome.addressLines.map((l) => Math.round(l.y))).toEqual([565, 556]);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y >= FORMAT_137_LETTERHEAD_FLOOR)).toBe(true);
    // No TRANSSHIPMENT PORT label slot @511.5.
    expect(chrome.addressLines.some((l) => Math.abs(l.y - 511.5) < 1)).toBe(false);
    expect(chrome.companyWipes?.length).toBe(3);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.issuerAddressLines).toEqual([]);
    expect(chrome.signatureBy).toBeTruthy();
    expect(chrome.signatureBy!.x).toBeCloseTo(382, 0);
    expect(chrome.signatureBy!.y).toBeCloseTo(28, 0);
    expect(chrome.signatureBy!.size).toBe(5);
    expect(chrome.barcode).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.printedDateValue).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(FORMAT_137_PIN_LINES).toHaveLength(26);

    // Pin demo glyph predicate: always drops demo values, never matches static labels / legals.
    const demo: Array<[number, number, number, string]> = [
      [24, 738.5, 7, '4G LOGISTICS INDIA PVT LTD'],
      [24, 729.1, 7, '10 DBS CENTRE'],
      [24, 719.8, 7, 'TAMILNADU INDIA600084 EMAIL: RAM@FRESATECHNOLOGIES.COM'],
      [302, 735.7, 7, 'PLMAAJEA00081'],
      [450, 735.7, 7, 'B/EXP/19/0254'],
      [24, 653.5, 7, 'AL NASER TRADING COMPANY LLC'],
      [24, 634.8, 7, 'ROUND ABOUT AL NABHA'],
      [302, 603.5, 7, 'CHENNAI (EX MADRAS), INDIA'],
      [24, 575.5, 7, 'AL NASER TRADING COMPANY LLC'],
      [24, 556.8, 7, 'ROUND ABOUT AL NABHA'],
      [302, 574.5, 7, 'FRESA DEMO DUBAI UAE LLC'],
      [302, 565.1, 7, 'DUBAI UAE'],
      [302, 555.8, 7, 'TEL: 04-2339876 EMAIL: USER@FRESADEMOCOMPANY.COM'],
      [166, 499.5, 7, 'CHENNAI (EX MADRAS), INDIA'],
      [25, 472.5, 7, 'CMA CGM/9887'],
      [166, 472.5, 7, 'CHENNAI (EX MADRAS), INDIA'],
      [302, 472.5, 7, 'FCL'],
      [25, 445.5, 7, 'JEBEL ALI, UNITED ARAB EMIRATES'],
      [166, 445.5, 7, 'JEBEL ALI, UNITED ARAB EMIRATES'],
      [302, 445.5, 7, '0 (ZERO)'],
      [26, 409.5, 7, 'NIL MARKS'],
      [26, 400.1, 7, "ABCU9877666 / 20' DC /"],
      [26, 390.8, 7, 'SL345566 / 125 PACKAGES /'],
      [26, 381.4, 7, '18000.000 K / 24.000 CBM'],
      [140, 409.5, 7, '125 PACKAGES'],
      [228, 409.5, 7, 'STC: VALVE MATERIALS FOR MACHINERY PARTS'],
      [228, 390.8, 7, 'FREIGHT PREPAID'],
      [228, 381.4, 7, "ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT"],
      [442, 409.5, 7, '18000.000 KGS'],
      [511, 409.5, 7, '24.000 CBM'],
      [382, 28, 5, 'FRESA DEMO INDIA PVT LTD'],
      [538.5, 41.5, 7, '28-JAN-19'],
      [363, 150.7, 7, 'PREPAID'],
    ];
    for (const [x, y, s, t] of demo) {
      expect(isFormat137PinDemoGlyph(x, y, s, t), `${x},${y} ${t}`).toBe(true);
    }
    const labels: Array<[number, number, number, string]> = [
      [215.3, 783.9, 9, 'COMBINED TRANSPORT BILL OF LADING'],
      [287.9, 766, 10, 'DRAFT'],
      [24, 750.5, 7, 'SHIPPER/EXPORTER (COMPLETE NAME AND ADDRESS)'],
      [302, 748.2, 7, 'BILL OF LADING NO.'],
      [450, 748.2, 7, 'BOOKING NO.'],
      [302, 721.5, 7, 'EXPORT REFERENCES'],
      [24, 665.5, 7, 'CONSIGNEE (NOT NEGOTIABLE UNLESS CONSIGNED TO ORDER)'],
      [302, 665.5, 7, 'FORWARDING AGENT, F.M.C. NO'],
      [302, 616.5, 7, 'POINT AND COUNTRY OF ORIGIN OF GOODS'],
      [24, 587.5, 7, 'NOTIFY PARTY (COMPLETE NAME AND ADDRESS)'],
      [302, 587.5, 7, 'FOR DELIVERY PLEASE APPLY TO'],
      [25, 511.5, 7, 'PRE-CARRIAGE BY*'],
      [166, 512, 6.5, 'PLACE OF RECEIPT BY PRE-CARRIER*'],
      [302, 511.5, 7, 'TRANSSHIPMENT PORT'],
      [25, 485.6, 6, 'EXPORT CARRIER (VESSEL/VOY/FLAG)'],
      [166, 484.5, 7, 'PORT OF LOADING'],
      [302, 484.5, 7, 'LOADING PIER/TERMINAL'],
      [25, 457.5, 7, 'PORT OF DISCHARGE'],
      [166, 458.6, 6, 'PLACE OF DELIVERY BY ON CARRIER*'],
      [302, 459.5, 7, 'NUMBER OF ORIGINALS'],
      [220.6, 431.8, 8, 'PARTICULARS FURNISHED BY SHIPPER'],
      [25, 421.5, 7, 'MARKS & NOS/CONTAINER'],
      [140, 422.6, 6, 'NO. OF PKGS'],
      [227, 421.5, 7, 'DESCRIPTION OF PACKAGES AND GOODS'],
      [449.4, 422.6, 6, 'GROSS WEIGHT'],
      [516.7, 422.6, 6, 'MEASUREMENT'],
      [363, 27.7, 7, 'BY'],
      [363, 52.7, 7, 'DATED'],
      [363, 40.7, 7, 'AT'],
      [471, 40.7, 7, 'ON'],
      [363.7, 73.6, 6, 'TOTAL PREPAID'],
      [468.7, 73.6, 6, 'TOTAL'],
      [43, 165.5, 7, 'FREIGHT AND CHARGES'],
      [395.6, 165.5, 7, 'PREPAID'],
      [499.9, 165.5, 7, 'COLLECT'],
      [35, 195.1, 6, 'SHIPPERS DECLARED VALUE $'],
      [35, 187.1, 6, 'SUBJECT TO EXTRA FREIGHT AS PER TARIFF AND CLAUSE 8 (3) OF THIS B/L'],
      [254.8, 208.2, 7, 'Page 1'],
      [283.9, 208.2, 7, 'of 1'],
      [209, 219.7, 10, 'For notification purpose'],
      [36, 75.7, 4, 'RECEIVED by Carrier, so far as can be reasonably ascertained'],
      [36, 22.1, 4, 'of Bills of Lading stated above'],
      [350, 197.6, 4, 'These items are controlled by the U.S. Government'],
      [350, 176.2, 4, 'without first obtaining approval from the U.S. government'],
    ];
    for (const [x, y, s, t] of labels) {
      expect(isFormat137PinDemoGlyph(x, y, s, t), `${x},${y} ${t}`).toBe(false);
    }
    expect(isFormat137ByLabelGlyph(363, 27.7, 'BY')).toBe(true);
    expect(isFormat137ByLabelGlyph(382, 28, 'FRESA DEMO INDIA PVT LTD')).toBe(false);
    expect(isFormat137FreightCollectHeader(499.9, 165.5, 'COLLECT')).toBe(true);
    expect(isFormat137LegalGlyph(36, 75.7, 4)).toBe(true);
    expect(isFormat137LegalGlyph(350, 197.6, 4)).toBe(true);
    expect(isFormat137LegalGlyph(24, 750.5, 7)).toBe(false);
  });

  it(
    'LIVE Zayan: restores rules, keeps title + DRAFT + labels + legals, replaces demo/Fresa values, org in FOR DELIVERY + BY line, 1 page',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_137_CODE,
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

      // Face labels + black title + DRAFT kept.
      expect(text).toMatch(/COMBINED TRANSPORT BILL OF LADING/);
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/SHIPPER\/EXPORTER/);
      expect(text).toMatch(/BILL OF LADING NO/);
      expect(text).toMatch(/BOOKING NO/);
      expect(text).toMatch(/EXPORT REFERENCES/);
      expect(text).toMatch(/CONSIGNEE/);
      expect(text).toMatch(/FORWARDING AGENT/);
      expect(text).toMatch(/POINT AND COUNTRY OF ORIGIN/);
      expect(text).toMatch(/NOTIFY PARTY/);
      expect(text).toMatch(/FOR DELIVERY PLEASE APPLY TO/);
      expect(text).toMatch(/TRANSSHIPMENT PORT/);
      expect(text).toMatch(/NUMBER OF ORIGINALS/);
      expect(text).toMatch(/PARTICULARS FURNISHED BY SHIPPER/);
      expect(text).toMatch(/FREIGHT AND CHARGES/);
      expect(text).toMatch(/COLLECT/);
      expect(text).toMatch(/SHIPPERS DECLARED VALUE/);
      expect(text).toMatch(/For notification purpose/);
      expect(text).toMatch(/Page 1/);
      expect(text).toMatch(/These items are controlled by the U\.S\. Government/);
      expect(text).toMatch(/RECEIVED by Carrier/);
      expect(text).toMatch(/DATED/);

      // Live data.
      expect(text).toMatch(/HBL-F137-1317-001/);
      expect(text).toMatch(/REF\/137\/1317/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/CHENNAI, INDIA/);
      expect(text).toMatch(/JEBEL ALI, UAE/);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/SL345566/);
      expect(text).toMatch(/125 PACKAGES/);
      expect(text).toMatch(/STC: VALVE MATERIALS FOR MACHINERY PARTS/);
      expect(text).toMatch(/18000\.000 KGS/);
      expect(text).toMatch(/24\.000 CBM/);
      expect(text).toMatch(/FREIGHT PREPAID/);
      expect(text).toMatch(/3 \(THREE\)/);
      expect(text).toMatch(/02-DEC-2026/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/QuickParcel hub/i);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*ops@zayan\.example/i);

      // Never Fresa / demo / invented identity.
      expect(text).not.toMatch(/Printed By/i);
      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/PLMAAJEA/i);
      expect(text).not.toMatch(/B\/EXP\/19/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/USER@/i);
      expect(text).not.toMatch(/28-JAN-19/i);
      expect(text).not.toMatch(/ALL DESTINATION CHARGES/i);
      expect(text).not.toMatch(/MAKTHOOM/i);
      expect(text).not.toMatch(/04-2339876/);
      expect(text.toLowerCase()).not.toContain('fresa');

      // Title + DRAFT stay at the pin position.
      const title = items.find((t) => /^COMBINED TRANSPORT BILL OF LADING$/.test(t.str));
      expect(title).toBeTruthy();
      expect(title!.x).toBeCloseTo(215.3, 0);
      expect(title!.y).toBeCloseTo(783.9, 0);
      expect(at(items, /^DRAFT$/, 287.9, 766)).toBe(true);
      // Labels at the pin position.
      expect(at(items, /^BILL OF LADING NO\.$/, 302, 748.2)).toBe(true);
      expect(at(items, /^BOOKING NO\.$/, 450, 748.2)).toBe(true);
      expect(at(items, /^EXPORT REFERENCES$/, 302, 721.5)).toBe(true);
      expect(at(items, /^FORWARDING AGENT, F\.M\.C\. NO$/, 302, 665.5)).toBe(true);
      expect(at(items, /^POINT AND COUNTRY OF ORIGIN OF GOODS$/, 302, 616.5)).toBe(true);
      expect(at(items, /^FOR DELIVERY PLEASE APPLY TO$/, 302, 587.5)).toBe(true);
      expect(at(items, /^TRANSSHIPMENT PORT$/, 302, 511.5)).toBe(true);
      expect(at(items, /^NUMBER OF ORIGINALS$/, 302, 459.5)).toBe(true);
      expect(at(items, /^BY$/, 363, 27.7)).toBe(true);
      expect(at(items, /^DATED$/, 363, 52.7)).toBe(true);
      expect(at(items, /^For notification purpose$/, 209, 219.7)).toBe(true);

      // BL + Booking values next to their labels.
      const bl = items.filter((t) => /HBL-F137-1317-001/.test(t.str));
      expect(bl).toHaveLength(1);
      expect(bl[0].x).toBeCloseTo(302, 0);
      expect(bl[0].y).toBeCloseTo(735.7, 0);
      const ref = items.filter((t) => /REF\/137\/1317/.test(t.str));
      expect(ref).toHaveLength(1);
      expect(ref[0].x).toBeCloseTo(450, 0);
      expect(ref[0].y).toBeCloseTo(735.7, 0);

      // Parties inside their cells.
      expect(at(items, /Live Shipper LLC/, 24, 738.5)).toBe(true);
      expect(at(items, /Live Consignee LLC/, 24, 653.5)).toBe(true);
      expect(at(items, /Live Notify LLC/, 24, 575.5)).toBe(true);

      // Origin + routing rows.
      expect(at(items, /^CHENNAI, INDIA$/, 302, 603.5)).toBe(true);
      expect(at(items, /^CHENNAI, INDIA$/, 166, 499.5)).toBe(true);
      expect(at(items, /CMA CGM/, 25, 472.5)).toBe(true);
      expect(at(items, /^CHENNAI, INDIA$/, 166, 472.5)).toBe(true);
      expect(at(items, /^FCL$/, 302, 472.5)).toBe(true);
      expect(at(items, /^JEBEL ALI, UAE$/, 25, 445.5)).toBe(true);
      expect(at(items, /^JEBEL ALI, UAE$/, 166, 445.5)).toBe(true);
      expect(at(items, /^3 \(THREE\)$/, 302, 445.5)).toBe(true);

      // Cargo.
      expect(at(items, /^NIL MARKS$/, 26, 409.5)).toBe(true);
      expect(at(items, /^125 PACKAGES$/, 140, 409.5)).toBe(true);
      expect(at(items, /^STC: VALVE MATERIALS FOR MACHINERY PARTS$/, 228, 409.5)).toBe(true);
      expect(at(items, /^18000\.000 KGS$/, 442, 409.5)).toBe(true);
      expect(at(items, /^24\.000 CBM$/, 511, 409.5)).toBe(true);
      expect(at(items, /^ABCU9877666 \/ 20' DC \/$/, 26, 400.1)).toBe(true);
      expect(at(items, /^SL345566 \/ 125 PACKAGES \/$/, 26, 390.8)).toBe(true);
      expect(at(items, /^18000\.000 KGS \/ 24\.000 CBM$/, 26, 381.4)).toBe(true);
      expect(at(items, /^FREIGHT PREPAID$/, 228, 390.8)).toBe(true);

      // Issue place + date.
      expect(at(items, /^CHENNAI$/, 380, 41.5)).toBe(true);
      const on = items.find((t) => /^02-DEC-2026$/.test(t.str));
      expect(on).toBeTruthy();
      expect(on!.y).toBeCloseTo(41.5, 0);
      expect(on!.x + on!.w).toBeLessThanOrEqual(572);

      // Org in FOR DELIVERY cell: company @302,574.5, hub @565, TEL+EMAIL @556 — one stamp each.
      const delivery = items.filter(
        (t) => t.x >= 301 && t.y > 520.5 && t.y < 584 && !/FOR DELIVERY PLEASE/i.test(t.str),
      );
      const org = delivery.filter((t) => /^Zayan Logistics$/i.test(t.str));
      expect(org).toHaveLength(1);
      expect(org[0].x).toBeCloseTo(302, 0);
      expect(org[0].y).toBeCloseTo(574.5, 0);
      const hub = delivery.find((t) => /QuickParcel hub/i.test(t.str));
      const contact = delivery.find((t) => /TEL:\s*\+971/i.test(t.str));
      expect(hub && contact).toBeTruthy();
      expect(hub!.y).toBeCloseTo(565, 0);
      expect(contact!.y).toBeCloseTo(556, 0);
      expect(contact!.str).toMatch(/EMAIL:\s*ops@zayan\.example/i);
      for (const t of [org[0], hub!, contact!]) {
        expect(t.x).toBeGreaterThanOrEqual(301);
        expect(t.x + t.w).toBeLessThanOrEqual(573);
      }
      // Letterhead stays above the routing top H 520.5.
      expect(contact!.y).toBeGreaterThan(FORMAT_137_LETTERHEAD_FLOOR);
      expect(delivery).toHaveLength(3);

      // BY line: org name ONLY right of the BY label, one stamp @382,28 size 5, no For/By prefix.
      const byLine = items.filter((t) => t.x > 375 && t.y > 24 && t.y < 33);
      expect(byLine).toHaveLength(1);
      expect(byLine[0].str).toBe('Zayan Logistics');
      expect(byLine[0].x).toBeCloseTo(382, 0);
      expect(byLine[0].y).toBeCloseTo(28, 0);
      expect(byLine[0].size).toBeCloseTo(5, 0);
      expect(items.filter((t) => /^For\b/i.test(t.str) && t.y < 40)).toHaveLength(0);

      // RECEIVED legal + US export control kept: only the pin glyphs.
      const received = items.filter((t) => t.x < 360 && t.y <= 80 && t.size <= 4.5);
      expect(received.length).toBeGreaterThanOrEqual(10);
      const control = items.filter((t) => t.x >= 350 && t.y >= 175 && t.y <= 200 && t.size <= 4.5);
      expect(control.length).toBeGreaterThanOrEqual(5);

      // Org logo paints into the logo slot (the pin Fresa image is replaced).
      const { ops, OPS, hasH, hasV } = await readSegments(page);
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'logoUrl data-url must paint into logo slot').toBe(1);

      // Legal lines are NOT truncated (pin runs are ~190 glyphs at 4pt).
      expect(text).toMatch(/Where the Bill is negotiable \(To Order \/ of\)/);
      expect(text).toMatch(/shall be void\./);
      expect(text).toMatch(/without first obtaining approval from the U\.S\. government/);

      // "For notification purpose" is painted pin red (209,8,4); title stays black.
      const redFill = ops.fnArray.some((fn, i) => {
        if (fn !== OPS.setFillRGBColor) return false;
        const nums = Array.from((ops.argsArray[i] || []) as ArrayLike<number>).map(Number);
        return (
          nums.length >= 3 &&
          Math.abs(nums[0] - 209) < 2 &&
          Math.abs(nums[1] - 8) < 2 &&
          Math.abs(nums[2] - 4) < 2
        );
      });
      expect(redFill, 'For notification purpose must be pin red').toBe(true);

      // Pin rules restored.
      expect(hasH(757.5, 40, 570), 'missing shipper floor H 757.5').toBe(true);
      expect(hasH(674.5, 40, 570), 'missing consignee top H 674.5').toBe(true);
      expect(hasH(596.5, 40, 570), 'missing notify top H 596.5').toBe(true);
      expect(hasH(520.5, 40, 570), 'missing routing top H 520.5').toBe(true);
      expect(hasH(493.5, 40, 570), 'missing routing mid H 493.5').toBe(true);
      expect(hasH(466.5, 40, 570), 'missing routing mid H 466.5').toBe(true);
      expect(hasH(441, 40, 570), 'missing cargo top H 441').toBe(true);
      expect(hasH(429, 40, 570), 'missing cargo header H 429').toBe(true);
      expect(hasH(731.5, 310, 570), 'missing B/L floor H 731.5').toBe(true);
      expect(hasH(36.5, 380, 465), 'missing AT underline').toBe(true);
      expect(hasV(300.5, 450, 750), 'missing party | agent divider V 300.5').toBe(true);
      expect(hasV(446.5, 735, 755), 'missing B/L | Booking divider V 446.5').toBe(true);
      expect(hasV(163.5, 450, 515), 'missing routing divider V 163.5').toBe(true);

      await doc.destroy();
    },
  );

  it(
    'unbound preview never leaks Fresa letterhead, demo party / B/L / cargo values or the Fresa destination stack',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_137_CODE,
        { entityBound: false, companyName: 'Zayan Logistics' },
        { purpose: 'preview' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const { doc, text } = await readPage(bytes, 1);
      expect(doc.numPages).toBe(1);
      expect(text).toMatch(/COMBINED TRANSPORT BILL OF LADING/);
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/FOR DELIVERY PLEASE APPLY TO/);
      expect(text).toMatch(/RECEIVED by Carrier/);
      expect(text).not.toMatch(/Printed By/i);
      expect(text).not.toMatch(
        /4G LOGISTICS|AL NASER|PLMAAJEA|B\/EXP\/19|FRESA DEMO|USER@|28-JAN-19|ABCU9877666|SL345566|MAKTHOOM|CMA CGM|JEBEL ALI|CHENNAI \(EX|VALVE MATERIALS|ALL DESTINATION|04-2339876/i,
      );
      expect(text.toLowerCase()).not.toContain('fresa');
      await doc.destroy();
    },
  );
});
