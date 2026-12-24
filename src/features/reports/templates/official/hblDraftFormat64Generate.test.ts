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
  FORMAT_64_LEGAL_CLIP,
  FORMAT_64_LOGO_BOX,
  HBL_DRAFT_FORMAT_64_CODE,
} from './hblDraftFormat64';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format64-909',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const LIVE = {
  entityBound: true,
  companyName: 'Zayan Logistics',
  companyAddress: 'Abu Dhabi, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@zayan.example',
  logoUrl: TINY_PNG,
  shipperLines: ['Live Shipper LLC', 'Chennai, India'],
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali, UAE'],
  notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
  hblNo: 'HBL-F64-909-001',
  jobNumber: 'JOB-AE-11-64-00064',
  referenceNo: 'BK/64/0909',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9587',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_64 measured generate', () => {
  it('has measured face 595x842 and Delivery Agent chrome (logo, no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_64_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_64_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_64_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_64_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_64_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_64_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_64_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(302, 0);
    expect(chrome.company?.y).toBeCloseTo(638.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 615)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 650)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(33.3, 0);
  });

  it(
    'restores pin section borders and stamps DRAFT + parties + By org + legal',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_64_CODE,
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

      expect(text).toMatch(/\bDRAFT\b/);
      expect(text).toMatch(/\bShipper\b/i);
      expect(text).toMatch(/\bConsignee\b/i);
      expect(text).toMatch(/Notify\s+Party/i);
      expect(text).toMatch(/Bill of Lading/i);
      expect(text).toMatch(/for combined transport/i);
      expect(text).toMatch(/and port to port shipment/i);
      expect(text).toMatch(/Issued according to ICC/i);
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).toMatch(/B\/L\s*-\s*No/i);
      expect(text).toMatch(/HBL-F64-909-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/By\s+Zayan Logistics/i);
      expect(text).toMatch(/Place of receipt/i);
      expect(text).toMatch(/Port of loading/i);
      expect(text).toMatch(/Port of discharge/i);
      expect(text).toMatch(/Freight payable at/i);
      expect(text).toMatch(/OCEANFREIGHT AND CHARGES/i);
      expect(text).toMatch(/For and on behalf of/i);
      expect(text).toMatch(/As agents only/i);
      expect(text).toMatch(/Received for shipment/i);
      expect(text).toMatch(/which being accomplished/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/Printed Date\s*:/i);
      expect(text).not.toMatch(/Page\s+\d+\s+of\s+\d+/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');
      expect(text).not.toMatch(/PLMAAJEA00081/i);
      expect(text).not.toMatch(/MTO\s*\/\s*DGS/i);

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

      const blItems = items.filter((t) => /HBL-F64-909-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(480);
        expect(t.y).toBeGreaterThan(540);
        expect(t.y).toBeLessThan(560);
      }

      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 650 && t.y > 620,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(301);
      }

      const legalRe =
        /Received for shipment|Lading continued|agents has signed|which being accomplished/i;
      const legalItems = items.filter(
        (t) =>
          legalRe.test(t.str) &&
          t.x >= 295 &&
          t.y >= FORMAT_64_LEGAL_CLIP.bottomY - 1 &&
          t.y <= 161,
      );
      expect(legalItems.length).toBeGreaterThan(2);
      for (const t of legalItems) {
        expect(t.y).toBeGreaterThanOrEqual(FORMAT_64_LEGAL_CLIP.bottomY - 0.5);
        expect(t.x + t.w).toBeLessThanOrEqual(574);
        expect(t.x).toBeGreaterThanOrEqual(FORMAT_64_LEGAL_CLIP.x - 1);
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

      expect(hasRule(805, 20, 575), 'missing top H 805').toBe(true);
      expect(hasRule(732.5, 20, 300), 'missing consignee H 732.5').toBe(true);
      expect(hasRule(657.5, 20, 575), 'missing notify/agent H 657.5').toBe(true);
      expect(hasRule(494.5, 20, 575), 'missing cargo header H 494.5').toBe(true);
      expect(hasRule(161, 20, 575), 'missing freight H 161').toBe(true);
      expect(hasRule(84.5, 20, 575), 'missing signature floor H 84.5').toBe(true);
      expect(hasRule(299.5, 495, 805), 'missing party|letterhead V 299.5').toBe(true);
      expect(hasRule(20, 31, 805), 'missing outer left V 20').toBe(true);
      expect(hasRule(575, 31, 805), 'missing outer right V 575').toBe(true);

      await doc.destroy();
    },
  );
});
