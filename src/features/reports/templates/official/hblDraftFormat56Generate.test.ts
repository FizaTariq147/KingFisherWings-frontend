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
  FORMAT_56_DELIVERY_AGENT_LABEL,
  FORMAT_56_LOGO_BOX,
  FORMAT_56_LAW_CLIP,
  FORMAT_56_RECEIVED_CLIP,
  HBL_DRAFT_FORMAT_56_CODE,
} from './hblDraftFormat56';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format56-838',
);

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
  hblNo: 'HBL-F56-838-001',
  jobNumber: 'JOB-AE-11-56-00056',
  referenceNo: 'BK/56/0838',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'EVERGREEN MARINE / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_56 measured generate', () => {
  it('has measured face 595x842 and logo + left Delivery Agent chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_56_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_56_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_56_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_56_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_56_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_56_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_56_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(23, 0);
    expect(chrome.company?.y).toBeCloseTo(82.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 55)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 90)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(34.7, 0);
    expect(FORMAT_56_DELIVERY_AGENT_LABEL.y).toBeGreaterThan(chrome.company!.y);
  });

  it(
    'restores borders, wraps legal, stamps DRAFT/Delivery Agent/parties/BL/logo without layered letterhead',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_56_CODE,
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
      expect(text).toMatch(/NOT NEGOTIABLE/i);
      expect(text).toMatch(/HBL-F56-838-001/);
      expect(text).toMatch(/BK\/56\/0838/);
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).toMatch(/Consignor\s*\/\s*Shipper/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify Party/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/By Zayan Logistics/i);
      expect(text).toMatch(/Signed as Agents of the Carrier/i);
      expect(text).toMatch(/RECEIVED by the Carrier/i);
      expect(text).toMatch(/law of\s+Singapore/i);
      expect(text).toMatch(/WITNESS whereof/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');
      expect(text).not.toMatch(/PLMAAJEA00081/i);
      expect(text).not.toMatch(/7th\s*Sea/i);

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

      // Org must not crowd the title / BL chip band.
      const titleCrowd = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y > 780,
      );
      expect(titleCrowd.length).toBe(0);

      // No under-logo issuer layering in the logo cell.
      const logoCellOrg = items.filter(
        (t) =>
          /Zayan Logistics|QuickParcel|ops@zayan/i.test(t.str) &&
          t.x >= 310 &&
          t.y >= 620 &&
          t.y <= 750,
      );
      expect(logoCellOrg.length).toBe(0);

      // Delivery Agent org left of V 298.5.
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 90 && t.y > 70,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeLessThan(200);
      }

      const blItems = items.filter((t) => /HBL-F56-838-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(400);
        expect(t.y).toBeGreaterThan(760);
      }

      const draft = items.filter((t) => /^DRAFT$/i.test(t.str.trim()));
      expect(draft.length).toBeGreaterThanOrEqual(1);
      for (const t of draft) {
        expect(t.x).toBeGreaterThan(400);
        expect(t.y).toBeGreaterThan(540);
        expect(t.y).toBeLessThan(570);
      }

      const received = items.filter(
        (t) =>
          /RECEIVED|apparent good order|Merchant agreed/i.test(t.str) &&
          t.x >= FORMAT_56_RECEIVED_CLIP.x - 2,
      );
      expect(received.length).toBeGreaterThanOrEqual(2);
      for (const t of received) {
        expect(t.y).toBeGreaterThanOrEqual(FORMAT_56_RECEIVED_CLIP.bottomY - 2);
        expect(t.y).toBeLessThanOrEqual(FORMAT_56_RECEIVED_CLIP.topY + 2);
        expect(t.x + t.w).toBeLessThanOrEqual(575);
      }

      const law = items.filter(
        (t) =>
          /law of\s+Singapore|Courts of Singapore|governed by the law/i.test(t.str) &&
          t.x <= FORMAT_56_LAW_CLIP.x + FORMAT_56_LAW_CLIP.maxWidth,
      );
      expect(law.length).toBeGreaterThanOrEqual(1);
      for (const t of law) {
        expect(t.x).toBeLessThan(290);
        expect(t.y).toBeGreaterThanOrEqual(FORMAT_56_LAW_CLIP.bottomY - 2);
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

      expect(hasRule(624, 19.8, 575.3) || hasRule(624, 20, 575), 'missing logo floor H 624').toBe(
        true,
      );
      expect(hasRule(541.5, 20, 575), 'missing routing floor H 541.5').toBe(true);
      expect(hasRule(220, 20, 575), 'missing cargo/note floor H 220').toBe(true);
      expect(hasRule(20, 19.8, 575.3) || hasRule(20, 20, 575), 'missing outer floor H 20').toBe(
        true,
      );
      expect(hasRule(300.5, 486, 792), 'missing party|logo V 300.5').toBe(true);

      await doc.destroy();
    },
  );
});
