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
    'generates face + official BL Terms (2 pages), matching A4 page size',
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
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/ops@zoyan\.example|Prepared By/i);
      // The company signs on the "By" line.
      const runs = (await (await doc.getPage(1)).getTextContent()).items.flatMap((i) => ('str' in i ? [{ str: i.str.trim(), y: Number(i.transform[5]) }] : []));
      const by = runs.find((r) => r.str === 'By');
      expect(by).toBeDefined();
      expect(runs.some((r) => r.str === 'Zoyan Logistics' && Math.abs(r.y - by!.y) < 2)).toBe(true);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/AL NASER|CEXP190150|VALVE MATERIALS|4G LOGISTICS|16-JAN-19/i);

      const page2 = await doc.getPage(2);
      const viewport = page2.getViewport({ scale: 1 });
      expect(Math.round(viewport.width)).toBe(595);
      expect(Math.round(viewport.height)).toBe(842);
      const terms = await pageText(doc, 2);
      expect(terms).toMatch(/DEFINITION|Carrier|Bill of Lading/i);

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
      const text = await pageText(doc, 1);
      // Dedicated Format-6 cargo column pairs container identity with marks; NIL MARKS
      // must still appear when there is no real marks text (not only as a BL chip).
      expect(text).toMatch(/NIL MARKS/);
      expect(text).not.toMatch(/Bill of Lading No\.\s*NIL MARKS/i);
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
      const text = await pageText(doc, 1);
      // Dedicated face omits JB… from the Bill of Lading No. label value when it is a job id.
      const blSection = text.match(/Bill of Lading No\.\s*(\S+)/i);
      if (blSection) {
        expect(blSection[1]).not.toMatch(/^JB/i);
      }
      await doc.destroy();
    },
  );

  it(
    'prints each container once when marks only echo container nos',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        BL_DRAFT_FORMAT_CODE,
        {
          ...LIVE,
          marks: 'CUD89304, FCIU828705, FCIU828705',
          containerNo: 'CUD89304, FCIU828705',
          sealNo: '',
          containerType: "20' DC",
          placeOfReceipt: 'Abu Dhabi Free Zone Long Port Name',
          portOfLoading: 'Abu Dhabi Free Zone Long Port Name',
          vesselFlight: 'CMA CGM JACQUES SAADE / 9887W',
          commodity: 'General merchandise including industrial spare parts',
        },
        { purpose: 'generate' },
      );
      const doc = await getDocument({
        data: new Uint8Array(await generated!.blob.arrayBuffer()),
      }).promise;
      const text = await pageText(doc, 1);
      expect(text.match(/CUD89304/g)?.length).toBe(1);
      expect(text.match(/FCIU828705/g)?.length).toBe(1);
      expect(text).not.toMatch(/CUD89304,\s*FCIU828705/);
      expect(text).toMatch(/Abu Dhabi/);
      expect(text).toMatch(/CMA\s*CGM/);
      expect(text).toMatch(/NIL MARKS|General merchandise/i);
      await doc.destroy();
    },
  );
});
