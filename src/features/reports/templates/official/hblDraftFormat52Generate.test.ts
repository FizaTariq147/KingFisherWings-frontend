import { hasRule as drawsRule } from '../../catalogue/__tests__/hasRule';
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
  FORMAT_52_DESTINATION_AGENT_CELL_TOP,
  FORMAT_52_DESTINATION_AGENT_LABEL,
  FORMAT_52_DESTINATION_AGENT_PIN_WIPE,
  FORMAT_52_LEGAL_CLIP,
  FORMAT_52_LOGO_BOX,
  HBL_DRAFT_FORMAT_52_CODE,
} from './hblDraftFormat52';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format52-804',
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
  hblNo: 'HBL-F52-804-001',
  jobNumber: 'JOB-AE-11-52-00052',
  referenceNo: 'BK/52/0804',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zayan.example',
};

describe('HBL_DRAFT_REPORT_FORMAT_52 measured generate', () => {
  it('has measured face 595x842 and logo + issuer + Destination Agent chrome (no Printed By)', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_52_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_52_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_52_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_52_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_52_LOGO_BOX.y, 0);
    expect(chrome.logo!.width).toBeCloseTo(FORMAT_52_LOGO_BOX.width, 0);
    expect(chrome.logo!.height).toBeCloseTo(FORMAT_52_LOGO_BOX.height, 0);
    expect(chrome.issuerCompany?.x).toBeCloseTo(380.1, 0);
    expect(chrome.issuerCompany?.y).toBeCloseTo(685.7, 0);
    expect(chrome.company?.x).toBeCloseTo(303, 0);
    expect(chrome.company?.y).toBeCloseTo(600, 0);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.pageLabel).toBeNull();
    expect(chrome.addressLines.every((l) => l.y >= 575)).toBe(true);
    expect(chrome.addressLines.every((l) => l.y < 607)).toBe(true);
    expect(chrome.addressLines.every((l) => l.x >= 301)).toBe(true);
    expect(chrome.signatureBy?.y).toBeCloseTo(82.7, 0);
    expect(
      FORMAT_52_DESTINATION_AGENT_PIN_WIPE.y + FORMAT_52_DESTINATION_AGENT_PIN_WIPE.height,
    ).toBeLessThanOrEqual(FORMAT_52_DESTINATION_AGENT_CELL_TOP);
  });

  it(
    'restores borders, wraps legal, stamps Destination Agent/parties/BL/logo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_52_CODE,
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

      expect(text).toMatch(/BILL OF LADING/i);
      expect(text).toMatch(/MULTI-MODAL TRANSPORT DOCUMENT/i);
      expect(text).toMatch(/HBL-F52-804-001/);
      expect(text).toMatch(/Destination Agent/i);
      expect(text).toMatch(/Shipper/i);
      expect(text).toMatch(/Consignee/i);
      expect(text).toMatch(/Notify Address/i);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/For Zayan Logistics/i);
      expect(text).toMatch(/Taken in charge/i);
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');
      expect(text).not.toMatch(/4G\s*LOGISTICS/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/MTO\s*\/\s*DGS/i);
      // The label is on the official form; the sample's registration number is not carried over.
      expect(text).not.toMatch(/MTO\/DGS|1544/i);
      expect(text).not.toMatch(/030093/);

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

      // Destination Agent label clear of H 622.5 (no pin @613.7 remnant ≥615).
      const agentLabel = items.filter((t) => /^Destination Agent$/i.test(t.str.trim()));
      expect(agentLabel.length).toBeGreaterThanOrEqual(1);
      expect(agentLabel.every((t) => t.y < 615)).toBe(true);
      const restamped = agentLabel.filter(
        (t) => Math.abs(t.y - FORMAT_52_DESTINATION_AGENT_LABEL.y) < 4,
      );
      expect(restamped.length).toBeGreaterThanOrEqual(1);
      for (const t of restamped) {
        expect(t.x).toBeGreaterThanOrEqual(301);
        expect(FORMAT_52_DESTINATION_AGENT_CELL_TOP - t.y).toBeGreaterThanOrEqual(
          FORMAT_52_DESTINATION_AGENT_LABEL.size + 1,
        );
      }

      // Destination Agent org right of V 299.5.
      const agentOrg = items.filter(
        (t) => /Zayan Logistics/i.test(t.str) && t.y < 610 && t.y > 575,
      );
      expect(agentOrg.length).toBeGreaterThanOrEqual(1);
      for (const t of agentOrg) {
        expect(t.x).toBeGreaterThanOrEqual(301);
      }

      const legal = items.filter(
        (t) =>
          t.y >= FORMAT_52_LEGAL_CLIP.bottomY - 1 &&
          t.y <= FORMAT_52_LEGAL_CLIP.topY + 1 &&
          /Taken in charge|apparently|MTO|surrendered|witness|void/i.test(t.str),
      );
      expect(legal.length).toBeGreaterThanOrEqual(2);
      for (const t of legal) {
        expect(t.x).toBeGreaterThanOrEqual(FORMAT_52_LEGAL_CLIP.x - 2);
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
      const hasRule = (a: number, b: number, c: number) => drawsRule(paths, a, b, c);

      expect(hasRule(792, 19.8, 575.3) || hasRule(792, 20, 575), 'missing title floor H 792').toBe(
        true,
      );
      expect(hasRule(622.5, 300, 575), 'missing Destination Agent floor H 622.5').toBe(true);
      expect(hasRule(549.5, 20, 575), 'missing routing H 549.5').toBe(true);
      expect(hasRule(185, 20, 575), 'missing charges top H 185').toBe(true);
      expect(hasRule(90.5, 20, 575), 'missing particulars floor H 90.5').toBe(true);
      expect(hasRule(299.5, 500, 792), 'missing party|agent V 299.5').toBe(true);

      await doc.destroy();
    },
  );
});
