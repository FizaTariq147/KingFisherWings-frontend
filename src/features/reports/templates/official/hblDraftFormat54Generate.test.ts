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
  FORMAT_54_FOR_DELIVERY_LABEL,
  FORMAT_54_LEGAL_CLIP,
  FORMAT_54_LOGO_BOX,
  HBL_DRAFT_FORMAT_54_CODE,
} from './hblDraftFormat54';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format54-821',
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
  hblNo: 'HBL-F54-821-001',
  jobNumber: 'JOB-AE-11-54-00054',
  referenceNo: 'BK/54/0821',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_54 measured generate', () => {
  it('has measured face 595x842 and logo + For Delivery chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_54_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_54_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_54_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_54_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_54_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_54_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_54_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(303, 0);
    expect(chrome.company?.y).toBeCloseTo(623.4, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 575)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 635)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(56.5, 0);
    expect(FORMAT_54_FOR_DELIVERY_LABEL.y).toBeGreaterThan(chrome.company!.y);
  });

  it(
    'restores borders, wraps Jurisdiction, stamps For Delivery/parties/BL/logo without letterhead crowd',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_54_CODE,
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
      expect(text).toMatch(/MULTIMODAL TRANSPORT OR PORT TO PORT/i);
      expect(text).toMatch(/HBL-F54-821-001/);
      expect(text).toMatch(/For Delivery Please apply to/i);
      expect(text).toMatch(/Shipper/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify Party/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/For Zayan Logistics/i);
      expect(text).toMatch(/Signed on behalf of Carrier/i);
      expect(text).toMatch(/JURISDICATION AND LAW CLAUSE/i);
      expect(text).toMatch(/governed by the law of England/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');
      expect(text).not.toMatch(/PLMAAJEA00081/i);
      expect(text).not.toMatch(/USER@FRESADEMO/i);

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

      // Org must not crowd under-logo letterhead (measured defect company @636).
      const letterheadCrowd = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y > 640 && t.x >= 350,
      );
      expect(letterheadCrowd.length).toBe(0);

      // For Delivery org in right mid cell under label.
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 635 && t.y > 590,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(300);
      }

      const blItems = items.filter((t) => /HBL-F54-821-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(420);
        expect(t.y).toBeGreaterThan(760);
      }

      const forSig = items.filter((t) => /For Zayan Logistics/i.test(t.str));
      expect(forSig.length).toBeGreaterThanOrEqual(1);
      for (const t of forSig) {
        expect(t.y).toBeGreaterThan(50);
        expect(t.y).toBeLessThan(70);
        expect(t.x).toBeGreaterThanOrEqual(295);
      }

      const legalHits = items.filter(
        (t) =>
          /governed by the law|Received by the Carrier|surrendered duly/i.test(t.str) &&
          t.x >= FORMAT_54_LEGAL_CLIP.x - 2,
      );
      expect(legalHits.length).toBeGreaterThanOrEqual(2);
      for (const t of legalHits) {
        expect(t.y).toBeGreaterThanOrEqual(FORMAT_54_LEGAL_CLIP.bottomY - 2);
        expect(t.y).toBeLessThanOrEqual(FORMAT_54_LEGAL_CLIP.topY + 2);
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
      const hasRule = (a: number, b: number, c: number) =>
        paths.some((coords) => coords.includes(a) && coords.includes(b) && coords.includes(c));

      expect(hasRule(792, 19.8, 575.3) || hasRule(792, 20, 575), 'missing title floor H 792').toBe(
        true,
      );
      expect(hasRule(646.5, 20, 575), 'missing logo/For Delivery floor H 646.5').toBe(true);
      expect(hasRule(536.5, 20, 575), 'missing routing floor H 536.5').toBe(true);
      expect(hasRule(220, 20, 575), 'missing charges floor H 220').toBe(true);
      expect(hasRule(20, 19.8, 575.3) || hasRule(20, 20, 575), 'missing outer floor H 20').toBe(
        true,
      );
      expect(hasRule(299.5, 500, 792), 'missing party|agent V 299.5').toBe(true);

      await doc.destroy();
    },
  );
});
