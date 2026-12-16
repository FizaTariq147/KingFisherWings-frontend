import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_148_LETTERHEAD_FLOOR,
  FORMAT_148_LOGO_BOX,
  FORMAT_148_PIN_LINES,
  HBL_DRAFT_FORMAT_148_CODE,
  isFormat148PinDemoGlyph,
} from './hblDraftFormat148';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hbl-format148-1361');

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
    'Chennai Road 12',
    'Chennai, India',
  ],
  consigneeLines: ['Live Consignee LLC', 'Jebel Ali Free Zone', 'Dubai, UAE'],
  notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
  hblNo: 'HBL-F148-1361-001',
  jobNumber: 'JOB-AE-11-148-00148',
  pol: 'CHENNAI, INDIA',
  pod: 'JEBEL ALI, UAE',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  measurement: '24',
  commodity:
    'VALVE MATERIALS FOR MACHINERY PARTS INCLUDING SPARE COMPONENTS AND SEALED CARTONS AS DECLARED',
  marks: 'LOT 148 MARKS',
  containerNo: 'MSKU1480001',
  containerType: "20' DC",
  sealNo: 'SL148001',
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

describe('HBL_DRAFT_REPORT_FORMAT_148 dedicated dynamic generate', () => {
  it('keeps measured face registry entry 595x842x1 and pin demo predicates', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_148_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(1);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_148_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_148_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_148_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_148_LOGO_BOX.y, 0);
    expect(chrome.addressLines.every((l) => l.y >= FORMAT_148_LETTERHEAD_FLOOR)).toBe(true);
    expect(FORMAT_148_PIN_LINES).toHaveLength(23);
    expect(isFormat148PinDemoGlyph(22, 782.5, 8, 'X')).toBe(true);
  });

  it(
    'generates live combined BL with growing wrap, KingFisher footer and no Fresa demo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(HBL_DRAFT_FORMAT_148_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const text = await pdfText(bytes);
      expect(text).toMatch(/BILL OF LADING/i);
      expect(text).toMatch(/Combined Transport/i);
      expect(text).toMatch(/Shipper/);
      expect(text).toMatch(/Consignee/);
      expect(text).toMatch(/Notify/);
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/HBL-F148-1361-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Extremely Long Corporate Name/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/CHENNAI/);
      expect(text).toMatch(/JEBEL ALI/);
      expect(text).toMatch(/VALVE MATERIALS/);
      expect(text).toMatch(/SEALED CARTONS/);
      expect(text).toMatch(/MSKU1480001/);
      expect(text).toMatch(/FREIGHT PREPAID|PREPAID/i);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/KingFisher Wings/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/PLMAAJEA/i);
    },
  );
});
