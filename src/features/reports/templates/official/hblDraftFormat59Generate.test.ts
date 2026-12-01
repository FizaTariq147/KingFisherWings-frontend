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
  FORMAT_59_DELIVERY_AGENT_LABEL,
  FORMAT_59_LEGAL_CLIP,
  FORMAT_59_LOGO_BOX,
  HBL_DRAFT_FORMAT_59_CODE,
} from './hblDraftFormat59';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format59-872',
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
  hblNo: 'HBL-F59-872-001',
  jobNumber: 'JOB-AE-11-59-00059',
  referenceNo: 'BK/59/0872',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_59 measured generate', () => {
  it('has measured face 595x842 and logo + issuer + left Delivery Agent chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_59_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_59_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_59_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_59_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_59_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_59_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_59_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany?.x).toBeCloseTo(386, 0);
    expect(chrome.issuerCompany?.y).toBeCloseTo(694, 0);
    expect(chrome.company?.x).toBeCloseTo(22, 0);
    expect(chrome.company?.y).toBeCloseTo(73.7, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 50)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 80)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x < 100)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(97.5, 0);
    expect(FORMAT_59_DELIVERY_AGENT_LABEL.y).toBeGreaterThan(chrome.company!.y);
  });

  it(
    'restores borders, wraps legal, stamps DRAFT/Delivery Agent/parties/BL/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_59_CODE,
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

      expect(text).toMatch(/MULTIMODAL TRANSPORT DOCUMENT/i);
      expect(text).toMatch(/HBL-F59-872-001/);
      expect(text).toMatch(/BK\/59\/0872/);
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/DELIVERY\s*AGENT/i);
      expect(text).toMatch(/Consignor/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify Address/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/FOR Zayan Logistics/i);
      expect(text).toMatch(/Authorised Signatory/i);
      expect(text).toMatch(/Taken in charge/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');
      expect(text).not.toMatch(/4G\s*LOGISTICS/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/MTO\s*\/\s*DGS/i);
      expect(text).not.toMatch(/MUMBAI--/i);
      expect(text).not.toMatch(/PLMAAJEA00081/i);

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

      const draft = items.filter((t) => /^DRAFT$/i.test(t.str.trim()));
      expect(draft.length).toBeGreaterThanOrEqual(1);
      for (const t of draft) {
        expect(t.x).toBeGreaterThan(450);
        expect(t.y).toBeGreaterThan(780);
      }

      const agentLabel = items.filter((t) =>
        /^DELIVERY\s*AGENT\s*:?$/i.test(t.str.trim()),
      );
      expect(agentLabel.length).toBeGreaterThanOrEqual(1);
      for (const t of agentLabel) {
        expect(t.x).toBeLessThan(100);
        expect(Math.abs(t.y - FORMAT_59_DELIVERY_AGENT_LABEL.y)).toBeLessThan(2);
      }

      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 80 && t.y > 60,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeLessThan(200);
      }

      const issuerOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y > 680 && t.y < 710 && t.x >= 360,
      );
      expect(issuerOrg.length).toBeGreaterThanOrEqual(1);

      const blItems = items.filter((t) => /HBL-F59-872-001/i.test(t.str));
      expect(blItems.length).toBeGreaterThanOrEqual(1);
      for (const t of blItems) {
        expect(t.x).toBeGreaterThanOrEqual(400);
        expect(t.y).toBeGreaterThan(760);
      }

      const refItems = items.filter((t) => /BK\/59\/0872/i.test(t.str));
      expect(refItems.length).toBeGreaterThanOrEqual(1);
      for (const t of refItems) {
        expect(t.x).toBeGreaterThanOrEqual(430);
        expect(t.y).toBeGreaterThan(745);
      }

      const legal = items.filter(
        (t) =>
          t.y >= FORMAT_59_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_59_LEGAL_CLIP.topY + 1 &&
          /Taken in charge|apparently|MTO|surrendered|witness|void/i.test(t.str),
      );
      expect(legal.length).toBeGreaterThanOrEqual(2);
      for (const t of legal) {
        expect(t.x).toBeGreaterThanOrEqual(FORMAT_59_LEGAL_CLIP.x - 2);
        expect(t.x + t.w).toBeLessThanOrEqual(575);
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

      expect(hasRule(805, 19.8, 575.3) || hasRule(805, 20, 575), 'missing outer top H 805').toBe(
        true,
      );
      expect(hasRule(532.5, 20, 575), 'missing routing H 532.5').toBe(true);
      expect(hasRule(140, 20, 575), 'missing freight top H 140').toBe(true);
      expect(hasRule(108.5, 19, 574) || hasRule(108.5, 20, 575), 'missing freight floor H 108.5').toBe(
        true,
      );
      expect(hasRule(299.5, 476, 804) || hasRule(299.5, 500, 804), 'missing party|agent V 299.5').toBe(
        true,
      );

      await doc.destroy();
    },
  );
});
