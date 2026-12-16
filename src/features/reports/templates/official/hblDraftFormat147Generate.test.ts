import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_147_LOGO_BOX,
  FORMAT_147_PIN_LINES_P1,
  FORMAT_147_PIN_LINES_P2,
  HBL_DRAFT_FORMAT_147_CODE,
  isFormat147LegalGlyph,
  isFormat147PinDemoGlyph,
} from './hblDraftFormat147';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hbl-format147-1359');

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const LIVE = {
  entityBound: true,
  companyName: 'Zayan Logistics',
  companyAddress: 'Zayan Hub Tower, Dubai Airport Free Zone, Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@zayan.example',
  logoUrl: TINY_PNG,
  shipperLines: [
    'Live Shipper LLC With Extremely Long Corporate Name For Wrap Test',
    'Chennai Road 12 Industrial Estate Phase Two',
    'Chennai, India',
  ],
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali Free Zone', 'Dubai, UAE'],
  notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
  hblNo: 'HBL-F147-1359-001',
  referenceNo: 'BK-F147-001',
  jobNumber: 'JOB-AE-11-147-00147',
  pol: 'CHENNAI, INDIA',
  pod: 'JEBEL ALI, UAE',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  netWeight: '17000',
  measurement: '24',
  commodity:
    'VALVE MATERIALS FOR MACHINERY PARTS INCLUDING SPARE COMPONENTS AND SEALED CARTONS AS DECLARED',
  marks: 'LOT 147 MARKS',
  containerNo: 'MSKU1470001',
  containerType: "20' DC",
  sealNo: 'SL147001',
  freightTermsNote: 'FREIGHT PREPAID',
  loadType: 'FCL',
  shippedOnBoardDate: '16-JAN-26',
  freightPayableAt: 'CHENNAI',
  numberOfBls: '0',
  executedAt: 'CHENNAI',
  executedOn: '28-JAN-26',
  printedBy: 'ops@zayan.example',
};

async function pdfText(bytes: Uint8Array): Promise<string> {
  const doc = await getDocument({ data: bytes.slice() }).promise;
  const parts: string[] = [];
  for (let p = 1; p <= doc.numPages; p += 1) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    parts.push(content.items.map((i) => ('str' in i ? i.str : '')).join(' '));
  }
  await doc.destroy();
  return parts.join(' ').replace(/\s+/g, ' ');
}

describe('HBL_DRAFT_REPORT_FORMAT_147 dedicated dynamic generate', () => {
  it('keeps measured face registry entry 595x842x2 and pin demo predicates', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_147_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_147_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_147_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_147_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_147_LOGO_BOX.y, 0);
    expect(FORMAT_147_PIN_LINES_P1).toHaveLength(33);
    expect(FORMAT_147_PIN_LINES_P2).toHaveLength(16);
    expect(isFormat147LegalGlyph(40, 120, 7)).toBe(true);
    expect(isFormat147PinDemoGlyph(24, 803.2, 7, 'ABCU9877666', 1)).toBe(true);
    expect(isFormat147PinDemoGlyph(24, 813.2, 7, 'CONTAINER. SEAL NO.', 1)).toBe(false);
  });

  it(
    'generates live ocean BL with growing wrap, KingFisher footer and no Fresa demo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(HBL_DRAFT_FORMAT_147_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const text = await pdfText(bytes);
      expect(text).toMatch(/OCEAN BILL OF LADING/i);
      expect(text).toMatch(/SHIPPER \/ EXPORTER/);
      expect(text).toMatch(/CONSIGNEE/);
      expect(text).toMatch(/NOTIFY/);
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/HBL-F147-1359-001/);
      expect(text).toMatch(/BK-F147-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Extremely Long Corporate Name/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Notify LLC/);
      expect(text).toMatch(/CHENNAI/);
      expect(text).toMatch(/JEBEL ALI/);
      expect(text).toMatch(/CMA CGM/);
      expect(text).toMatch(/LOT 147 MARKS/);
      expect(text).toMatch(/VALVE MATERIALS/);
      expect(text).toMatch(/SEALED CARTONS/);
      expect(text).toMatch(/MSKU1470001/);
      expect(text).toMatch(/FREIGHT PREPAID/i);
      expect(text).toMatch(/SHIPPED ON BOARD/);
      expect(text).toMatch(/16-JAN-26/);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/KingFisher Wings/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/PLMAAJEA/i);
      expect(text).not.toMatch(/ABCU9877666/);
    },
  );

  it(
    'unbound preview: no Fresa / demo party leak',
    { timeout: 60000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_DRAFT_FORMAT_147_CODE,
        { entityBound: false, companyName: 'Zayan Logistics', logoUrl: TINY_PNG },
        { purpose: 'preview' },
      );
      expect(generated?.blob.size).toBeGreaterThan(1500);
      const text = await pdfText(new Uint8Array(await generated!.blob.arrayBuffer()));
      expect(text).toMatch(/SHIPPER \/ EXPORTER/);
      expect(text).toMatch(/OCEAN BILL OF LADING/);
      expect(text).toMatch(/Sample Shipper LLC|Zayan Logistics/);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/PLMAAJEA/i);
    },
  );
});
