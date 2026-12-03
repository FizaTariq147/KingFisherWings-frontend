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
  FORMAT_130_LETTERHEAD_WIPE,
  FORMAT_130_LOGO_BOX,
  HBL_DRAFT_FORMAT_130_CODE,
} from './hblDraftFormat130';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format130-1261',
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
  hblNo: 'HBL-F130-1261-001',
  jobNumber: 'JOB-AE-11-130-00130',
  referenceNo: 'REF/130/1261',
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

describe('HBL_DRAFT_REPORT_FORMAT_130 measured generate', () => {
  it('has measured face 595x842x2 and TIGERS-slot letterhead chrome (no Printed By invent)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_130_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);
    // Pin has 0 vector lines — all rules live in the form underlay.
    expect(face!.pages.every((p: { lines: unknown[] }) => p.lines.length === 0)).toBe(true);
    // Page 2 is empty on the pin.
    expect(face!.pages[1].texts.length).toBe(0);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_130_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_130_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_130_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_130_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_130_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_130_LOGO_BOX.height, 0);
    // Logo box sits inside the letterhead wipe (left of MTD/BL chip V 462).
    expect(chrome.logo!.x).toBeGreaterThanOrEqual(FORMAT_130_LETTERHEAD_WIPE.x);
    expect(chrome.logo!.x + chrome.logo!.width).toBeLessThan(
      FORMAT_130_LETTERHEAD_WIPE.x + FORMAT_130_LETTERHEAD_WIPE.width,
    );
    expect(chrome.issuerCompany).toBeNull();
    // Company + hub/TEL stack stays right of Shipper V 268 and above Shipment Ref H 742.5.
    expect(chrome.company?.x).toBeCloseTo(282, 0);
    expect(chrome.company?.y).toBeCloseTo(763, 0);
    expect(chrome.addressLines.length).toBe(2);
    expect(chrome.addressLines.every((l) => l.y >= 744)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < chrome.company!.y)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 280)).toBe(true);
    // For {org} signature slot (pin "For TIGERS…" @345.5,~114).
    expect(chrome.signatureBy).toBeTruthy();
    expect(chrome.signatureBy!.x).toBeCloseTo(345.5, 0);
    expect(chrome.signatureBy!.y).toBeCloseTo(114.4, 0);
    // No invented Printed By / Date / Page footer.
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
  });

  it(
    'paints form underlay, stamps letterhead/parties/MTD/routing/cargo/logo (live data)',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_130_CODE,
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

      // Labels/borders are form-underlay raster (not extractable text).
      expect(text).toMatch(/HBL-F130-1261-001/);
      expect(text).toMatch(/REF\/130\/1261/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*oliviacontentmarketing@gmail\.com/i);
      // Signature follows the pin pattern: `For {org}`.
      expect(text).toMatch(/For\s+Zayan Logistics/i);
      expect(text).not.toMatch(/For\s+TIGERS/i);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/9807/);
      expect(text).toMatch(/CHENNAI/);
      expect(text).toMatch(/JEBEL\s*ALI/);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/VALVE MATERIALS/);
      expect(text).toMatch(/125\s*PACKAGES/);
      expect(text).toMatch(/18,?000\.000\s*KGS/i);
      expect(text).toMatch(/3\s*\(\s*THREE\s*\)/i);
      expect(text).toMatch(/\bFCL\b/);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/NSAJED/i);
      expect(text).not.toMatch(/CAP SAN JUAN/i);
      expect(text).not.toMatch(/TIGERS/i);
      expect(text).not.toMatch(/FRESA/i);
      expect(text).not.toMatch(/TTNU0712894/i);
      expect(text).not.toMatch(/NHAVA/i);
      expect(text).not.toMatch(/JEDDAH/i);

      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      // Form underlay (the defect: 0 images → floating values with no form) + logoUrl.
      expect(imageOps, 'form underlay + logoUrl must paint images').toBeGreaterThanOrEqual(2);

      // Page 2 is blank on the pin — nothing may be invented there.
      if (doc.numPages >= 2) {
        const page2 = await doc.getPage(2);
        const content2 = await page2.getTextContent();
        const text2 = content2.items.map((i) => ('str' in i ? i.str : '')).join('').trim();
        expect(text2).toBe('');
      }

      await doc.destroy();
    },
  );

  it(
    'unbound render still paints the underlay and never leaks Tigers / demo identity',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_130_CODE,
        { entityBound: false, companyName: 'Zayan Logistics', logoUrl: TINY_PNG },
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.mkdirSync(OUT, { recursive: true });
      fs.writeFileSync(path.join(OUT, 'GENERATED_UNBOUND.pdf'), bytes);
      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');
      expect(text).not.toMatch(/TIGERS/i);
      expect(text).not.toMatch(/DEMO-SHIPPER|DEMO STEEL|NSAJED|CAP SAN JUAN|TTNU0712894/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      expect(ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length).toBeGreaterThanOrEqual(1);
      await doc.destroy();
    },
  );
});
