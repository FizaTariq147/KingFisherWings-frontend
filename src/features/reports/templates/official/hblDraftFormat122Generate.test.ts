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
  FORMAT_122_AGENT_DETAILS_BAR,
  FORMAT_122_AGENT_DETAILS_LABEL,
  FORMAT_122_LEGAL_CLIP,
  FORMAT_122_LOGO_BOX,
  HBL_DRAFT_FORMAT_122_CODE,
} from './hblDraftFormat122';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format122-1221',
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
  hblNo: 'HBL-F122-1221-001',
  jobNumber: 'JOB-AE-11-122-00122',
  referenceNo: 'REF/122/1221',
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
  placeOfDelivery: 'JEBEL ALI, UNITED ARAB EMIRATES',
  vesselFlight: 'CMA CGM / 9807',
  pieces: '125',
  grossWeight: '18000',
  measurement: '24',
  commodity: 'VALVE MATERIALS FOR MACHINERY PARTS',
  marks: 'NIL MARKS',
  containerNo: "ABCU9877666 - 20' DC",
  sealNo: 'SL945566',
  numberOfBls: '3',
  incoterm: "FREIGHT PREPAID / ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_122 measured generate', () => {
  it('has measured face 595x842x3 and logo + AGENT DETAILS chrome (no Printed By invent)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_122_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(3);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_122_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_122_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_122_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_122_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_122_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_122_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(320, 0);
    expect(chrome.company?.y).toBeCloseTo(710, 0);
    expect(chrome.company?.y).toBeLessThan(FORMAT_122_LOGO_BOX.y);
    expect(FORMAT_122_AGENT_DETAILS_LABEL.y).toBeLessThan(chrome.company!.y);
    // Contact stack stays below AGENT DETAILS chip (bar floor ~686).
    expect(FORMAT_122_AGENT_DETAILS_BAR.y).toBeGreaterThanOrEqual(686);
    for (const line of chrome.addressLines || []) {
      expect(line.y).toBeLessThan(FORMAT_122_AGENT_DETAILS_BAR.y);
      expect(line.x).toBeGreaterThanOrEqual(301);
    }
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 560)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 688)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });

  it(
    'restores borders, wraps legal, stamps letterhead/parties/BL/routing/cargo/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_122_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBeGreaterThanOrEqual(2);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/BILL OF LADING/i);
      expect(text).toMatch(/AGENT DETAILS/i);
      // Routing labels intact (not clipped by value wipes).
      expect(text).toMatch(/\bVessel\b/);
      expect(text).toMatch(/\bVoyage\b/);
      expect(text).toMatch(/Pre-carriage by/);
      expect(text).toMatch(/Pier or Port of Receipt/);
      expect(text).toMatch(/Port of Loading/);
      expect(text).toMatch(/Port of Discharge/);
      expect(text).toMatch(/Place of Delivery/);
      expect(text).toMatch(/Country of Origin/);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/9807/);
      expect(text).toMatch(/HBL-F122-1221-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*oliviacontentmarketing@gmail\.com/i);
      expect(text).toMatch(/Authorised Signatory/i);
      expect(text).toMatch(/Received by the carrier/i);
      expect(text).toMatch(/CHENNAI/i);
      expect(text).toMatch(/JEBEL\s*ALI,\s*UNITED\s*ARAB\s*EMIRATES/i);
      expect(text).toMatch(/CMA CGM/i);
      expect(text).toMatch(/VALVE MATERIALS/i);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/20'\s*DC/i);
      expect(text).toMatch(/SEAL:\s*SL945566/i);
      expect(text).toMatch(/NIL MARKS/i);
      expect(text).toMatch(/18,?000\.000\s*KGS/i);
      expect(text).toMatch(/\b24\b/);
      expect(text).toMatch(/3\s*\(\s*THREE\s*\)/i);
      expect(text).toMatch(/125\s*PACKAGES/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/NSAJED/i);
      expect(text).not.toMatch(/CAP SAN JUAN/i);
      expect(text).not.toMatch(/GENERAL CARGO/i);
      expect(text).not.toMatch(/TTNU0712894/i);
      expect(text).not.toMatch(/PROMISE SHIPPING/i);
      expect(text).not.toMatch(/NHAVA/i);
      expect(text).not.toMatch(/JEDDAH/i);
      // Incoterm must not leak into Mode; Originals must be numberOfBls not pieces.
      expect(text).not.toMatch(/\bPREPAID\b/);
      expect(text).not.toMatch(/125\s*\(\s*THREE\s*\)/i);

      type TextItem = { str: string; x: number; y: number; w: number; fontSize: number };
      const items: TextItem[] = content.items
        .filter((item) => 'str' in item && item.str)
        .map((item) => {
          const tr = (item as { transform: number[] }).transform;
          return {
            str: String((item as { str: string }).str),
            x: Number(tr[4]),
            y: Number(tr[5]),
            w: Number((item as { width?: number }).width || 0),
            fontSize: Math.abs(Number(tr[3] || tr[0] || FORMAT_122_LEGAL_CLIP.size)),
          };
        });

      const bl = items.filter((t) => /HBL-F122-1221-001/i.test(t.str));
      expect(bl.length).toBe(1);
      for (const t of bl) {
        expect(t.x).toBeGreaterThanOrEqual(290);
        expect(t.y).toBeGreaterThan(750);
        expect(t.y).toBeLessThan(780);
      }

      const letterheadOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y >= 690 && t.y <= 730 && t.x >= 300,
      );
      // Single company stamp at letterhead slot — no applyBranding + post-logo double.
      expect(letterheadOrg.length).toBe(1);
      expect(letterheadOrg[0].x).toBeCloseTo(320, 0);
      expect(letterheadOrg[0].y).toBeCloseTo(710, 0);
      const allZayan = items.filter((t) => /Zayan Logistics/i.test(t.str));
      expect(allZayan.length).toBe(1);

      const agentLabel = items.filter((t) => /^AGENT DETAILS$/i.test(t.str));
      expect(agentLabel.length).toBe(1);
      expect(agentLabel[0].x).toBeCloseTo(310, 0);
      expect(agentLabel[0].y).toBeCloseTo(688, 0);
      // Hub/TEL/EMAIL under AGENT chip — never overlapping the blue bar.
      const hub = items.filter((t) => /QuickParcel hub/i.test(t.str));
      expect(hub.length).toBeGreaterThanOrEqual(1);
      for (const t of hub) {
        expect(t.y).toBeLessThan(FORMAT_122_AGENT_DETAILS_BAR.y);
        expect(t.x).toBeGreaterThanOrEqual(301);
      }

      const notify = items.filter((t) => /Live Notify LLC/i.test(t.str));
      expect(notify.length).toBeGreaterThanOrEqual(1);
      for (const t of notify) {
        expect(t.x).toBeLessThan(300);
        expect(t.y).toBeGreaterThan(575);
        expect(t.y).toBeLessThan(645);
      }

      const shipper = items.filter((t) => /Live Shipper LLC/i.test(t.str));
      expect(shipper.length).toBeGreaterThanOrEqual(1);
      for (const t of shipper) {
        expect(t.x).toBeLessThan(300);
        expect(t.y).toBeGreaterThanOrEqual(740);
        expect(t.y).toBeLessThanOrEqual(785);
      }

      const consignee = items.filter((t) => /Live Consignee LLC/i.test(t.str));
      expect(consignee.length).toBeGreaterThanOrEqual(1);
      for (const t of consignee) {
        expect(t.x).toBeLessThan(300);
        expect(t.y).toBeGreaterThanOrEqual(648);
        expect(t.y).toBeLessThanOrEqual(710);
      }

      const placeDelivery = items.filter(
        (t) =>
          /UNITED\s*ARAB\s*EMIRATES/i.test(t.str) &&
          t.y > 500 &&
          t.y < 525 &&
          t.x >= 280 &&
          t.x < 420,
      );
      expect(placeDelivery.length).toBeGreaterThanOrEqual(1);

      // Routing labels sit above value wipe ceilings.
      const vesselLabel = items.find((t) => /^Vessel$/i.test(t.str));
      expect(vesselLabel?.y).toBeGreaterThanOrEqual(550);
      const polLabel = items.find((t) => /^Port of Loading$/i.test(t.str));
      expect(polLabel?.y).toBeGreaterThanOrEqual(523);

      const gwItems = items.filter(
        (t) => /18,?000\.000\s*KGS/i.test(t.str) && t.y > 440 && t.y < 465 && t.x >= 400,
      );
      expect(gwItems.length).toBeGreaterThanOrEqual(1);

      const originalsAt = items.filter(
        (t) => /3\s*\(\s*THREE\s*\)/i.test(t.str) && t.y > 750 && t.y < 780 && t.x >= 450,
      );
      expect(originalsAt.length).toBeGreaterThanOrEqual(1);

      const law = items.filter(
        (t) =>
          t.y >= FORMAT_122_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_122_LEGAL_CLIP.topY + 1 &&
          t.x >= FORMAT_122_LEGAL_CLIP.x - 2 &&
          t.x < 575 &&
          /Received by the carrier|Bill of Lading|accomplished/i.test(t.str),
      );
      expect(law.length).toBeGreaterThanOrEqual(2);
      for (const t of law) {
        expect(t.x + t.w).toBeLessThan(575);
        expect(t.y).toBeGreaterThan(FORMAT_122_LEGAL_CLIP.bottomY - 2);
      }

      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      // Vector page-1 — logo only (no form_background PNG).
      expect(imageOps, 'logoUrl must paint; no form PNG underlay').toBe(1);

      type Seg = { x1: number; y1: number; x2: number; y2: number };
      const segs: Seg[] = [];
      for (let i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.constructPath) continue;
        const c = ops.argsArray[i]?.[1];
        if (!Array.isArray(c) || c.length < 4) continue;
        for (let j = 0; j + 3 < c.length; j += 2) {
          const x1 = +c[j];
          const y1 = +c[j + 1];
          const x2 = +c[j + 2];
          const y2 = +c[j + 3];
          if ([x1, y1, x2, y2].some((n) => Number.isNaN(n))) continue;
          segs.push({ x1, y1, x2, y2 });
        }
      }
      const hasOuterV = segs.some(
        (s) =>
          Math.abs(s.x1 - s.x2) < 0.8 &&
          Math.abs(s.x1 - 20) < 2 &&
          Math.max(s.y1, s.y2) - Math.min(s.y1, s.y2) > 100,
      );
      expect(hasOuterV, 'pin HAS outer V 20').toBe(true);
      const hasCargoH = segs.some(
        (s) =>
          Math.abs(s.y1 - s.y2) < 0.8 &&
          Math.abs(s.y1 - 505) < 3 &&
          Math.max(s.x1, s.x2) - Math.min(s.x1, s.x2) > 200,
      );
      expect(hasCargoH, 'cargo header top H ~505').toBe(true);

      // Page-2 ANNEXURE table filled (headers + live container row).
      const page2 = await doc.getPage(2);
      const content2 = await page2.getTextContent();
      const text2 = content2.items.map((i) => ('str' in i ? i.str : '')).join(' ');
      expect(text2).toMatch(/ANNEXURE FOR BL NO\s*:/i);
      expect(text2).toMatch(/HBL-F122-1221-001/);
      expect(text2).toMatch(/CONTAINER/i);
      expect(text2).toMatch(/SEAL NO/i);
      expect(text2).toMatch(/ABCU9877666/);
      expect(text2).toMatch(/SL945566/);
      expect(text2).toMatch(/125\s*PACKAGES/i);
      expect(text2).toMatch(/18,?000\.000/);
      expect(text2).not.toMatch(/TTNU0712894/i);

      await doc.destroy();
    },
  );
});
