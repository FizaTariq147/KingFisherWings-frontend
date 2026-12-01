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
  FORMAT_48_BOTTOM_LEGAL_CLIP,
  FORMAT_48_LOGO_BOX,
  FORMAT_48_RECEIVED_CLIP,
  FORMAT_48_TARIFF_CLIP,
  HBL_DRAFT_FORMAT_48_CODE,
} from './hblDraftFormat48';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format48-786',
);

/** 1×1 PNG — proves logo slot paints when logoUrl is present. */
const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const LIVE = {
  entityBound: true,
  companyName: 'Zayan Logistics',
  companyAddress: 'QuickParcel hub, Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@zayan.example',
  logoUrl: TINY_PNG,
  shipperLines: ['Live Shipper LLC', 'Chennai, India'],
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali, UAE'],
  notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
  hblNo: 'HBL-F48-786-001',
  jobNumber: 'JOB-AE-11-48-00048',
  referenceNo: 'BK/48/0786',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_48 measured generate', () => {
  it('has measured face 595x842 and logo + left Delivery Agent chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_48_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_48_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_48_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_48_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_48_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_48_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_48_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(23, 0);
    expect(chrome.company?.y).toBeCloseTo(169.4, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 140)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 180)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(107.5, 0);
  });

  it(
    'restores borders, wraps RECEIVED/tariff/bottom legal, stamps DRAFT/parties/BL/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_48_CODE,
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

      expect(text).toMatch(/\bDRAFT\b/);
      expect(text).toMatch(/COMBINED TRANSPORT BILL OF LADING/i);
      expect(text).toMatch(/HBL-F48-786-001/);
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).toMatch(/Shipper/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify Party/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/RECEIVED on board/i);
      expect(text).toMatch(/ALL DESTINATION CHARGES/i);
      expect(text).toMatch(/carriage by sea/i);
      expect(text).toMatch(/For,\s*Zayan Logistics/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/Printed Date\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');
      expect(text).not.toMatch(/sales@fresa\.io/i);
      expect(text).not.toMatch(/4G\s*LOGISTICS/i);
      expect(text).not.toMatch(/AL NASER/i);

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

      // Delivery Agent org LEFT of V 200.5.
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 180 && t.y > 140,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeLessThan(200);
      }

      // BL value in chip.
      const blItems = items.filter((t) => /HBL-F48-786-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(440);
        expect(t.y).toBeGreaterThan(780);
      }

      // RECEIVED stays in upper mid-right clip.
      const received = items.filter(
        (t) =>
          t.y >= FORMAT_48_RECEIVED_CLIP.bottomY - 1 &&
          t.y <= FORMAT_48_RECEIVED_CLIP.topY + 1 &&
          /RECEIVED|enumerated|witness|surrendered|delivery order/i.test(t.str),
      );
      expect(received.length).toBeGreaterThanOrEqual(2);
      for (const t of received) {
        expect(t.x).toBeGreaterThanOrEqual(FORMAT_48_RECEIVED_CLIP.x - 1);
        expect(t.x + t.w).toBeLessThanOrEqual(575);
        expect(t.y).toBeGreaterThan(576.5);
      }

      // Tariff stays in next mid-right cell (below H 576.5).
      const tariff = items.filter(
        (t) =>
          t.y >= FORMAT_48_TARIFF_CLIP.bottomY - 1 &&
          t.y <= FORMAT_48_TARIFF_CLIP.topY + 1 &&
          /ALL DESTINATION|TARIFF|CONSIGNEE|EMPTY CONTAINER|THE BL/i.test(t.str),
      );
      expect(tariff.length).toBeGreaterThanOrEqual(2);
      for (const t of tariff) {
        expect(t.x).toBeGreaterThanOrEqual(FORMAT_48_TARIFF_CLIP.x - 1);
        expect(t.x + t.w).toBeLessThanOrEqual(575);
        expect(t.y).toBeLessThan(576.5);
        expect(t.y).toBeGreaterThan(463.5);
      }

      // Bottom carriage disclaimer stays above outer floor.
      const bottomLegal = items.filter(
        (t) =>
          t.y >= FORMAT_48_BOTTOM_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_48_BOTTOM_LEGAL_CLIP.topY + 1 &&
          /carriage by sea|reponsible|damage|Mis-information/i.test(t.str),
      );
      expect(bottomLegal.length).toBeGreaterThanOrEqual(2);
      for (const t of bottomLegal) {
        expect(t.y).toBeLessThan(101.5);
        expect(t.y).toBeGreaterThan(32);
      }

      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'logoUrl data-url must paint into logo slot').toBeGreaterThanOrEqual(1);

      const paths: number[][] = [];
      for (let i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.constructPath) continue;
        const args = ops.argsArray[i] as [number[], number[], number[]?];
        if (Array.isArray(args?.[1]) && args[1].length >= 4) paths.push(args[1]);
      }
      const hasRule = (a: number, b: number, c: number) =>
        paths.some((coords) => coords.includes(a) && coords.includes(b) && coords.includes(c));

      expect(hasRule(804.5, 20, 575), 'missing title floor H 804.5').toBe(true);
      expect(hasRule(650.5, 20, 575), 'missing logo/party floor H 650.5').toBe(true);
      expect(hasRule(576.5, 20, 575), 'missing routing floor H 576.5').toBe(true);
      expect(hasRule(192, 20, 575), 'missing freight top H 192').toBe(true);
      expect(hasRule(101.5, 20, 575), 'missing signature floor H 101.5').toBe(true);
      expect(hasRule(300.5, 464, 805), 'missing party|logo V 300.5').toBe(true);

      await doc.destroy();
    },
  );
});
