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
  FORMAT_45_LEGAL_CLIP,
  FORMAT_45_LOGO_BOX,
  HBL_DRAFT_FORMAT_45_CODE,
} from './hblDraftFormat45';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format45-776',
);

/** Tiny PNG so drawOrgLogoInSlot embeds without network fetch. */
const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FABJADveWkH6aAAAAAElFTkSuQmCC';

const LIVE = {
  entityBound: true,
  companyName: 'Zayan Logistics',
  companyAddress: 'QuickParcel hub, Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@zayan.example',
  logoUrl: TINY_PNG_DATA_URL,
  shipperLines: ['Live Shipper LLC', 'Chennai, India'],
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali, UAE'],
  notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
  hblNo: 'HBL-F45-776-001',
  jobNumber: 'JOB-AE-11-45-00045',
  referenceNo: 'BK/45/0776',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  carrier: 'Zayan Logistics',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_45 measured generate', () => {
  it('has measured face 595x838 and logo + Delivery Agent chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_45_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(838);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_45_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_45_CODE,
      widthPt: 595,
      heightPt: 838,
      rotateDeg: 0,
    });
    // Pin rpm_ref_776 logo mark @300×661.24 275×132.76 under B/L chip.
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_45_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_45_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_45_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_45_LOGO_BOX.height, 0);
    // Delivery Agent under logo cell.
    expect(chrome.company?.x).toBeCloseTo(303, 0);
    expect(chrome.company?.y).toBeCloseTo(632.5, 0);
    expect(chrome.issuerCompany).toBeNull();
    // No invented Printed By / Date / Page (would nick RECEIVED / AS CARRIER).
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.printedDateLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    // Agent contact stays above routing floor and below For Delivery label.
    expect(chrome.addressLines.every((l) => l.y >= 600)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 643)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.signatureBy).toBeNull();
  });

  it(
    'restores pin section borders and stamps For Delivery + parties + BL + carrier',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_45_CODE,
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

      expect(text).toMatch(/NON NEGOTIABLE/i);
      expect(text).toMatch(/B\/L No\./i);
      expect(text).toMatch(/HBL-F45-776-001/);
      expect(text).toMatch(/Shipper\/Exporter/i);
      expect(text).toMatch(/Consignee \(Complete Name/i);
      expect(text).toMatch(/Notify Party/i);
      expect(text).toMatch(/For Delivery of Goods, please apply to:/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/RECEIVED by the Carrier/i);
      expect(text).toMatch(/AS CARRIER \/ AGENTS FOR THE CARRIER/i);
      expect(text).toMatch(/Place of Receipt/i);
      expect(text).toMatch(/Vessel & Voyage Number/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/Printed Date\s*:/i);
      expect(text).not.toMatch(/Page\s+\d+\s+of\s+\d+/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');
      expect(text).not.toMatch(/4G\s*LOGISTICS/i);
      expect(text).not.toMatch(/AL NASER/i);
      // Pin has no DRAFT watermark (catalogue name only).
      expect(text).not.toMatch(/\bDRAFT\b/);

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

      // Delivery Agent org stays right of V 299.5.
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 640 && t.y > 610,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(300);
        expect(t.x + t.w).toBeLessThanOrEqual(575);
      }

      // BL value in chip.
      const blItems = items.filter((t) => /HBL-F45-776-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(400);
        expect(t.y).toBeGreaterThan(790);
      }

      // Carrier under Signed By.
      const carrier = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 45 && t.y > 30,
      );
      expect(carrier.length).toBeGreaterThanOrEqual(1);

      // For Delivery label survives.
      const delivery = items.filter((t) =>
        /For Delivery of Goods/i.test(t.str),
      );
      expect(delivery.length).toBeGreaterThanOrEqual(1);
      for (const t of delivery) {
        expect(t.x).toBeGreaterThanOrEqual(300);
        expect(t.y).toBeGreaterThan(640);
        expect(t.y).toBeLessThan(650);
      }

      // RECEIVED legal stays left of V 230.5 (was overflowing into middle columns).
      const legal = items.filter(
        (t) =>
          t.y >= FORMAT_45_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_45_LEGAL_CLIP.topY + 1 &&
          /RECEIVED|Carrier|transported|Bill of Lading|privileges|Merchant|surrendering|customs/i.test(
            t.str,
          ),
      );
      expect(legal.length).toBeGreaterThanOrEqual(2);
      for (const t of legal) {
        expect(t.x, `legal start ${t.str}`).toBeGreaterThanOrEqual(
          FORMAT_45_LEGAL_CLIP.x - 1,
        );
        expect(t.x + t.w, `legal end ${t.str}`).toBeLessThanOrEqual(229);
      }

      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');

      // Org logo slot stamps when logoUrl is provided (pin box @300×661).
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'FORMAT_45 must paint org logo when logoUrl set').toBeGreaterThanOrEqual(
        1,
      );

      const paths: number[][] = [];
      for (let i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.constructPath) continue;
        const args = ops.argsArray[i] as [number[], number[], number[]?];
        if (Array.isArray(args?.[1]) && args[1].length >= 4) paths.push(args[1]);
      }
      const hasRule = (a: number, b: number, c: number) =>
        paths.some((coords) => coords.includes(a) && coords.includes(b) && coords.includes(c));

      expect(hasRule(817.5, 20, 575), 'missing top H 817.5').toBe(true);
      expect(hasRule(796, 399.8, 575), 'missing BL chip floor H 796').toBe(true);
      expect(hasRule(735.5, 20, 300), 'missing consignee H 735.5').toBe(true);
      expect(hasRule(652.5, 20, 575), 'missing notify/agent H 652.5').toBe(true);
      expect(hasRule(564.5, 20, 575), 'missing routing floor H 564.5').toBe(true);
      expect(hasRule(93.5, 20, 575), 'missing legal floor H 93.5').toBe(true);
      expect(hasRule(299.5, 462, 817), 'missing party|agent V 299.5').toBe(true);
      expect(hasRule(400, 795.8, 817), 'missing BL chip V 400').toBe(true);
      expect(hasRule(230.5, 21, 225), 'missing legal|signature V 230.5').toBe(true);

      await doc.destroy();
    },
  );
});
