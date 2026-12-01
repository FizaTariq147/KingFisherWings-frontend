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
  FORMAT_51_DELIVERY_AGENT_CELL_TOP,
  FORMAT_51_DELIVERY_AGENT_LABEL,
  FORMAT_51_DELIVERY_AGENT_PIN_WIPE,
  FORMAT_51_LEGAL_CLIP,
  FORMAT_51_LOGO_BOX,
  HBL_DRAFT_FORMAT_51_CODE,
} from './hblDraftFormat51';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format51-790',
);

/** 1×1 PNG — proves logo slot paints when logoUrl is present. */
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
  hblNo: 'HBL-F51-790-001',
  jobNumber: 'JOB-AE-11-51-00051',
  referenceNo: 'BK/51/0790',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9807',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_51 measured generate', () => {
  it('has measured face 595x842 and logo + Delivery Agent chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_51_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_51_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_51_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_51_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_51_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_51_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_51_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany).toBeNull();
    expect(chrome.company?.x).toBeCloseTo(304, 0);
    expect(chrome.company?.y).toBeCloseTo(552, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 520)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 550)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(98.5, 0);
    expect(FORMAT_51_DELIVERY_AGENT_PIN_WIPE.y + FORMAT_51_DELIVERY_AGENT_PIN_WIPE.height).toBeLessThanOrEqual(
      FORMAT_51_DELIVERY_AGENT_CELL_TOP,
    );
  });

  it(
    'restores borders, wraps mid-right Received legal, stamps Delivery Agent/parties/MTD/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_51_CODE,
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

      expect(text).toMatch(/MULTIMODAL TRANSPORT DOCUMENT/i);
      expect(text).toMatch(/HBL-F51-790-001/);
      expect(text).toMatch(/Delivery Agent/i);
      expect(text).toMatch(/Shipper\s*\/\s*Consignor/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify Party/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/Received in apparent good order/i);
      expect(text).toMatch(/FOR Zayan Logistics/i);
      expect(text).toMatch(/Authorised Signatory/i);
      expect(text).toMatch(/AS AGENTS FOR THE CARRIER/i);
      expect(text).toMatch(/Place and Date of issue/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/Printed Date\s*:/i);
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

      // Pin Delivery Agent @567.5 must not remain; restamp @561 with headroom under H 576.5.
      const agentLabel = items.filter((t) => /^Delivery Agent$/i.test(t.str.trim()));
      expect(agentLabel.length).toBeGreaterThanOrEqual(1);
      expect(agentLabel.every((t) => t.y < 566)).toBe(true);
      const restampedLabel = agentLabel.filter(
        (t) => Math.abs(t.y - FORMAT_51_DELIVERY_AGENT_LABEL.y) < 1,
      );
      expect(restampedLabel.length).toBeGreaterThanOrEqual(1);
      for (const t of restampedLabel) {
        expect(t.x).toBeGreaterThanOrEqual(301);
        expect(t.y).toBeLessThanOrEqual(563);
        expect(t.y).toBeGreaterThan(552);
        // Visual headroom under cell top ≥ fontSize+1.
        expect(FORMAT_51_DELIVERY_AGENT_CELL_TOP - t.y).toBeGreaterThanOrEqual(
          FORMAT_51_DELIVERY_AGENT_LABEL.size + 1,
        );
        expect(t.y + FORMAT_51_DELIVERY_AGENT_LABEL.size).toBeLessThan(
          FORMAT_51_DELIVERY_AGENT_CELL_TOP,
        );
      }

      // Delivery Agent org right of V 300.5 (nudged stack under label @561).
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 560 && t.y > 525,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(301);
        expect(t.x + t.w).toBeLessThanOrEqual(575);
      }

      // MTD value in chip.
      const mtdItems = items.filter((t) => /HBL-F51-790-001/i.test(t.str));
      expect(mtdItems.length).toBeGreaterThanOrEqual(1);
      for (const t of mtdItems) {
        expect(t.x).toBeGreaterThanOrEqual(440);
        expect(t.y).toBeGreaterThan(760);
      }

      // Mid-right Received legal above Delivery Agent.
      const legal = items.filter(
        (t) =>
          t.y >= FORMAT_51_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_51_LEGAL_CLIP.topY + 1 &&
          /Received|apparent|Consignees|surrendered|WITNESS|void/i.test(t.str),
      );
      expect(legal.length).toBeGreaterThanOrEqual(3);
      for (const t of legal) {
        expect(t.x, `legal start ${t.str}`).toBeGreaterThanOrEqual(
          FORMAT_51_LEGAL_CLIP.x - 1,
        );
        expect(t.x + t.w, `legal end ${t.str}`).toBeLessThanOrEqual(575);
        expect(t.y, `legal above agent ${t.str}`).toBeGreaterThan(
          FORMAT_51_DELIVERY_AGENT_LABEL.y,
        );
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

      expect(hasRule(804.5, 20, 575), 'missing title floor H 804.5').toBe(true);
      expect(hasRule(653.5, 300, 575), 'missing legal cell floor H 653.5').toBe(true);
      expect(hasRule(576.5, 20, 575), 'missing agent/routing H 576.5').toBe(true);
      expect(hasRule(519.5, 20, 575), 'missing routing floor H 519.5').toBe(true);
      expect(hasRule(140, 20, 575) || hasRule(140, 20, 575.0), 'missing freight top H 140').toBe(
        true,
      );
      expect(hasRule(108.5, 19, 574), 'missing freight floor H 108.5').toBe(true);
      expect(hasRule(300.5, 493, 805), 'missing party|agent V 300.5').toBe(true);

      await doc.destroy();
    },
  );
});
