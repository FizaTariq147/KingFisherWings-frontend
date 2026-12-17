import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  generateCatalogLayoutPdf,
  prefersDedicatedClientPdfOverPack,
} from './generateCatalogLayoutPdf';
import { isProofOfDeliveryReportFormatCode } from './generateProofOfDeliveryReportFormatPdf';

const LIVE = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyAddress: 'Dubai, UAE',
  companyPhone: '+971541266616',
  shipperLines: ['Hassan Ahmed', 'Faisalabad, Pakistan'],
  consigneeLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  notifyLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  hblNo: 'XYZ98630',
  jobNumber: 'JOB-AE-11-26-00024',
  placeOfReceipt: 'AEAMU',
  portOfLoading: 'AEAMU',
  placeOfDelivery: 'ATFG7',
  portOfDischarge: 'ATFG7',
  pol: 'AEAMU',
  pod: 'ATFG7',
  vesselFlight: 'LIBRA / 12W',
  carrier: 'LIBRA',
  pieces: '2',
  grossWeight: '200',
  measurement: '0.66',
  commodity: 'machines',
  containerNo: 'CUD89304, FCIU828705',
  containerType: "20' DC",
  sealNo: 'SL112233',
  marks: 'NIL MARKS',
  incoterm: 'CIF',
  executedAt: 'AEAMU',
};

const BATCH = [
  'FG_PROOF_OF_DELIVERY',
  'FG_HBL_HKG',
  'FG_HBL_FORMAT_1',
  'FG_HBL_FORMAT_10',
  'FG_HBL_MAGICLOGISYS',
  'FG_HBL_FORMAT_16',
  'FG_HBL_FORMAT_20',
  'HBL_DRAFT_REPORT_FORMAT_23',
  'HBL_DRAFT_REPORT_FORMAT_29',
] as const;

describe('job-bound SEA FREIGHT batch (no layout change)', () => {
  it('routes FG Proof Of Delivery through dedicated PoD face', () => {
    expect(isProofOfDeliveryReportFormatCode('FG_PROOF_OF_DELIVERY')).toBe(true);
    expect(prefersDedicatedClientPdfOverPack('FG_PROOF_OF_DELIVERY')).toBe(true);
  });

  it.each(BATCH)(
    '%s fills live job fields without Fresa demo',
    { timeout: 120000 },
    async (code) => {
      expect(prefersDedicatedClientPdfOverPack(code)).toBe(true);
      const generated = await generateCatalogLayoutPdf(code, LIVE, { purpose: 'generate' });
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/DEMO-SHIPPER|DEMO STEEL|NSAJED85630124277/i);
      // Live identity + routing / cargo must appear when the job is bound.
      expect(text).toMatch(/Hassan Ahmed|Zoyan Logistics|XYZ98630|CUD89304|AEAMU|LIBRA|machines/i);
      await doc.destroy();
    },
  );
});
