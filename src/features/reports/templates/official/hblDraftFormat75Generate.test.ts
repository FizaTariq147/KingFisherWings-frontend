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
  FORMAT_75_DESTINATION_AGENT_LABEL,
  FORMAT_75_LEGAL_CLIP,
  FORMAT_75_LOGO_BOX,
  HBL_DRAFT_FORMAT_75_CODE,
} from './hblDraftFormat75';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format75-962',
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
  shipperLines: ['Live Shipper LLC', 'Chennai, India'],
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali, UAE'],
  notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
  hblNo: 'HBL-F75-962-001',
  jobNumber: 'JOB-AE-11-75-00075',
  referenceNo: 'REF/75/0962',
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  measurement: '24',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  containerNo: "ABCU9877666 - 20' DC",
  sealNo: 'SL345566',
  incoterm: 'FREIGHT PREPAID / ALL DESTINATION CHARGES ARE CONSIGNEE\'S ACCOUNT',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_75 measured generate', () => {
  it('has measured face 595x842 and logo + DESTINATION AGENT chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_75_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_75_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_75_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_75_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_75_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_75_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_75_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.signatureBy?.x).toBeCloseTo(303, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(33.6, 0);
    expect(chrome.company?.x).toBeCloseTo(302, 0);
    expect(chrome.company?.y).toBeCloseTo(624.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 595)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 633)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(FORMAT_75_DESTINATION_AGENT_LABEL.y).toBeGreaterThan(chrome.company!.y);
  });

  it(
    'restores borders, wraps RECEIVED legal, stamps BL/Ref/parties/Destination Agent/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_75_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      expect(generated!.blob.size).toBeLessThan(4000_000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(2);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/Bill of lading/i);
      expect(text).toMatch(/SHIPPERS REFERENCE/i);
      expect(text).toMatch(/B\/L-NO/i);
      expect(text).toMatch(/SHIPPER/i);
      expect(text).toMatch(/CONSIGNEE OR ORDER/i);
      expect(text).toMatch(/NOTIFY ADDRESS\/PARTY/i);
      expect(text).toMatch(/DESTINATION AGENT/i);
      expect(text).toMatch(/HBL-F75-962-001/);
      expect(text).toMatch(/REF\/75\/0962/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/QuickParcel hub/i);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/NIL MARKS/i);
      expect(text).toMatch(/125\s*PACKAGES/i);
      expect(text).toMatch(/STC:\s*VALVE MATERIALS/i);
      expect(text).toMatch(/18,?000(\.\d+)?\s*KGS/i);
      expect(text).toMatch(/24(\.\d+)?\s*CBM/i);
      expect(text).toMatch(/ABCU9877666/i);
      expect(text).toMatch(/FREIGHT PREPAID/i);
      expect(text).toMatch(/RECEIVED by the Carrier/i);
      expect(text).toMatch(/as carrier/i);
      expect(text).toMatch(/CHENNAI/i);
      expect(text).toMatch(/JEBEL\s*ALI/i);
      expect(text).toMatch(/PLACE AND DATE OF ISSUE/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/PLMAAJEA00081/i);

      type TextItem = { str: string; x: number; y: number; w: number };
      const items: TextItem[] = content.items
        .filter((item) => 'str' in item && item.str)
        .map((item) => {
          const tr = (item as { transform: number[] }).transform;
          return {
            str: String((item as { str: string }).str),
            x: Number(tr[4]),
            y: Number(tr[5]),
            w: Number((item as { width?: number }).width || 0),
          };
        });

      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 635 && t.y > 610,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(301);
        expect(t.y).toBeLessThan(635);
      }
      const agentHub = items.filter(
        (t) => /QuickParcel hub/i.test(t.str) && t.x >= 301 && t.y < 620 && t.y > 600,
      );
      expect(agentHub.length).toBeGreaterThanOrEqual(1);
      expect(agentHub[0].y).toBeGreaterThan(608);
      const agentTel = items.filter(
        (t) => /TEL:\s*\+971/i.test(t.str) && t.x >= 301 && t.y < 610 && t.y > 590,
      );
      expect(agentTel.length).toBeGreaterThanOrEqual(1);
      expect(agentTel[0].y).toBeLessThan(agentHub[0].y);

      const marksItems = items.filter((t) => /NIL MARKS/i.test(t.str));
      expect(marksItems.length).toBeGreaterThanOrEqual(1);
      for (const t of marksItems) {
        expect(t.x).toBeLessThan(200);
        expect(t.y).toBeGreaterThan(450);
        expect(t.y).toBeLessThan(470);
      }

      const blItems = items.filter((t) => /HBL-F75-962-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(435);
        expect(t.y).toBeGreaterThan(760);
      }

      const refItems = items.filter((t) => /REF\/75\/0962/i.test(t.str));
      expect(refItems.length).toBeGreaterThanOrEqual(1);
      for (const t of refItems) {
        expect(t.x).toBeGreaterThanOrEqual(300);
        expect(t.x).toBeLessThan(435);
        expect(t.y).toBeGreaterThan(760);
      }

      const legal = items.filter(
        (t) =>
          t.y >= FORMAT_75_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_75_LEGAL_CLIP.topY + 1 &&
          t.x >= FORMAT_75_LEGAL_CLIP.x - 2 &&
          /RECEIVED by the Carrier|APPLICABLE TARIFF|surrendered|IN WITNESS/i.test(
            t.str,
          ),
      );
      expect(legal.length).toBeGreaterThanOrEqual(2);
      const legalYs = [...new Set(legal.map((t) => Math.round(t.y * 10) / 10))].sort(
        (a, b) => b - a,
      );
      for (let i = 0; i < legalYs.length - 1; i++) {
        expect(legalYs[i] - legalYs[i + 1]).toBeGreaterThanOrEqual(
          FORMAT_75_LEGAL_CLIP.size,
        );
      }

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

      expect(hasH(801.5, 20, 575), 'missing title H 801.5').toBe(true);
      expect(hasH(645.5, 20, 575), 'missing Notify floor H 645.5').toBe(true);
      expect(hasH(574.5, 20, 299), 'missing left Notify floor H 574.5').toBe(true);
      expect(hasV(299.5, 490, 801), 'missing party|agent V 299.5').toBe(true);
      expect(hasV(437.5, 771, 801), 'missing BL chip V 437.5').toBe(true);

      await doc.destroy();
    },
  );

  it(
    'prints each container once when marks only echo container nos (no mid-word port stubs)',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_75_CODE,
        {
          ...LIVE,
          pol: 'CHENNAI (EX MADRAS), INDIA — LONG PORT OF LOADING NAME',
          pod: 'JEBEL ALI, UNITED ARAB EMIRATES — LONG DISCHARGE',
          vesselFlight: 'CMA CGM JACQUES SAADE / 9887W',
          marks: 'CUD89304, FCIU828705, FCIU828705',
          containerNo: 'CUD89304, FCIU828705',
          sealNo: '',
          commodity: 'VALVE MATERIALS FOR INDUSTRIAL MACHINERY PARTS',
        },
        { purpose: 'generate' },
      );
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');
      expect(text).toMatch(/CUD89304/);
      expect(text).toMatch(/FCIU828705/);
      expect(text.match(/CUD89304/g)?.length).toBe(1);
      expect(text.match(/FCIU828705/g)?.length).toBe(1);
      expect(text).not.toMatch(/CUD89304,\s*FCIU828705/);
      expect(text).toMatch(/CHENNAI/);
      expect(text).toMatch(/JEBEL\s*ALI/);
      expect(text).toMatch(/CMA\s*CGM/);
      expect(text).not.toMatch(/\bCHENNA\b(?!I)/);
      await doc.destroy();
    },
  );
});
