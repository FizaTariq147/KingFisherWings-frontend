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
  FORMAT_127_DELIVERY_AGENT_LABEL,
  FORMAT_127_LOGO_BOX,
  HBL_DRAFT_FORMAT_127_CODE,
} from './hblDraftFormat127';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format127-1251',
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
  hblNo: 'HBL-F127-1251-001',
  jobNumber: 'JOB-AE-11-127-00127',
  referenceNo: 'REF/127/1251',
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
  placeOfDelivery: 'JEBEL ALI, UNITED ARAB EMIRATES',
  vesselFlight: 'CMA CGM / 9807',
  pieces: '125',
  grossWeight: '18000',
  measurement: '24',
  commodity: 'VALVE MATERIALS FOR MACHINERY PARTS',
  marks: 'NIL MARKS',
  containerNo: "ABCU9877666 - 20' DC",
  sealNo: 'SL945566',
  numberOfBls: '3',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_127 measured generate', () => {
  it('has measured face 595x842x2 and under-logo letterhead chrome (no Printed By invent)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_127_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_127_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_127_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_127_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_127_LOGO_BOX.y, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(310, 0);
    expect(chrome.company?.y).toBeCloseTo(665, 0);
    expect(chrome.company?.y).toBeLessThan(FORMAT_127_LOGO_BOX.y);
    expect(FORMAT_127_DELIVERY_AGENT_LABEL.x).toBeGreaterThanOrEqual(46);
    expect(FORMAT_127_DELIVERY_AGENT_LABEL.y).toBeLessThan(200);
    expect(chrome.signatureBy?.x).toBeCloseTo(310, 0);
    expect(chrome.signatureBy?.y).toBeCloseTo(130, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 600)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 660)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });

  it(
    'paints form underlay, stamps letterhead/parties/MTD/routing/cargo/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_127_CODE,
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

      // Delivery Agent label is form-underlay raster (may not be extractable text).
      expect(text).toMatch(/HBL-F127-1251-001/);
      expect(text).toMatch(/REF\/127\/1251/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*oliviacontentmarketing@gmail\.com/i);
      // Signature line as on the official form, with the live company.
      expect(text).toMatch(/For\s+Zayan Logistics/i);
      expect(text).not.toMatch(/For\s+IFE/i);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/9807/);
      expect(text).toMatch(/CHENNAI/);
      expect(text).toMatch(/JEBEL\s*ALI/);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/VALVE MATERIALS/);
      expect(text).toMatch(/18,?000\.000\s*KGS/i);
      expect(text).toMatch(/3\s*\(\s*THREE\s*\)/i);
      // The record names no load type, so none is printed.
      expect(text).not.toMatch(/\bFCL\b/);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/NSAJED/i);
      expect(text).not.toMatch(/CAP SAN JUAN/i);
      expect(text).not.toMatch(/IFE Global/i);
      expect(text).not.toMatch(/TTNU0712894/i);
      expect(text).not.toMatch(/NHAVA/i);
      expect(text).not.toMatch(/JEDDAH/i);

      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'the form is drawn, so the logo is the only image').toBe(1);

      await doc.destroy();
    },
  );
});
