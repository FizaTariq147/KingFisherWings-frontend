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
  FORMAT_49_LEGAL_CLIP,
  FORMAT_49_LOGO_BOX,
  HBL_DRAFT_FORMAT_49_CODE,
} from './hblDraftFormat49';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format49-787',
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
  hblNo: 'HBL-F49-787-001',
  jobNumber: 'JOB-AE-11-49-00049',
  referenceNo: 'BK/49/0787',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_49 measured generate', () => {
  it('has measured face 595x842 and logo + issuer + For Delivery chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_49_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_49_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_49_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_49_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_49_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_49_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_49_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany?.x).toBeCloseTo(380.8, 0);
    expect(chrome.issuerCompany?.y).toBeCloseTo(619.8, 0);
    expect(chrome.company?.x).toBeCloseTo(41, 0);
    expect(chrome.company?.y).toBeCloseTo(77.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 50)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 90)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(99.5, 0);
  });

  it(
    'wraps disclaimer fully, stamps parties/BL/logo/For Delivery, restores borders',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_49_CODE,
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

      expect(text).toMatch(/HOUSE BILL OF LADING/i);
      expect(text).toMatch(/HBL-F49-787-001/);
      expect(text).toMatch(/For Delivery of Goods Please Apply to/i);
      expect(text).toMatch(/For and on behalf of/i);
      expect(text).toMatch(/As Agent/i);
      expect(text).toMatch(/Shipper/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/\bNotify\b/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/Shipped in appearent/i);
      expect(text).toMatch(/fully endorsed in exchagne for the goods/i);
      expect(text).not.toMatch(/fully endorsed i\s*$/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');
      expect(text).not.toMatch(/4G\s*LOGISTICS/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/\bBy Zayan Logistics\b/i);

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

      // For Delivery agent LEFT of signature column V 399.5.
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 90 && t.y > 50,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeLessThan(399);
      }

      // Signature value under For and on behalf of (name only).
      const sig = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y > 90 && t.y < 110,
      );
      expect(sig.length).toBeGreaterThanOrEqual(1);
      for (const t of sig) {
        expect(t.x).toBeGreaterThanOrEqual(400);
        expect(t.str).not.toMatch(/^By\s/i);
        expect(t.str).not.toMatch(/^For[,\s]/i);
      }

      // Disclaimer fully inside clip — ends with goods, not truncated mid-word.
      const legal = items.filter(
        (t) =>
          t.y >= FORMAT_49_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_49_LEGAL_CLIP.topY + 1 &&
          /Shipped|appearent|accepting|witness|accomplished|endorsed|exchagne|goods/i.test(
            t.str,
          ),
      );
      expect(legal.length).toBeGreaterThanOrEqual(3);
      for (const t of legal) {
        expect(t.x).toBeGreaterThanOrEqual(FORMAT_49_LEGAL_CLIP.x - 1);
        expect(t.x + t.w).toBeLessThanOrEqual(575);
        expect(t.y).toBeGreaterThan(171.5);
        expect(t.y).toBeLessThan(253);
      }
      expect(text).toMatch(/exchagne for the goods/i);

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
      expect(hasRule(253, 20, 575), 'missing legal top H 253').toBe(true);
      expect(hasRule(171.5, 20, 575), 'missing freight top H 171.5').toBe(true);
      expect(hasRule(299.5, 492, 804), 'missing party|chip V 299.5').toBe(true);
      expect(hasRule(399.5, 20, 172), 'missing signature column V 399.5').toBe(true);

      await doc.destroy();
    },
  );
});
