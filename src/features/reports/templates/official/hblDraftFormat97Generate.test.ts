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
  FORMAT_97_AGENTS_LABEL,
  FORMAT_97_LAW_CLIP,
  FORMAT_97_LOGO_BOX,
  FORMAT_97_RECEIVED_CLIP,
  HBL_DRAFT_FORMAT_97_CODE,
} from './hblDraftFormat97';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format97-1079',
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
  hblNo: 'HBL-F97-1079-001',
  jobNumber: 'JOB-AE-11-97-00097',
  referenceNo: 'REF/97/1079',
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
  vesselFlight: 'CMA CGM / 9807',
  pieces: '125',
  grossWeight: '18000',
  measurement: '24',
  commodity: 'VALVE MATERIALS FOR MACHINERY PARTS',
  marks: 'NIL MARKS',
  containerNo: "ABCU9877666 - 20' DC",
  sealNo: 'SL345566',
  incoterm: "FREIGHT PREPAID / ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_97 measured generate', () => {
  it('has measured face 595x842x1 and logo + Agents chrome (no Printed By / logo-cell org)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_97_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_97_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_97_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_97_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_97_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_97_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_97_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(304, 0);
    expect(chrome.company?.y).toBeCloseTo(608.5, 0);
    // Org must NOT sit in logo cell (y 632–742).
    expect(chrome.company?.y).toBeLessThan(630);
    expect(FORMAT_97_AGENTS_LABEL.y).toBeGreaterThan(chrome.company!.y);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 549)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 618)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => (l.width || 0) >= 260)).toBe(true);
  });

  it(
    'restores borders, wraps RECEIVED/LAW legal, stamps Agents/parties/BL/routing/cargo/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_97_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/BILL OF LADING/i);
      expect(text).toMatch(/NOT NEGOTIABLE UNLESS CONSIGNED/i);
      expect(text).toMatch(/Shipper/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/\bNotify\b/i);
      expect(text).toMatch(/AGENTS AT PORT OF DISCHARGE/i);
      expect(text).toMatch(/Bill\/Lading Number/i);
      expect(text).toMatch(/HBL-F97-1079-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*oliviacontentmarketing@gmail\.com/i);
      expect(text).toMatch(/LAW\s+AND\s+JURISDICTION\s+CLAUSE/i);
      expect(text).toMatch(/Courts of England/i);
      expect(text).toMatch(/RECEIVED by the Carrier/i);
      expect(text).toMatch(/Place of Receipt/i);
      expect(text).toMatch(/Port of Loading/i);
      expect(text).toMatch(/Port of Discharge/i);
      expect(text).toMatch(/CHENNAI/i);
      expect(text).toMatch(/JEBEL\s*ALI/i);
      expect(text).toMatch(/CMA CGM/i);
      expect(text).toMatch(/9807/);
      expect(text).toMatch(/STC:\s*VALVE MATERIALS/i);
      expect(text).toMatch(/FREIGHT PREPAID/i);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/SL345566/);
      expect(text).toMatch(/Excess Value Declaration/i);
      expect(text).toMatch(/Place and date of issue/i);
      expect(text).toMatch(/Signed on behalf of the Carrier/i);
      expect(text).toMatch(/(?:^|[\s])By:/);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/PLMAAJEA00081/i);
      expect(text).not.toMatch(/\bBy Zayan Logistics\b/i);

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
            fontSize: Math.abs(Number(tr[3] || tr[0] || FORMAT_97_RECEIVED_CLIP.size)),
          };
        });

      const bl = items.filter((t) => /HBL-F97-1079-001/i.test(t.str));
      expect(bl.length).toBeGreaterThanOrEqual(1);
      for (const t of bl) {
        expect(t.x).toBeGreaterThanOrEqual(440);
        expect(t.y).toBeGreaterThan(770);
      }

      // Org only in Agents band — not in logo cell (~632–742).
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 618 && t.y > 590,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(301);
        expect(t.y).toBeLessThan(619);
        expect(t.y).toBeGreaterThan(549);
      }
      const logoCellOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y >= 632 && t.y <= 742 && t.x >= 300,
      );
      expect(logoCellOrg.length).toBe(0);

      const received = items.filter(
        (t) =>
          t.y >= FORMAT_97_RECEIVED_CLIP.bottomY - 1 &&
          t.y <= FORMAT_97_RECEIVED_CLIP.topY + 1 &&
          t.x >= FORMAT_97_RECEIVED_CLIP.x - 2 &&
          /RECEIVED|Carrier|Merchant|witness|Note:/i.test(t.str),
      );
      expect(received.length).toBeGreaterThanOrEqual(2);
      for (const t of received) {
        expect(t.x + t.w).toBeLessThan(575);
        expect(t.fontSize).toBeGreaterThanOrEqual(4.5);
        expect(t.y).toBeGreaterThanOrEqual(FORMAT_97_RECEIVED_CLIP.bottomY - 0.5);
      }

      const law = items.filter(
        (t) =>
          t.y >= FORMAT_97_LAW_CLIP.bottomY - 1 &&
          t.y <= FORMAT_97_LAW_CLIP.topY + 1 &&
          t.x >= FORMAT_97_LAW_CLIP.x - 2 &&
          t.x < 300 &&
          /Contract|England|jurisdiction|Courts of England/i.test(t.str),
      );
      expect(law.length).toBeGreaterThanOrEqual(2);
      for (const t of law) {
        expect(t.x + t.w).toBeLessThan(299.5);
      }

      // Excess Value fits inside its cell (left of V 575, above H 94.5).
      expect(text).toMatch(/Excess Value Declaration/i);
      expect(text).toMatch(/on reverse side/i);
      const excess = items.filter(
        (t) =>
          /Excess Value|on reverse side|Clause 11/i.test(t.str) &&
          t.y >= 185 &&
          t.y <= 202,
      );
      expect(excess.length).toBeGreaterThanOrEqual(1);
      for (const t of excess) {
        expect(t.x).toBeGreaterThanOrEqual(300);
        expect(t.x + t.w).toBeLessThan(575);
      }

      // Place / Signed / By must sit intact in the issue band (not cut by LAW spill wipe).
      const placeLbl = items.filter((t) => /Place and date of issue/i.test(t.str));
      expect(placeLbl.length).toBeGreaterThanOrEqual(1);
      for (const t of placeLbl) {
        expect(t.x).toBeGreaterThanOrEqual(300);
        expect(t.y).toBeGreaterThan(50);
        expect(t.y).toBeLessThan(58);
      }
      const signedLbl = items.filter((t) => /Signed on behalf of the Carrier/i.test(t.str));
      expect(signedLbl.length).toBeGreaterThanOrEqual(1);
      for (const t of signedLbl) {
        expect(t.x).toBeGreaterThanOrEqual(300);
        expect(t.y).toBeGreaterThan(36);
        expect(t.y).toBeLessThan(45);
      }
      const byLbl = items.filter((t) => /^By:$/i.test(t.str.trim()));
      expect(byLbl.length).toBeGreaterThanOrEqual(1);
      for (const t of byLbl) {
        expect(t.x).toBeGreaterThanOrEqual(300);
        expect(t.y).toBeGreaterThan(22);
        expect(t.y).toBeLessThan(30);
      }
      // No pin LAW spill orphans beside Place/Signed.
      const lawSpill = items.filter(
        (t) =>
          t.x >= 310 &&
          t.x < 400 &&
          t.y >= 36 &&
          t.y <= 56 &&
          /^(the|law|herewith|shall|jurisdiction\))?$/i.test(t.str.trim()),
      );
      expect(lawSpill.map((t) => t.str)).toEqual([]);

      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'logoUrl data-url must paint into logo slot').toBeGreaterThanOrEqual(1);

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

      expect(hasH(804.5, 20, 575), 'missing top H 804.5').toBe(true);
      expect(hasH(548.5, 20, 575), 'missing routing H 548.5').toBe(true);
      expect(hasH(492.5, 20, 575), 'missing cargo header H 492.5').toBe(true);
      expect(hasH(202.5, 304, 575), 'missing Excess Value top H 202.5').toBe(true);
      expect(hasV(299.5, 492, 730), 'missing party|agent V 299.5').toBe(true);
      expect(hasV(160.5, 493, 549), 'missing routing V 160.5').toBe(true);
      // Pin HAS outer page Vs — restroke them (unlike Format-96).
      expect(hasV(20, 20, 800), 'missing outer V 20').toBe(true);
      expect(hasV(575, 20, 800), 'missing outer V 575').toBe(true);

      await doc.destroy();
    },
  );
});
