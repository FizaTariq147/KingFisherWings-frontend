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
  FORMAT_55_FOR_DELIVERY_LABEL,
  FORMAT_55_LOGO_BOX,
  HBL_DRAFT_FORMAT_55_CODE,
} from './hblDraftFormat55';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format55-824',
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
  hblNo: 'HBL-F55-824-001',
  jobNumber: 'JOB-AE-11-55-00055',
  referenceNo: 'BK/55/0824',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_55 measured generate', () => {
  it('has measured face 595x842 and logo + left For Delivery chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_55_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_55_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_55_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_55_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_55_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_55_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_55_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(84, 0);
    expect(chrome.company?.y).toBeCloseTo(123.5, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 95)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 130)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(85.5, 0);
    expect(FORMAT_55_FOR_DELIVERY_LABEL.y).toBeGreaterThan(chrome.company!.y);
  });

  it(
    'restores borders, stamps For Delivery/parties/BL/logo without layered letterhead',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_55_CODE,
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

      expect(text).toMatch(/MULTIMODAL TRANSPORT DOCUMENT/i);
      expect(text).toMatch(/BILL OF LADING/i);
      expect(text).toMatch(/HBL-F55-824-001/);
      expect(text).toMatch(/BK\/55\/0824/);
      expect(text).toMatch(/For Delivery Apply to/i);
      expect(text).toMatch(/Consignor\s*\/\s*Shipper/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify Address/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/For Zayan Logistics/i);
      expect(text).toMatch(/Authorised Signatory/i);
      expect(text).toMatch(/Date of Period of Delivery/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');
      expect(text).not.toMatch(/PLMAAJEA00081/i);
      expect(text).not.toMatch(/USER@FRESADEMO/i);
      expect(text).not.toMatch(/^By Zayan Logistics$/m);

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

      // Pin sample puts POD text in Date of Period; when bound that demo is wiped and
      // we must NOT restamp live POD into the date cell (no periodOfDelivery field).
      const dateLabel = items.filter((t) =>
        /Date of Period of Delivery/i.test(t.str),
      );
      expect(dateLabel.length).toBeGreaterThanOrEqual(1);
      const dateCellValues = items.filter(
        (t) =>
          t.x >= 200 &&
          t.x < 320 &&
          t.y >= 500 &&
          t.y <= 512 &&
          !/Date of Period/i.test(t.str),
      );
      expect(dateCellValues.every((t) => !/Jebel Ali|CHENNAI|Dubai/i.test(t.str))).toBe(
        true,
      );

      // Org must not crowd the title / MTD chip band (measured company @812).
      const titleCrowd = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y > 780,
      );
      expect(titleCrowd.length).toBe(0);

      // No under-logo issuer layering in the large logo cell.
      const logoCellOrg = items.filter(
        (t) =>
          /Zayan Logistics|QuickParcel|ops@zayan/i.test(t.str) &&
          t.x >= 330 &&
          t.y >= 525 &&
          t.y <= 685,
      );
      expect(logoCellOrg.length).toBe(0);

      // For Delivery Apply to org left of V 331.5.
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 130 && t.y > 110,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeLessThan(200);
      }

      const blItems = items.filter((t) => /HBL-F55-824-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(450);
        expect(t.y).toBeGreaterThan(770);
      }

      const forSig = items.filter((t) => /For Zayan Logistics/i.test(t.str));
      expect(forSig.length).toBeGreaterThanOrEqual(1);
      for (const t of forSig) {
        expect(t.y).toBeGreaterThan(80);
        expect(t.y).toBeLessThan(95);
        expect(t.x).toBeGreaterThanOrEqual(450);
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
      expect(hasRule(685.5, 331, 575), 'missing logo cell floor H 685.5').toBe(true);
      expect(hasRule(525.5, 80, 575), 'missing routing floor H 525.5').toBe(true);
      expect(hasRule(144.5, 81, 575), 'missing delivery/issue H 144.5').toBe(true);
      expect(hasRule(50, 19.8, 575.3) || hasRule(50, 20, 575), 'missing outer floor H 50').toBe(
        true,
      );
      expect(hasRule(330.5, 500, 792), 'missing party|logo V 330.5').toBe(true);

      await doc.destroy();
    },
  );
});
