import { hasRule as drawsRule } from '../../catalogue/__tests__/hasRule';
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
  FORMAT_63_DELIVERY_LABEL,
  FORMAT_63_LEGAL_CLIP,
  FORMAT_63_LOGO_BOX,
  HBL_DRAFT_FORMAT_63_CODE,
} from './hblDraftFormat63';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format63-895',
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
  hblNo: 'HBL-F63-895-001',
  jobNumber: 'JOB-AE-11-63-00063',
  referenceNo: 'BK/63/0895',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_63 measured generate', () => {
  it('has measured face 595x842 and logo + Delivery apply-to chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_63_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_63_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_63_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_63_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_63_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_63_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_63_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(323, 0);
    expect(chrome.company?.y).toBeCloseTo(594.5, 0);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 555)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 600)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 321)).toBe(true);
    expect(FORMAT_63_DELIVERY_LABEL.y).toBeGreaterThan(chrome.company!.y);
  });

  it(
    'restores borders, wraps NAFL legal, stamps DRAFT/NON-NEGOTIABLE/parties/BL/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_63_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBeGreaterThanOrEqual(1);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/Bill of Lading/i);
      expect(text).toMatch(/FOR COMBINED TRANSPORT OR PORT TO PORT SHIPMENT/i);
      expect(text).toMatch(/HBL-F63-895-001/);
      expect(text).toMatch(/\bDRAFT\b/);
      expect(text).toMatch(/NON-NEGOTIABLE/i);
      expect(text).toMatch(/APPLICATION FOR DELIVERY/i);
      expect(text).toMatch(/SHIPPER/i);
      expect(text).toMatch(/CONSIGNEE/i);
      expect(text).toMatch(/NOTIFY/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/As Agents for the Carrier/i);
      expect(text).toMatch(/NAFL/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/PLMAAJEA00081/i);
      expect(text).not.toMatch(/4G\s*LOGISTICS/i);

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

      const titleBill = items.find((t) => /^Bill of Lading$/i.test(t.str.trim()));
      const titleFor = items.find((t) =>
        /^FOR COMBINED TRANSPORT OR PORT TO PORT SHIPMENT$/i.test(t.str.trim()),
      );
      expect(titleBill, 'missing Bill of Lading title').toBeTruthy();
      expect(titleFor, 'missing FOR COMBINED subtitle').toBeTruthy();
      expect(titleBill!.x).toBeGreaterThanOrEqual(160);
      expect(titleBill!.x).toBeLessThan(200);
      expect(titleBill!.y).toBeGreaterThan(790);
      expect(titleFor!.x).toBeGreaterThanOrEqual(268);
      expect(titleFor!.y).toBeGreaterThan(790);
      // Same-row titles must not overlap (Arimo Bill was colliding into FOR).
      const sameBaseline = Math.abs(titleBill!.y - titleFor!.y) < 6;
      if (sameBaseline) {
        expect(titleBill!.x + titleBill!.w).toBeLessThan(titleFor!.x - 1);
      } else {
        expect(Math.abs(titleBill!.y - titleFor!.y)).toBeGreaterThanOrEqual(10);
      }

      const blItems = items.filter((t) => /HBL-F63-895-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(400);
        expect(t.y).toBeGreaterThan(770);
      }

      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 605 && t.y > 560,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(321);
      }

      const legal = items.filter(
        (t) =>
          t.y >= FORMAT_63_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_63_LEGAL_CLIP.topY + 1 &&
          /NAFL|Taken in charge|surrendered|Witness|void/i.test(t.str),
      );
      expect(legal.length).toBeGreaterThanOrEqual(2);
      for (const t of legal) {
        expect(t.x).toBeGreaterThanOrEqual(FORMAT_63_LEGAL_CLIP.x - 2);
        expect(t.x + t.w).toBeLessThanOrEqual(575);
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
      const hasRule = (a: number, b: number, c: number) => drawsRule(paths, a, b, c);

      expect(hasRule(793, 59.8, 575.3) || hasRule(793, 60, 575), 'missing outer top H 793').toBe(
        true,
      );
      expect(hasRule(614.5, 321, 575), 'missing logo floor H 614.5').toBe(true);
      expect(hasRule(507.5, 60, 575), 'missing routing floor H 507.5').toBe(true);
      expect(hasRule(157.5, 60, 575), 'missing charges top H 157.5').toBe(true);
      expect(hasRule(320.5, 475, 793), 'missing party|agent V 320.5').toBe(true);

      await doc.destroy();
    },
  );
});
