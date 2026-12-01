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
  FORMAT_65_LOGO_BOX,
  FORMAT_65_MTD_SURRENDER_CLIP,
  FORMAT_65_TAKEN_CLIP,
  HBL_DRAFT_FORMAT_65_CODE,
} from './hblDraftFormat65';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format65-913',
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
  hblNo: 'HBL-F65-913-001',
  jobNumber: 'JOB-AE-11-65-00065',
  referenceNo: 'BK/65/0913',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_65 measured generate', () => {
  it('has measured face 595x842 and logo + Delivery Agent chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_65_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_65_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_65_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_65_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_65_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_65_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_65_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(306, 0);
    expect(chrome.company?.y).toBeCloseTo(577.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 520)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 590)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(85.5, 0);
  });

  it(
    'restores borders, wraps mid-right legal, stamps DRAFT/Delivery Agent/parties/HBL/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_65_CODE,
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

      expect(text).toMatch(/MULTI-MODAL TRANSPORT DOCUMENT/i);
      expect(text).toMatch(/\bDRAFT\b/);
      expect(text).toMatch(/Consignor/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify Address/i);
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).toMatch(/HBL:\s*HBL-F65-913-001/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/For\s+Zayan Logistics/i);
      expect(text).toMatch(/Taken in charge/i);
      expect(text).toMatch(/MTD\(s\) must be surrendered/i);
      expect(text).toMatch(/Place of Receipt/i);
      expect(text).toMatch(/Port of Loading/i);
      expect(text).toMatch(/Port of Discharge/i);
      expect(text).toMatch(/Freight payable at/i);
      expect(text).toMatch(/Authorised Signatory/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/PLMAAJEA00081/i);
      expect(text).not.toMatch(/MTO\s*\/\s*DGS/i);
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

      const blItems = items.filter((t) => /HBL-F65-913-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(490);
        expect(t.y).toBeGreaterThan(745);
      }

      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 590 && t.y > 560,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(301);
      }

      const taken = items.filter(
        (t) =>
          /Taken in charge|multimodal transport|assumes responsibility/i.test(t.str) &&
          t.y >= FORMAT_65_TAKEN_CLIP.bottomY - 1 &&
          t.y <= FORMAT_65_TAKEN_CLIP.topY + 1,
      );
      expect(taken.length).toBeGreaterThanOrEqual(2);
      for (const t of taken) {
        expect(t.x).toBeGreaterThanOrEqual(FORMAT_65_TAKEN_CLIP.x - 2);
        expect(t.x + t.w).toBeLessThanOrEqual(585);
      }

      const surrender = items.filter(
        (t) =>
          /MTD\(s\) must be surrendered|accomplished the other/i.test(t.str) &&
          t.y >= FORMAT_65_MTD_SURRENDER_CLIP.bottomY - 1 &&
          t.y <= FORMAT_65_MTD_SURRENDER_CLIP.topY + 1,
      );
      expect(surrender.length).toBeGreaterThanOrEqual(1);
      for (const t of surrender) {
        expect(t.x).toBeGreaterThanOrEqual(FORMAT_65_MTD_SURRENDER_CLIP.x - 2);
        expect(t.x + t.w).toBeLessThanOrEqual(585);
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

      expect(hasRule(811, 12, 585), 'missing top H 811').toBe(true);
      expect(hasRule(765.5, 12, 585), 'missing title floor H 765.5').toBe(true);
      expect(hasRule(660, 300, 585), 'missing logo floor H 660').toBe(true);
      expect(hasRule(626, 300, 585), 'missing legal divider H 626').toBe(true);
      expect(hasRule(502.5, 12, 585), 'missing cargo header H 502.5').toBe(true);
      expect(hasRule(126.5, 12, 585), 'missing freight H 126.5').toBe(true);
      expect(hasRule(299.5, 502, 811), 'missing party|letterhead V 299.5').toBe(true);

      await doc.destroy();
    },
  );
});
