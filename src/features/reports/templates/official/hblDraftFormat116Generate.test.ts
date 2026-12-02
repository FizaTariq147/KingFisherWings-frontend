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
  FORMAT_116_DELIVERY_AGENT_LABEL,
  FORMAT_116_LEGAL_CLIP,
  FORMAT_116_LOGO_BOX,
  HBL_DRAFT_FORMAT_116_CODE,
} from './hblDraftFormat116';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format116-1198',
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
  hblNo: 'HBL-F116-1198-001',
  jobNumber: 'JOB-AE-11-116-00116',
  referenceNo: 'REF/116/1198',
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
  incoterm: "FREIGHT PREPAID / ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_116 measured generate', () => {
  it('has measured face 595x842x2 and Delivery Agent chrome only (no logo / Printed By / title org)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_116_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_116_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_116_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(FORMAT_116_LOGO_BOX).toBeNull();
    expect(chrome.logo).toBeNull();
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(304, 0);
    expect(chrome.company?.y).toBeCloseTo(555.5, 0);
    // Org must NOT sit in title letterhead band (y≥760).
    expect(chrome.company?.y).toBeLessThan(700);
    expect(FORMAT_116_DELIVERY_AGENT_LABEL.y).toBeGreaterThan(chrome.company!.y);
    expect(chrome.signatureBy?.x).toBeCloseTo(444.4, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(91.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 521)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 565)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => (l.width || 0) >= 250)).toBe(true);
  });

  it(
    'restores borders, wraps legal, stamps Delivery Agent/parties/MTD/routing/cargo (no title org)',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_116_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(2);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/MULTIMODAL\s+TRANSPORT\s+DOCUMENT/i);
      expect(text).toMatch(/Consignor/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify/i);
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).toMatch(/HBL-F116-1198-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/For\s+Zayan Logistics/i);
      expect(text).toMatch(/Authorised Signatory/i);
      expect(text).toMatch(/Place of Receipt/i);
      expect(text).toMatch(/Port of Loading/i);
      expect(text).toMatch(/Port of Discharge/i);
      expect(text).toMatch(/CHENNAI/i);
      expect(text).toMatch(/JEBEL\s*ALI/i);
      expect(text).toMatch(/CMA CGM/i);
      expect(text).toMatch(/9807/);
      expect(text).toMatch(/VALVE MATERIALS/i);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/NIL MARKS/i);
      expect(text).toMatch(/125/);
      expect(text).toMatch(/SL945566/);
      expect(text).toMatch(/QuickParcel/i);
      expect(text).toMatch(/\+971541266616/);
      expect(text).toMatch(/oliviacontentmarketing@gmail\.com/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/NSAJED85630124277/i);
      expect(text).not.toMatch(/INMAA-CHENNAI/i);
      expect(text).not.toMatch(/CAP SAN JUAN/i);
      expect(text).not.toMatch(/GENERAL CARGO/i);
      expect(text).not.toMatch(/TTNU0712894/i);
      expect(text).not.toMatch(/MTO\/DGS\/1544/i);
      expect(text).not.toMatch(/support@fresatechnologies/i);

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
            fontSize: Math.abs(Number(tr[3] || tr[0] || FORMAT_116_LEGAL_CLIP.size)),
          };
        });

      const bl = items.filter((t) => /HBL-F116-1198-001/i.test(t.str));
      expect(bl.length).toBeGreaterThanOrEqual(1);
      for (const t of bl) {
        expect(t.x).toBeGreaterThanOrEqual(420);
        expect(t.y).toBeGreaterThan(780);
      }

      // Org in Delivery Agent band — not in title letterhead (~780–820).
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y >= 520 && t.y <= 565 && t.x >= 300,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      const titleOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y >= 760 && t.y <= 820,
      );
      expect(titleOrg.length).toBe(0);
      // No phone/hub invented into Registration letterhead band.
      const letterheadPhone = items.filter(
        (t) => /\+971541266616|QuickParcel/i.test(t.str) && t.y >= 640 && t.y <= 720,
      );
      expect(letterheadPhone.length).toBe(0);

      const sigOrg = items.filter(
        (t) => /Zayan Logistics|For\s+Zayan/i.test(t.str) && t.y >= 80 && t.y <= 105,
      );
      expect(sigOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of sigOrg) {
        expect(t.x).toBeGreaterThanOrEqual(400);
      }

      const law = items.filter(
        (t) =>
          t.y >= FORMAT_116_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_116_LEGAL_CLIP.topY + 1 &&
          t.x >= FORMAT_116_LEGAL_CLIP.x - 2 &&
          t.x < 575 &&
          /Taken in charge|must be surrendered|In witness|assumes responsibility/i.test(
            t.str,
          ),
      );
      expect(law.length).toBeGreaterThanOrEqual(2);
      for (const t of law) {
        expect(t.x + t.w).toBeLessThan(575);
        expect(t.y).toBeGreaterThan(FORMAT_116_LEGAL_CLIP.bottomY - 2);
      }

      const authorised = items.filter((t) => /Authorised Signatory/i.test(t.str));
      expect(authorised.length).toBeGreaterThanOrEqual(1);
      for (const t of authorised) {
        expect(t.x).toBeGreaterThan(450);
        expect(t.y).toBeLessThan(35);
      }

      const agentLabel = items.filter((t) => /^Delivery Agent$/i.test(t.str));
      expect(agentLabel.length).toBeGreaterThanOrEqual(1);
      for (const t of agentLabel) {
        expect(t.x).toBeGreaterThanOrEqual(290);
        expect(t.y).toBeGreaterThan(560);
        expect(t.y).toBeLessThan(575);
      }

      const notify = items.filter((t) => /Live Notify LLC/i.test(t.str));
      expect(notify.length).toBeGreaterThanOrEqual(1);
      for (const t of notify) {
        expect(t.x).toBeLessThan(300);
        expect(t.y).toBeGreaterThan(580);
        expect(t.y).toBeLessThan(650);
      }

      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');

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

      expect(hasH(804.5, 20, 575), 'missing outer H 804.5').toBe(true);
      expect(hasH(730.5, 20, 299), 'missing party H 730.5').toBe(true);
      expect(hasH(576.5, 20, 575), 'missing routing H 576.5').toBe(true);
      expect(hasH(492.5, 20, 575), 'missing cargo header top H 492.5').toBe(true);
      expect(hasH(134, 20, 575), 'missing freight H 134').toBe(true);
      expect(hasV(299.5, 493, 700), 'missing party|legal V 299.5').toBe(true);
      // Pin HAS outer page Vs — restore them.
      expect(hasV(20, 20, 800), 'missing outer V 20').toBe(true);
      expect(hasV(575, 20, 800), 'missing outer V 575').toBe(true);

      await doc.destroy();
    },
  );
});
