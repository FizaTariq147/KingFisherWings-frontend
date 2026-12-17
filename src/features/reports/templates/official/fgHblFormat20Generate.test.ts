import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';

const CODE = 'FG_HBL_FORMAT_20';

const LIVE = {
  entityBound: true,
  companyName: 'King Fisher Wings LLC',
  companyAddress: 'QuickParcel hub - Dubai Airport Free Zone, Recipient - Khalifa, Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@kingfisher.example',
  shipperLines: ['Hassan Ahmed', 'Faisalabad, PK'],
  consigneeLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  notifyLines: ['Hafsa Anwaar'],
  billToLines: ['Hafsa Anwaar Trading LLC'],
  hblNo: 'HBL-J20-0001',
  bookingNo: 'BK-J20-7788',
  placeOfReceipt: 'AEAUH',
  portOfLoading: 'AEAUH',
  placeOfDelivery: 'PKKHI',
  portOfDischarge: 'PKKHI',
  vesselFlight: 'LIBRA / ATFG7',
  pieces: '4',
  grossWeight: '800',
  measurement: '12',
  commodity: 'Industrial valve machines',
  containerNo: 'CUD89304, FCIU828705',
  containerType: "20' DC",
  sealNo: 'SL998877',
  // marksFromJob fallback shape — must NOT double-print beside container rows.
  marks: 'CUD89304, FCIU828705',
  incoterm: 'PREPAID',
  freightTermsNote: 'PREPAID',
  loadType: 'FCL',
  numberOfBls: '3',
  executedAt: 'Dubai',
  executedOn: '17-DEC-26',
  shippedOnBoardDate: '15-DEC-26',
  remarks: 'Ocean freight',
  lines: [{ description: 'Ocean freight' }],
};

describe('FG_HBL_FORMAT_20 (HBL Draft Jasper 20)', () => {
  it(
    'stamps multi-container rows once, binds footer cells, no pin ZERO leftover',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(CODE, LIVE, { purpose: 'generate' });
      expect(generated?.blob.size).toBeGreaterThan(3000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/CUD89304/);
      expect(text).toMatch(/FCIU828705/);
      // Each container identity once (not marks column + stack + pin leftover).
      expect(text.match(/CUD89304/g)?.length).toBe(1);
      expect(text.match(/FCIU828705/g)?.length).toBe(1);

      // Top + bottom Bill of Lading No. from job (pin sample skipped when bound).
      expect(text).toMatch(/HBL-J20-0001/);
      expect(text.match(/HBL-J20-0001/g)?.length).toBeGreaterThanOrEqual(2);
      expect(text).toMatch(/BK-J20-7788/);

      // Footer labels must survive value wipes (not half-cut by white rects).
      expect(text).toMatch(/Place of Issue of B\/L/i);
      expect(text).toMatch(/Date of Issue of B\/L/i);
      expect(text).toMatch(/Freight Terms/i);
      expect(text).toMatch(/Shipped on Board Date/i);
      expect(text).toMatch(/Type of Service/i);
      expect(text).toMatch(/Number\s*&\s*Sequence of Original/i);

      expect(text).toMatch(/Industrial valve machines/i);
      expect(text).toMatch(/LIBRA/);
      expect(text).toMatch(/\bFCL\b/);
      expect(text).toMatch(/\bDubai\b/);
      expect(text).toMatch(/17-DEC-26/);
      expect(text).toMatch(/15-DEC-26/);
      expect(text).toMatch(/\b3\b/);
      expect(text).toMatch(/PREPAID/i);
      expect(text).toMatch(/Ocean freight/i);
      // Invoice Party falls back to consignee when billTo is not on the face map.
      expect(text).toMatch(/Hafsa Anwaar/);
      expect(text).not.toMatch(/0\s*\(\s*ZERO\s*\)/i);
      // Destination Agent hub — not mid-char "Khalif" stub.
      expect(text).toMatch(/QuickParcel hub/i);
      expect(text).not.toMatch(/Khalif[^a]|Free Zon[^e]/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      await doc.destroy();
    },
  );
});
