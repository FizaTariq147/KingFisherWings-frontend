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
import { FG_HBL_FORMAT_20_CODE } from './fgHblFormat20/fgHblFormat20.types';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/hbl-format20-613',
);

const LIVE = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyAddress: 'Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@zoyan.example',
  shipperLines: ['Live Shipper LLC', 'Chennai, India'],
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali, UAE'],
  notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
  hblNo: 'HBL-F20-613-001',
  jobNumber: 'JOB-AE-11-26-00020',
  bookingNo: 'BK/20/0613',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  commodity: 'VALVE MATERIALS',
  marks: 'NIL MARKS',
  printedBy: 'ops@zoyan.example',
};

describe('FG_HBL_FORMAT_20 measured generate', () => {
  it('has measured face 595x842 x1 and no-logo chrome slots', () => {
    const face = getOfficialMeasuredFace(FG_HBL_FORMAT_20_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(FG_HBL_FORMAT_20_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: FG_HBL_FORMAT_20_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeNull();
    expect(chrome.company?.x).toBeGreaterThanOrEqual(300);
    expect(chrome.company?.y).toBeGreaterThan(570);
    expect(chrome.company?.y).toBeLessThan(620);
    expect(chrome.footer.printedByLabel).toBeNull();
    expect(chrome.footer.printedByValue).toBeNull();
    expect(chrome.footer.pageLabel).toBeTruthy();
    // Tariff disclaimer must not be an address wipe target.
    expect(chrome.addressLines.every((l) => l.y >= 546)).toBe(true);
  });

  it(
    'restores pin section borders and Destination Agent / footer chrome',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(FG_HBL_FORMAT_20_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(4000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/BOOKING\s*NO/i);
      expect(text).toMatch(/Bill of Lading No/i);
      expect(text).toMatch(/Destination Agent/i);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/Place of Issue of B\/L/i);
      expect(text).toMatch(/Date of Issue of B\/L/i);
      expect(text).toMatch(/Type of Service/i);
      expect(text).toMatch(/Number\s*&?\s*Sequence of Original/i);
      expect(text).toMatch(/Freight Terms/i);
      expect(text).toMatch(/Signed for/i);
      expect(text).toMatch(/Bill of Lading Number/i);
      expect(text).toMatch(/Page 1 of 1/i);
      // Pin has no Printed By / Printed Date strip.
      expect(text).not.toMatch(/Printed By\s*:/i);
      expect(text).not.toMatch(/Printed Date\s*:/i);
      expect(text.toLowerCase()).not.toContain('fresa demo');
      expect(text.toLowerCase()).not.toContain('fresatechnologies');

      // No invented logo.
      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const imageOps = ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length;
      expect(imageOps, 'no logo glyph for FG_HBL_FORMAT_20').toBe(0);

      // Section grid restroked after branding wipes (pin rpm_ref_613).
      const paths: number[][] = [];
      for (let i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.constructPath) continue;
        const args = ops.argsArray[i] as [number[], number[], number[]?];
        if (Array.isArray(args?.[1]) && args[1].length >= 4) paths.push(args[1]);
      }
      const hasRule = (a: number, b: number, c: number) =>
        paths.some((coords) => coords.includes(a) && coords.includes(b) && coords.includes(c));

      expect(hasRule(770.5, 20, 575), 'missing top H 770.5').toBe(true);
      expect(hasRule(622.5, 20, 575), 'missing Notify top H 622.5').toBe(true);
      expect(hasRule(544.5, 20, 575), 'missing Notify/routing H 544.5').toBe(true);
      expect(hasRule(197.5, 20, 575), 'missing charges top H 197.5').toBe(true);
      expect(hasRule(169.5, 20, 299), 'missing Place of Issue floor H 169.5').toBe(true);
      expect(hasRule(141.5, 20, 300), 'missing Date of Issue floor H 141.5').toBe(true);
      expect(hasRule(112.5, 20, 575), 'missing charges/signature floor H 112.5').toBe(true);
      expect(hasRule(298.5, 458, 770), 'missing party|agent V 298.5').toBe(true);
      expect(hasRule(299.5, 113, 225), 'missing Place|Signed V 299.5').toBe(true);
      expect(hasRule(159.5, 113, 197), 'missing Type|Place V 159.5').toBe(true);
      expect(hasRule(20, 112.5, 770.5), 'missing outer left V 20').toBe(true);
      expect(hasRule(575, 112.5, 770.5), 'missing outer right V 575').toBe(true);

      await doc.destroy();
    },
  );
});
