import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { BL_DRAFT_FORMAT_CODE } from '@/features/shared/bl-draft/generateBlDraftPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';

const LIVE = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyAddress: 'Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@zoyan.example',
  shipperLines: ['Hassan Ahmed', 'Peoples colony no 2, Faisalabad, Pakistan'],
  consigneeLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  notifyLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  hblNo: 'HBL-AE-112600024',
  jobNumber: 'JOB-AE-11-26-00024',
  pol: 'AEAUH',
  pod: 'AUABP',
  placeOfReceipt: 'AEAUH',
  portOfLoading: 'AEAUH',
  placeOfDelivery: 'AUABP',
  portOfDischarge: 'AUABP',
  numberOfBls: '1(ONE)',
  vesselFlight: 'CMA CGM / 9887',
  carrier: 'CMA CGM',
  pieces: '10',
  grossWeight: '100',
  measurement: '24.00',
  commodity: 'General merchandise',
  containerNo: 'ABCD1234567',
  sealNo: 'SL998877',
  containerType: "20' DC",
  marks: 'NIL MARKS',
  containersInWords: "ONE(1X20' DC) CONTAINER ONLY",
  incoterm: 'PREPAID',
  invoiceDate: '16-JAN-26',
  executedOn: '16-JAN-26',
  executedAt: 'AEAUH',
  printedBy: 'ops@zoyan.example',
};

async function pageText(
  doc: { getPage: (n: number) => Promise<{ getTextContent: () => Promise<{ items: unknown[] }> }> },
  pageNo: number,
) {
  const page = await doc.getPage(pageNo);
  const content = await page.getTextContent();
  return content.items.map((i) => (i && typeof i === 'object' && 'str' in i ? String((i as { str: string }).str) : '')).join(' ');
}

describe('HBL_DRAFT_REPORT_FORMAT_6 from-job draft', () => {
  it('is the from-job Bill of Lading draft format code', () => {
    expect(BL_DRAFT_FORMAT_CODE).toBe('HBL_DRAFT_REPORT_FORMAT_6');
    const face = getOfficialMeasuredFace(BL_DRAFT_FORMAT_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(2);
    expect(face!.widthPt).toBe(595);
    expect(Math.round(face!.heightPt)).toBe(842);
  });

  it(
    'generates face + Forwarder reverse (2 pages), Page 1 of 2, no Carrier T&C',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(BL_DRAFT_FORMAT_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(4000);
      const doc = await getDocument({
        data: new Uint8Array(await generated!.blob.arrayBuffer()),
      }).promise;
      expect(doc.numPages).toBe(2);

      const text = await pageText(doc, 1);
      expect(text).toMatch(/BILL OF LADING/i);
      expect(text).toMatch(/Hassan Ahmed/);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toContain('HBL-AE-112600024');
      expect(text).toMatch(/ABCD1234567/);
      expect(text).toMatch(/NIL MARKS/);
      expect(text).toMatch(/Page 1 of 2/);
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/ops@zoyan\.example|Prepared By/i);
      // Branding draws a single "By {company}" line — not a second bare company stamp.
      const byHits = text.match(/By Zoyan Logistics/g) || [];
      expect(byHits.length).toBeGreaterThanOrEqual(1);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/AL NASER|CEXP190150|VALVE MATERIALS|4G LOGISTICS|16-JAN-19/i);

      // Page 2 is pin reverse (image) — must not be Carrier BL_Terms text layer.
      const terms = await pageText(doc, 2);
      expect(terms).not.toMatch(/20\.\s*FIRE|31\.\s*SEVERABILITY|CONTAINER PACKED BY MERCHANT/i);
      // Image reverse typically has 0 extractable texts.
      expect(terms.replace(/\s+/g, '').length).toBeLessThan(80);

      await doc.destroy();
    },
  );

  it(
    'keeps NIL MARKS out of the Bill of Lading No. / top-right band',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        BL_DRAFT_FORMAT_CODE,
        {
          ...LIVE,
          containerNo: undefined,
          sealNo: undefined,
          containerType: undefined,
          containerRows: undefined,
          marks: 'NIL MARKS',
        },
        { purpose: 'generate' },
      );
      const doc = await getDocument({
        data: new Uint8Array(await generated!.blob.arrayBuffer()),
      }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items
        .filter((i): i is { str: string; transform: number[] } => 'str' in i && 'transform' in i)
        .map((i) => ({ str: i.str, x: i.transform[4] ?? 0, y: i.transform[5] ?? 0 }));
      // Container identity row is ~y 479; marks band ~y 436. NIL MARKS must not sit at cargo header row as container id with high y only.
      const nilAtContainerRow = items.filter(
        (i) => /NIL MARKS/i.test(i.str) && i.y > 460 && i.y < 500 && i.x < 160,
      );
      expect(nilAtContainerRow.length).toBe(0);
      const nilAtMarksBand = items.filter(
        (i) => /NIL MARKS/i.test(i.str) && i.y > 420 && i.y < 450 && i.x < 160,
      );
      expect(nilAtMarksBand.length).toBeGreaterThan(0);
      await doc.destroy();
    },
  );

  it(
    'does not put a job number into Bill of Lading No.',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        BL_DRAFT_FORMAT_CODE,
        {
          ...LIVE,
          hblNo: 'JBJOBFE112600016',
          jobNumber: 'JBJOBFE112600016',
        },
        { purpose: 'generate' },
      );
      const doc = await getDocument({
        data: new Uint8Array(await generated!.blob.arrayBuffer()),
      }).promise;
      expect(doc.numPages).toBe(2);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items
        .filter((i): i is { str: string; transform: number[] } => 'str' in i && 'transform' in i)
        .map((i) => ({ str: i.str, x: i.transform[4] ?? 0, y: i.transform[5] ?? 0 }));
      const blNoHits = items.filter(
        (i) => i.y > 760 && i.x > 280 && /JBJOBFE112600016/i.test(i.str),
      );
      expect(blNoHits.length).toBe(0);
      await doc.destroy();
    },
  );
});
