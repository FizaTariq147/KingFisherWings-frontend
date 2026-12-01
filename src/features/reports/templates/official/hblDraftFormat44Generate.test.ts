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
  FORMAT_44_LOGO_BOX,
  HBL_DRAFT_FORMAT_44_CODE,
} from './hblDraftFormat44';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format44-771',
);

const LIVE = {
  entityBound: true,
  companyName: 'Zayan Logistics',
  companyAddress: 'QuickParcel hub, Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@zayan.example',
  logoUrl: '',
  shipperLines: ['Live Shipper LLC', 'Chennai, India'],
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali, UAE'],
  notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
  hblNo: 'HBL-F44-771-001',
  jobNumber: 'JOB-AE-11-44-00044',
  referenceNo: 'BK/44/0771',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_44 measured generate', () => {
  it('has measured face 595x842 and logo + issuer + Agent chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_44_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_44_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_44_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    // Pin rpm_ref_771 logo mark @375×732 124.3×60 under BL chip.
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_44_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_44_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_44_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_44_LOGO_BOX.height, 0);
    // Issuer under logo + Agent at Destination.
    expect(chrome.issuerCompany?.x).toBeCloseTo(380.8, 0);
    expect(chrome.issuerCompany?.y).toBeCloseTo(723.5, 0);
    expect(chrome.company?.x).toBeCloseTo(303, 0);
    expect(chrome.company?.y).toBeCloseTo(628.5, 0);
    // No invented Printed By / Date / Page (would nick Place and Date / DRAFT).
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    // Agent contact stays above routing floor and below Agent label.
    expect(chrome.addressLines.every((l) => l.y >= 580)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 638)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    // Never wipe Vessel / Voyage No. labels.
    expect(chrome.addressLines.every((l) => l.y > 570)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(66.5, 0);
  });

  it(
    'restores pin section borders and stamps DRAFT + parties + Agent + BL',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_44_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      // No embedded logo → lean blob; content asserts below carry the pin check.
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/\bDRAFT\b/);
      expect(text).toMatch(/BILL OF LADING/i);
      expect(text).toMatch(/Combined Transport or Port to Port/i);
      expect(text).toMatch(/Bill of Lading No\./i);
      expect(text).toMatch(/HBL-F44-771-001/);
      expect(text).toMatch(/Shipper/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify Address/i);
      expect(text).toMatch(/Agent at Destination/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/Signed on behalf of the Carrier/i);
      expect(text).toMatch(/By Zayan Logistics/i);
      expect(text).toMatch(/AS AGENT FOR THE CARRIER/i);
      expect(text).toMatch(/Place and Date of Issue/i);
      expect(text).toMatch(/Vessel/i);
      expect(text).toMatch(/Voyage No\./i);
      expect(text).toMatch(/Type of Service/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/Printed Date\s*:/i);
      expect(text).not.toMatch(/Page\s+\d+\s+of\s+\d+/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');
      expect(text).not.toMatch(/4G\s*LOGISTICS/i);
      expect(text).not.toMatch(/AL NASER/i);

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

      // Issuer under logo.
      const issuerOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y > 700 && t.x >= 370,
      );
      expect(issuerOrg.length).toBeGreaterThanOrEqual(1);

      // Agent at Destination org stays right of V 299.5.
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 640 && t.y > 600,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(300);
        expect(t.x + t.w).toBeLessThanOrEqual(575);
      }

      // BL value in chip.
      const blItems = items.filter((t) => /HBL-F44-771-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(380);
        expect(t.y).toBeGreaterThan(790);
      }

      // Vessel / Voyage labels survive (were in bad addressLines before).
      const vessel = items.filter((t) => /^Vessel$/i.test(t.str));
      expect(vessel.length).toBeGreaterThanOrEqual(1);
      for (const t of vessel) {
        expect(t.y).toBeGreaterThan(560);
        expect(t.y).toBeLessThan(580);
      }
      const voyage = items.filter((t) => /Voyage No/i.test(t.str));
      expect(voyage.length).toBeGreaterThanOrEqual(1);

      // Signature By org.
      const sig = items.filter(
        (t) => /By Zayan Logistics/i.test(t.str) && t.y < 80 && t.y > 55,
      );
      expect(sig.length).toBeGreaterThanOrEqual(1);

      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');

      const paths: number[][] = [];
      for (let i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.constructPath) continue;
        const args = ops.argsArray[i] as [number[], number[], number[]?];
        if (Array.isArray(args?.[1]) && args[1].length >= 4) paths.push(args[1]);
      }
      const hasRule = (a: number, b: number, c: number) =>
        paths.some((coords) => coords.includes(a) && coords.includes(b) && coords.includes(c));

      expect(hasRule(809.5, 20, 575), 'missing title floor H 809.5').toBe(true);
      expect(hasRule(793.5, 300, 575), 'missing BL chip floor H 793.5').toBe(true);
      expect(hasRule(724.5, 20, 300), 'missing consignee H 724.5').toBe(true);
      expect(hasRule(651.5, 20, 575), 'missing notify/agent H 651.5').toBe(true);
      expect(hasRule(577.5, 20, 575), 'missing routing floor H 577.5').toBe(true);
      expect(hasRule(478.5, 20, 575), 'missing cargo header floor H 478.5').toBe(true);
      expect(hasRule(128, 20, 575), 'missing totals H 128').toBe(true);
      expect(hasRule(299.5, 578, 810), 'missing party|agent V 299.5').toBe(true);
      expect(hasRule(368.5, 503, 578), 'missing routing V 368.5').toBe(true);
      expect(hasRule(300.5, 20, 90), 'missing place|signed V 300.5').toBe(true);

      await doc.destroy();
    },
  );
});
