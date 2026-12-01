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
  FORMAT_66_LEGAL_CLIP,
  FORMAT_66_LOGO_BOX,
  HBL_DRAFT_FORMAT_66_CODE,
} from './hblDraftFormat66';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format66-916',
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
  hblNo: 'HBL-F66-916-001',
  jobNumber: 'JOB-AE-11-66-00066',
  referenceNo: 'BK/66/0916',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 897',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_66 measured generate', () => {
  it('has measured face 595x862 and Delivery Agent chrome (logo, no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_66_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(862);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_66_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_66_CODE,
      widthPt: 595,
      heightPt: 862,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_66_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_66_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_66_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_66_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(299, 0);
    expect(chrome.company?.y).toBeCloseTo(716.5, 0);
    expect(chrome.signatureBy).toBeNull();
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 680)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 725)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 297)).toBe(true);
  });

  it(
    'restores borders, wraps Received legal, stamps DRAFT/parties/BL/Ref/Delivery Agent',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_66_CODE,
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

      expect(text).toMatch(/\bDRAFT\b/);
      expect(text).toMatch(/BILL OF LADING/i);
      expect(text).toMatch(/Exporter/i);
      expect(text).toMatch(/CONSIGNEE/i);
      expect(text).toMatch(/NOTIFY PARTY/i);
      expect(text).toMatch(/DELIVERY AGENT/i);
      expect(text).toMatch(/HBL-F66-916-001/);
      expect(text).toMatch(/BK\/66\/0916/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/AS AGENT FOR THE CARRIER/i);
      expect(text).toMatch(/Received by carrier/i);
      expect(text).toMatch(/IN WITNESS WHEREOF/i);
      expect(text).toMatch(/DATED AT/i);
      expect(text).toMatch(/PRE-CARRIER|EXPORTING CARRIER|PORT OF/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text).not.toMatch(/PLMAAJEA00081/i);
      expect(text).not.toMatch(/MBLCOPY87667888/i);
      expect(text).not.toMatch(/4G\s*LOGISTICS/i);
      expect(text).not.toMatch(/\bBy Zayan Logistics\b/i);
      expect(text).not.toMatch(/\bFor Zayan Logistics\b/i);

      type TextItem = { str: string; x: number; y: number; w: number; fontSize: number };
      const items: TextItem[] = content.items
        .filter((item) => 'str' in item && item.str)
        .map((item) => {
          const tr = (item as { transform: number[] }).transform;
          return {
            str: String((item as { str: string }).str),
            x: Number(tr[4]),
            y: Number(tr[5]),
            w: Number((item as { width?: number }).width || 0),
            fontSize: Math.abs(Number(tr[3] || tr[0] || FORMAT_66_LEGAL_CLIP.size)),
          };
        });

      const blItems = items.filter((t) => /HBL-F66-916-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(430);
        expect(t.y).toBeGreaterThan(770);
      }

      const refItems = items.filter((t) => /BK\/66\/0916/i.test(t.str));
      expect(refItems.length).toBeGreaterThanOrEqual(1);
      for (const t of refItems) {
        expect(t.x).toBeGreaterThanOrEqual(290);
        expect(t.y).toBeGreaterThan(740);
        expect(t.y).toBeLessThan(760);
      }

      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 725 && t.y > 700,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(297);
      }

      expect(text).toMatch(/FREIGHT RATES/i);
      expect(text).toMatch(/\bBY\b/);
      expect(text).toMatch(/SUBJECT TO CORRECTION/i);
      expect(text).toMatch(/\bPREPAID\b/);
      expect(text).toMatch(/\bCOLLECT\b/);

      const legal = items.filter(
        (t) =>
          t.y >= FORMAT_66_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_66_LEGAL_CLIP.topY + 1 &&
          t.x >= FORMAT_66_LEGAL_CLIP.x - 2 &&
          /Received by carrier|arrangement of|where stated|otherwise stated|delivery, whichever|set out on reverse|lading\.|IN WITNESS WHEREOF|accomplished the others|shall be void/i.test(
            t.str,
          ),
      );
      expect(legal.length).toBeGreaterThanOrEqual(2);
      for (const t of legal) {
        expect(t.x).toBeGreaterThanOrEqual(FORMAT_66_LEGAL_CLIP.x - 2);
        expect(t.x + t.w).toBeLessThanOrEqual(575);
      }

      // Consecutive legal/freight-band baselines must not collapse (gap ≥ fontSize).
      const bandItems = items.filter(
        (t) =>
          t.x >= 290 &&
          t.y >= 110 &&
          t.y <= 245 &&
          !/^MO$|^DAY$|^YEAR$|^SERIAL/i.test(t.str.trim()),
      );
      const uniqueYs = [...new Set(bandItems.map((t) => Math.round(t.y * 10) / 10))].sort(
        (a, b) => b - a,
      );
      expect(uniqueYs.length).toBeGreaterThanOrEqual(4);
      for (let i = 0; i < uniqueYs.length - 1; i++) {
        const gap = uniqueYs[i] - uniqueYs[i + 1];
        const atY = bandItems.filter((t) => Math.abs(t.y - uniqueYs[i]) < 0.15);
        const minSize = Math.min(
          ...atY.map((t) => t.fontSize),
          FORMAT_66_LEGAL_CLIP.size,
        );
        expect(
          gap,
          `collapsed baselines ${uniqueYs[i]} → ${uniqueYs[i + 1]} gap=${gap}`,
        ).toBeGreaterThanOrEqual(minSize);
      }

      const asAgent = items.filter((t) => /AS AGENT FOR THE CARRIER/i.test(t.str));
      expect(asAgent.length).toBe(1);
      expect(asAgent[0].y).toBeCloseTo(116.5, 0);

      const byLabel = items.filter(
        (t) => /^BY$/i.test(t.str.trim()) && t.x >= 290 && t.y < 160,
      );
      expect(byLabel.length).toBeGreaterThanOrEqual(1);

      const freight = items.filter((t) => /FREIGHT RATES/i.test(t.str));
      expect(freight.length).toBeGreaterThanOrEqual(1);
      for (const t of freight) {
        expect(t.x).toBeLessThan(100);
        expect(t.y).toBeGreaterThan(220);
        expect(t.y).toBeLessThan(240);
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

      expect(hasRule(801, 20, 575), 'missing top H 801').toBe(true);
      expect(hasRule(735.5, 20, 575), 'missing consignee/agent H 735.5').toBe(true);
      expect(hasRule(504.8, 20, 575), 'missing cargo header H 504.8').toBe(true);
      expect(hasRule(261, 20, 575), 'missing freight/legal H 261').toBe(true);
      expect(hasRule(297, 505, 735), 'missing party|agent V 297').toBe(true);

      await doc.destroy();
    },
  );
});
