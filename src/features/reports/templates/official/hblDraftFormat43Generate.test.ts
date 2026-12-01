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
  FORMAT_43_LEGAL_CLIP,
  FORMAT_43_LAW_CLIP,
  FORMAT_43_LOGO_BOX,
  FORMAT_43_NOTE_CLIP,
  HBL_DRAFT_FORMAT_43_CODE,
} from './hblDraftFormat43';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format43-754',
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
  hblNo: 'HBL-F43-754-001',
  jobNumber: 'JOB-AE-11-43-00043',
  referenceNo: 'BK/43/0754',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_43 measured generate', () => {
  it('has measured face 595x842 and logo + left Delivery Agent chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_43_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_43_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_43_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    // Pin rpm_ref_754 logo mark @363×702 149.1×72 above mid-right legal.
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_43_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_43_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_43_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_43_LOGO_BOX.height, 0);
    // Org chrome is Delivery Agent at bottom LEFT (not under-logo invent).
    expect(chrome.company?.x).toBeCloseTo(23, 0);
    expect(chrome.company?.y).toBeCloseTo(156.1, 0);
    expect(chrome.issuerCompany).toBeNull();
    // No invented Printed By / Date / Page (would nick Singapore LAW / Note).
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    // Contact stack stays above Place and Date floor (H 129.5) and left of V 383.5.
    expect(chrome.addressLines.every((l) => l.y >= 131)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 162)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.signatureBy).toBeNull();
  });

  it(
    'restores pin section borders and stamps DRAFT + parties + legal + BL',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_43_CODE,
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
      expect(text).toMatch(/Bill\/Lading Number/i);
      expect(text).toMatch(/DRAFT BILL OF LADING/i);
      expect(text).toMatch(/HBL-F43-754-001/);
      expect(text).toMatch(/Shipper/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify party/i);
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/AS CARRIER/i);
      expect(text).toMatch(/LAW AND JURISDICTION/i);
      expect(text).toMatch(/Singapore/i);
      expect(text).toMatch(/Received by the Carrier/i);
      expect(text).toMatch(/surrendered duly endorsed/i);
      expect(text).toMatch(/Place and Date of issue/i);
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

      // Delivery Agent org stays in left surrender band (not under logo @363).
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 200 && t.y > 130,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeLessThan(100);
        expect(t.x + t.w).toBeLessThanOrEqual(383);
      }
      const underLogoOrg = items.filter(
        (t) =>
          /Zayan Logistics/i.test(t.str) &&
          t.x >= 350 &&
          t.y >= 680 &&
          t.y <= 710,
      );
      expect(underLogoOrg, 'must not invent org under logo into legal gap').toHaveLength(
        0,
      );

      // BL value in chip.
      const blItems = items.filter((t) => /HBL-F43-754-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(450);
        expect(t.y).toBeGreaterThan(790);
      }

      // Mid-right legal restamp stays inside clip (Arimo wrap).
      const legalRe =
        /Received by the Carrier|apparent good|surrendered duly|In WITNESS|unknown to the Carrier/i;
      const legalPhraseItems = items.filter(
        (t) =>
          legalRe.test(t.str) &&
          t.x >= 300 &&
          t.y >= FORMAT_43_LEGAL_CLIP.bottomY - 2 &&
          t.y <= FORMAT_43_LEGAL_CLIP.topY + 2,
      );
      expect(legalPhraseItems.length).toBeGreaterThanOrEqual(2);

      const legalCellItems = items.filter(
        (t) => t.x >= 300 && t.y >= 575 && t.y <= 680,
      );
      expect(legalCellItems.length).toBeGreaterThanOrEqual(8);
      for (const item of legalCellItems) {
        expect(item.y, `legal baseline ${item.y} below floor`).toBeGreaterThanOrEqual(
          FORMAT_43_LEGAL_CLIP.bottomY - 1,
        );
        expect(item.x + item.w, `legal end ${item.x + item.w} past right`).toBeLessThanOrEqual(
          575,
        );
        expect(item.x, `legal start ${item.x}`).toBeGreaterThanOrEqual(
          FORMAT_43_LEGAL_CLIP.x - 1,
        );
      }

      // Singapore law stays left of V 383.5; Note stays right.
      const lawItems = items.filter(
        (t) =>
          t.x < 380 &&
          t.y >= FORMAT_43_LAW_CLIP.bottomY - 2 &&
          t.y <= FORMAT_43_LAW_CLIP.topY + 2 &&
          /Contract evidenced|Singapore|jurisdiction of the Courts/i.test(t.str),
      );
      expect(lawItems.length).toBeGreaterThanOrEqual(1);
      for (const item of lawItems) {
        expect(item.x + item.w).toBeLessThanOrEqual(383);
      }
      const noteItems = items.filter(
        (t) =>
          t.x >= 380 &&
          t.y >= FORMAT_43_NOTE_CLIP.bottomY - 2 &&
          t.y <= FORMAT_43_NOTE_CLIP.topY + 4 &&
          /Merchant's attention|Clauses 10|liability of the Carrier/i.test(t.str),
      );
      expect(noteItems.length).toBeGreaterThanOrEqual(1);
      for (const item of noteItems) {
        expect(item.x + item.w).toBeLessThanOrEqual(575);
      }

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

      expect(hasRule(820.5, 20, 300), 'missing shipper floor H 820.5').toBe(true);
      expect(hasRule(736.5, 20, 300), 'missing consignee H 736.5').toBe(true);
      expect(hasRule(652.5, 20, 299), 'missing notify H 652.5').toBe(true);
      expect(hasRule(569.5, 20, 575), 'missing routing floor H 569.5').toBe(true);
      expect(hasRule(184.5, 20, 575), 'missing freight H 184.5').toBe(true);
      expect(hasRule(129.5, 20, 383), 'missing place/date H 129.5').toBe(true);
      expect(hasRule(300.5, 570, 820), 'missing party|title V 300.5').toBe(true);
      expect(hasRule(383.5, 42, 184), 'missing agent|freight V 383.5').toBe(true);

      await doc.destroy();
    },
  );
});
