import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { ensureReportBrandingChrome, getReportBrandingSlots } from './brandingSlots';
import {
  FORMAT_149_LOGO_BOX,
  FORMAT_149_PIN_LINES,
  HBL_DRAFT_FORMAT_149_CODE,
  isFormat149PinDemoGlyph,
} from './hblDraftFormat149';

const OUT = path.resolve(process.cwd(), 'reports/qa/fresa-multi-format/hbl-format149-1365');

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
  hblNo: 'HBL-F149-1365-001',
  jobNumber: 'JOB-AE-11-149-00149',
  pol: 'CHENNAI, INDIA',
  pod: 'JEBEL ALI, UAE',
  placeOfReceipt: 'CHENNAI, INDIA',
  placeOfDelivery: 'JEBEL ALI, UAE',
  vesselFlight: 'CMA CGM / 9887',
  pieces: '125',
  grossWeight: '18000',
  measurement: '24',
  commodity:
    'VALVE MATERIALS FOR MACHINERY PARTS INCLUDING SPARE COMPONENTS AND SEALED CARTONS AS DECLARED',
  marks: 'LOT 149 MARKS',
  containerNo: 'MSKU1490001',
  containerType: "20' DC",
  sealNo: 'SL149001',
  freightTermsNote: "FREIGHT PREPAID\nALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  numberOfBls: '0',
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

describe('HBL_DRAFT_REPORT_FORMAT_149 dedicated dynamic generate', () => {
  it('keeps measured face registry entry 595x842x2 and pin demo predicates', () => {
    const face = getOfficialMeasuredFace(HBL_DRAFT_FORMAT_149_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);

    const raw = getReportBrandingSlots(HBL_DRAFT_FORMAT_149_CODE);
    const chrome = ensureReportBrandingChrome(raw, {
      code: HBL_DRAFT_FORMAT_149_CODE,
      widthPt: 595,
      heightPt: 842,
      rotateDeg: 0,
    });
    expect(chrome.logo).toBeTruthy();
    expect(chrome.logo!.x).toBeCloseTo(FORMAT_149_LOGO_BOX.x, 0);
    expect(chrome.logo!.y).toBeCloseTo(FORMAT_149_LOGO_BOX.y, 0);
    expect(FORMAT_149_PIN_LINES).toHaveLength(19);
    expect(isFormat149PinDemoGlyph(23, 751.5, 8, 'X')).toBe(true);
  });

  it(
    'generates live multimodal BL with growing wrap, KingFisher footer and no Fresa demo',
    { timeout: 90000 },
    async () => {
      fs.mkdirSync(OUT, { recursive: true });
      const generated = await generateCatalogLayoutPdf(HBL_DRAFT_FORMAT_149_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      fs.writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const text = await pdfText(bytes);
      expect(text).toMatch(/MULTIMODAL TRANSPORTATION/i);
      expect(text).toMatch(/Shipper \/ Consignor/);
      expect(text).toMatch(/Consignee/);
      expect(text).toMatch(/Notify/);
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/HBL-F149-1365-001/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/Extremely Long Corporate Name/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/CHENNAI/);
      expect(text).toMatch(/JEBEL ALI/);
      expect(text).toMatch(/VALVE MATERIALS/);
      expect(text).toMatch(/SEALED CARTONS/);
      expect(text).toMatch(/MSKU1490001/);
      expect(text).toMatch(/DESTINATION CHARGES/i);
      expect(text).toMatch(/Zayan Logistics/);
      expect(text).toMatch(/KingFisher Wings/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/4G LOGISTICS/i);
      expect(text).not.toMatch(/PLMAAJEA/i);
    },
  );
});
