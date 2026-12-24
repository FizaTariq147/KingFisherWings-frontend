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
  FORMAT_122_AGENT_DETAILS_BAR,
  FORMAT_122_AGENT_DETAILS_LABEL,
  FORMAT_122_LOGO_BOX,
  HBL_DRAFT_FORMAT_122_CODE,
} from './hblDraftFormat122';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format122-1221',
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
  hblNo: 'HBL-F122-1221-001',
  jobNumber: 'JOB-AE-11-122-00122',
  referenceNo: 'REF/122/1221',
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
  incoterm: "FREIGHT PREPAID / ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_122 measured generate', () => {
  it('has measured face 595x842x3 and logo + AGENT DETAILS chrome (no Printed By invent)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_122_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(3);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_122_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_122_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_122_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_122_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_122_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_122_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(320, 0);
    expect(chrome.company?.y).toBeCloseTo(710, 0);
    expect(chrome.company?.y).toBeLessThan(FORMAT_122_LOGO_BOX.y);
    expect(FORMAT_122_AGENT_DETAILS_LABEL.y).toBeLessThan(chrome.company!.y);
    // Contact stack stays below AGENT DETAILS chip (bar floor ~686).
    expect(FORMAT_122_AGENT_DETAILS_BAR.y).toBeGreaterThanOrEqual(686);
    for (const line of chrome.addressLines || []) {
      expect(line.y).toBeLessThan(FORMAT_122_AGENT_DETAILS_BAR.y);
      expect(line.x).toBeGreaterThanOrEqual(301);
    }
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.length).toBeGreaterThanOrEqual(3);
    expect(chrome.addressLines.every((l) => l.y >= 560)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 688)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
  });

  it(
    'restores borders, wraps legal, stamps letterhead/parties/BL/routing/cargo/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_122_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBeGreaterThanOrEqual(2);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/BILL OF LADING/i);
      expect(text).toMatch(/AGENT DETAILS/i);
      // Routing labels intact (not clipped by value wipes).
      expect(text).toMatch(/\bVessel\b/);
      expect(text).toMatch(/\bVoyage\b/);
      expect(text).toMatch(/Pre-\s?carriage by/);
      expect(text).toMatch(/Pier or Port of Receipt/);
      expect(text).toMatch(/Port of Loading/);
      expect(text).toMatch(/Port of Discharge/);
      expect(text).toMatch(/Place of Delivery/);
      expect(text).toMatch(/Country of Origin/);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/9807/);
      expect(text).toMatch(/HBL-F122-1221-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/TEL:\s*\+971541266616/i);
      expect(text).toMatch(/EMAIL:\s*oliviacontentmarketing@gmail\.com/i);
      expect(text).toMatch(/Authorised Signatory/i);
      expect(text).toMatch(/Received by the carrier/i);
      expect(text).toMatch(/CHENNAI/i);
      expect(text).toMatch(/JEBEL\s*ALI,\s*UNITED\s*ARAB\s*EMIRATES/i);
      expect(text).toMatch(/CMA CGM/i);
      expect(text).toMatch(/VALVE MATERIALS/i);
      // Containers stand in the annexure, as on the official form.
      expect(text).toMatch(/AS PER ANNEXURE ATTACHED/);
      expect(text).toMatch(/NIL MARKS/i);
      expect(text).toMatch(/18,?000\.000\s*KGS/i);
      expect(text).toMatch(/\b24\b/);
      expect(text).toMatch(/3\s*\(\s*THREE\s*\)/i);
      expect(text).toMatch(/125\s*PACKAGES/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/DEMO-SHIPPER/i);
      expect(text).not.toMatch(/DEMO STEEL/i);
      expect(text).not.toMatch(/NSAJED/i);
      expect(text).not.toMatch(/CAP SAN JUAN/i);
      expect(text).not.toMatch(/GENERAL CARGO/i);
      expect(text).not.toMatch(/TTNU0712894/i);
      expect(text).not.toMatch(/PROMISE SHIPPING/i);
      expect(text).not.toMatch(/NHAVA/i);
      expect(text).not.toMatch(/JEDDAH/i);
      // Originals must be numberOfBls not pieces.
      expect(text).not.toMatch(/125\s*\(\s*THREE\s*\)/i);

      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      // Vector page-1 — logo only (no form_background PNG).
      expect(imageOps, 'logoUrl must paint; no form PNG underlay').toBe(1);

      // Page-2 ANNEXURE table filled (headers + live container row).
      const page2 = await doc.getPage(2);
      const content2 = await page2.getTextContent();
      const text2 = content2.items.map((i) => ('str' in i ? i.str : '')).join(' ');
      expect(text2).toMatch(/ANNEXURE FOR BL NO\s*:/i);
      expect(text2).toMatch(/HBL-F122-1221-001/);
      expect(text2).toMatch(/CONTAINER/i);
      expect(text2).toMatch(/SEAL NO/i);
      expect(text2).toMatch(/ABCU9877666/);
      expect(text2).toMatch(/SL945566/);
      expect(text2).toMatch(/125\s*PACKAGES/i);
      expect(text2).toMatch(/18,?000\.000/);
      expect(text2).not.toMatch(/TTNU0712894/i);

      await doc.destroy();
    },
  );
});
