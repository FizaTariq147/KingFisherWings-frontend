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
  FORMAT_42_LEGAL_CLIP,
  FORMAT_42_LOGO_BOX,
  HBL_DRAFT_FORMAT_42_CODE,
} from './hblDraftFormat42';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format42-745',
);

const LIVE = {
  entityBound: true,
  companyName: 'Zayan Logistics',
  companyAddress: 'QuickParcel hub, Dubai, UAE',
  companyPhone: '+971541266616',
  // Long email — must NOT appear under left issuer (would collide with logo @121).
  companyEmail: 'oliviacontentmarketing@gmail.com',
  logoUrl: '',
  shipperLines: ['Live Shipper LLC', 'Chennai, India'],
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali, UAE'],
  notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
  hblNo: 'HBL-F42-745-001',
  jobNumber: 'JOB-AE-11-42-00042',
  referenceNo: 'BK/42/0745',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_42 measured generate', () => {
  it('has measured face 595x842 and issuer+Delivery Agent chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_42_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_42_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_42_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    // Pin rpm_ref_745 has a logo mark @121×771 (72.5×35) under left issuer.
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(121, 0);
    expect(chrome.logo!.y).toBeCloseTo(771, 0);
    expect(chrome.logo!.width).toBeCloseTo(72.5, 0);
    expect(chrome.logo!.height).toBeCloseTo(35, 0);
    // Left issuer letterhead — width clamped left of logo.
    expect(chrome.issuerCompany?.x).toBeCloseTo(22, 0);
    expect(chrome.issuerCompany?.y).toBeCloseTo(814.4, 0);
    expect((chrome.issuerCompany?.x || 0) + (chrome.issuerCompany?.width || 0)).toBeLessThanOrEqual(
      FORMAT_42_LOGO_BOX.x,
    );
    expect(chrome.issuerAddressLines?.length ?? 0).toBe(0);
    // Org chrome is also Delivery Agent (name + city + Tel/Email).
    expect(chrome.company?.x).toBeCloseTo(301, 0);
    expect(chrome.company?.y).toBeCloseTo(706.5, 0);
    // No invented Printed By / Date / Page (would nick bottom H 20.5).
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    // Contact stack stays above Country of Origin / H 662.5.
    expect(chrome.addressLines.every((l) => l.y >= 680)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 720)).toBe(true);
    expect(chrome.signatureBy).toBeNull();
  });

  it(
    'restores pin section borders and stamps DRAFT + parties + title + BL',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_42_CODE,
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
      expect(text).toMatch(/BILL OF LADING FOR/i);
      expect(text).toMatch(/OCEAN TRANSPORT OR/i);
      expect(text).toMatch(/MULTIMODAL TRANSPORT/i);
      expect(text).toMatch(/Bill of Lading No/i);
      expect(text).toMatch(/HBL-F42-745-001/);
      expect(text).toMatch(/Shipper/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify\s+Party/i);
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).toMatch(/Country of Origin/i);
      expect(text).toMatch(/Pre carriage By/i);
      expect(text).toMatch(/Place of Receipt/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/Freight Payable At/i);
      expect(text).toMatch(/Carrier's Receipt/i);
      expect(text).toMatch(/Received by the carrier/i);
      expect(text).toMatch(/surrendered duly endorsed/i);
      expect(text).toMatch(/Place of Issue of B\/L/i);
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

      // Pin left letterhead is name-only — no Tel/Email under issuer into logo @121.
      const leftContact = items.filter(
        (t) =>
          t.x < FORMAT_42_LOGO_BOX.x &&
          t.y >= 770 &&
          /^(Tel:|Email:)/i.test(t.str.trim()),
      );
      expect(leftContact, 'Tel/Email must not sit under left issuer/logo').toHaveLength(0);
      const issuerName = items.find(
        (t) => /Zayan Logistics/i.test(t.str) && t.y >= 800 && t.x < 100,
      );
      expect(issuerName).toBeTruthy();
      if (issuerName) {
        expect(issuerName.x + issuerName.w).toBeLessThanOrEqual(FORMAT_42_LOGO_BOX.x + 2);
      }

      // Title stack must stay left of BL chip divider V 435.5.
      const titleItems = items.filter((t) =>
        /^(BILL OF LADING FOR|OCEAN TRANSPORT OR|MULTIMODAL TRANSPORT)$/i.test(t.str.trim()),
      );
      expect(titleItems.length).toBeGreaterThanOrEqual(3);
      for (const t of titleItems) {
        expect(t.x, `title ${t.str} x`).toBeGreaterThanOrEqual(300);
        expect(t.x + t.w, `title ${t.str} spills into BL chip`).toBeLessThanOrEqual(434);
      }
      const blItems = items.filter((t) => /HBL-F42-745-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(435);
        expect(t.y).toBeGreaterThan(780);
      }
      const strayOne = items.filter(
        (t) => t.x >= 430 && t.y >= 780 && t.y <= 800 && /^1$/.test(t.str.trim()),
      );
      expect(strayOne, 'pin BL sequence 1 must not remain when bound').toHaveLength(0);

      // Legal clause is restamped wrapped (Arimo @7pt → ~11 lines). Phrase anchors
      // can split across lines ("In Witness" / "whereof"), so require >=2 hits plus
      // every legal-cell run inside the clip (Format-40 style).
      const legalRe =
        /Received by the carrier|apparent good|surrendered duly|In Witness|whereof one|unknown to the Carrier/i;
      const legalPhraseItems = items.filter(
        (t) => legalRe.test(t.str) && t.x >= 295 && t.y >= 55 && t.y <= 180,
      );
      expect(legalPhraseItems.length).toBeGreaterThanOrEqual(2);

      const legalCellItems = items.filter((t) => t.x >= 300 && t.y >= 55 && t.y <= 180);
      expect(legalCellItems.length).toBeGreaterThanOrEqual(8);
      for (const item of legalCellItems) {
        expect(item.y, `legal baseline ${item.y} below floor`).toBeGreaterThanOrEqual(
          FORMAT_42_LEGAL_CLIP.bottomY - 1,
        );
        expect(item.x + item.w, `legal end ${item.x + item.w} past right`).toBeLessThanOrEqual(
          575,
        );
        expect(item.x, `legal start ${item.x}`).toBeGreaterThanOrEqual(
          FORMAT_42_LEGAL_CLIP.x - 1,
        );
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

      expect(hasRule(770.5, 20, 575), 'missing party floor H 770.5').toBe(true);
      expect(hasRule(717.5, 20, 298), 'missing consignee H 717.5').toBe(true);
      expect(hasRule(662.5, 20, 575), 'missing notify/agent H 662.5').toBe(true);
      expect(hasRule(495.5, 20, 575), 'missing routing floor H 495.5').toBe(true);
      expect(hasRule(460.5, 20, 575), 'missing cargo header H 460.5').toBe(true);
      expect(hasRule(228.5, 20, 575), 'missing freight H 228.5').toBe(true);
      expect(hasRule(182.5, 20, 575), 'missing receipt H 182.5').toBe(true);
      expect(hasRule(298.5, 496, 770), 'missing party|letterhead V 298.5').toBe(true);
      expect(hasRule(161.5, 265, 460), 'missing cargo col V 161.5').toBe(true);

      await doc.destroy();
    },
  );
});
