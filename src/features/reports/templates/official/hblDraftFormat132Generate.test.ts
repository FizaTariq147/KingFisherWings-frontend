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
  FORMAT_132_LETTERHEAD_WIPE,
  FORMAT_132_LOGO_BOX,
  FORMAT_132_MTD_CHIP,
  HBL_DRAFT_FORMAT_132_CODE,
} from './hblDraftFormat132';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format132-1280',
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
  hblNo: 'HBL-F132-1280-001',
  jobNumber: 'JOB-AE-11-132-00132',
  referenceNo: 'REF/132/1280',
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

describe('HBL_DRAFT_REPORT_FORMAT_132 measured generate', () => {
  it('has measured face 595x842x1 and Magiclogisys-slot letterhead chrome (no Printed By invent)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_132_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);
    // Pin has 0 vector lines — all rules live in the form underlay.
    expect(face!.pages.every((p: { lines: unknown[] }) => p.lines.length === 0)).toBe(true);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_132_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_132_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_132_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_132_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_132_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_132_LOGO_BOX.height, 0);
    // Logo box sits inside the letterhead wipe (below the MTD/BL chips).
    expect(chrome.logo!.x).toBeGreaterThanOrEqual(FORMAT_132_LETTERHEAD_WIPE.x);
    expect(chrome.logo!.x + chrome.logo!.width).toBeLessThan(
      FORMAT_132_LETTERHEAD_WIPE.x + FORMAT_132_LETTERHEAD_WIPE.width,
    );
    expect(chrome.logo!.y).toBeGreaterThanOrEqual(FORMAT_132_LETTERHEAD_WIPE.y);
    expect(chrome.logo!.y + chrome.logo!.height).toBeLessThanOrEqual(
      FORMAT_132_LETTERHEAD_WIPE.y + FORMAT_132_LETTERHEAD_WIPE.height,
    );
    expect(chrome.issuerCompany).toBeNull();
    // Company + hub/TEL/EMAIL stack stays below the MTD chip floor and above the
    // Registration No. row rule (H 651.3).
    expect(chrome.company).toBeTruthy();
    expect(chrome.company!.y).toBeLessThan(FORMAT_132_MTD_CHIP.floor);
    expect(chrome.company!.y + (chrome.company!.size || 0)).toBeLessThan(
      FORMAT_132_LETTERHEAD_WIPE.y + FORMAT_132_LETTERHEAD_WIPE.height,
    );
    expect(chrome.addressLines.length).toBe(3);
    expect(chrome.addressLines.every((l) => l.y >= 654)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < chrome.company!.y)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 298)).toBe(true);
    // For {org} signature slot (pin "For MAGICLOGISYS…" @381.5,116.7).
    expect(chrome.signatureBy).toBeTruthy();
    expect(chrome.signatureBy!.x).toBeCloseTo(381.5, 0);
    expect(chrome.signatureBy!.y).toBeCloseTo(116.7, 0);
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
        HBL_DRAFT_FORMAT_132_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      // Pin is a single page — nothing may be invented after it.
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      // Labels/borders are form-underlay raster (not extractable text).
      expect(text).toMatch(/HBL-F132-1280-001/);
      expect(text).toMatch(/REF\/132\/1280/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*oliviacontentmarketing@gmail\.com/i);
      // Signature follows the pin pattern: `For {org}`.
      expect(text).toMatch(/For\s+Zayan Logistics/i);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/9807/);
      expect(text).toMatch(/CHENNAI/);
      expect(text).toMatch(/JEBEL\s*ALI/);
      expect(text).toMatch(/ABCU9877666/);
      expect(text).toMatch(/SL945566/);
      expect(text).toMatch(/NIL MARKS/);
      expect(text).toMatch(/VALVE MATERIALS/);
      expect(text).toMatch(/125\s*PACKAGES/);
      expect(text).toMatch(/18,?000\.000/);
      expect(text).toMatch(/24\.000/);
      expect(text).toMatch(/3\s*\(\s*THREE\s*\)/i);
      expect(text).toMatch(/\bFCL\b/);
      expect(text).not.toMatch(/Printed By\s*:?/i);
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/NSAJED/i);
      expect(text).not.toMatch(/CAP SAN/i);
      expect(text).not.toMatch(/TTNU/i);
      expect(text).not.toMatch(/MAGICLOGISYS/i);
      expect(text).not.toMatch(/SEAWAY/i);
      expect(text).not.toMatch(/MTO\/DGS/i);
      expect(text).not.toMatch(/FRESA/i);
      expect(text).not.toMatch(/NHAVA/i);
      expect(text).not.toMatch(/JEDDAH/i);

      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      // Form underlay (the defect: 0 images → floating values with no form) + logoUrl.
      expect(imageOps, 'form underlay + logoUrl must paint images').toBeGreaterThanOrEqual(2);

      await doc.destroy();
    },
  );

  it(
    'unbound render still paints the underlay and never leaks Magiclogisys / demo identity',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_132_CODE,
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
      expect(text).not.toMatch(/MAGICLOGISYS|SEAWAY|MTO\/DGS|FRESA/i);
      expect(text).not.toMatch(/DEMO-SHIPPER|DEMO STEEL|NSAJED|CAP SAN JUAN|TTNU0712894/i);
      expect(text).not.toMatch(/Printed By\s*:?/i);
      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      expect(ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length).toBeGreaterThanOrEqual(1);
      await doc.destroy();
    },
  );
});
