import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';

const CODE = 'FG_HBL_FORMAT_16';

const LIVE = {
  entityBound: true,
  companyName: 'King Fisher Wings LLC',
  companyAddress: 'Dubai, UAE',
  shipperLines: ['Hassan Ahmed', 'Faisalabad, PK'],
  consigneeLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  hblNo: 'HBL-J16-0001',
  placeOfReceipt: 'AEAUH',
  portOfLoading: 'AEAUH',
  placeOfDelivery: 'PKKHI',
  portOfDischarge: 'PKKHI',
  vesselFlight: 'LIBRA / ATFG7',
  pieces: '2',
  grossWeight: '200',
  measurement: '0.66',
  commodity: 'Industrial valve machines for export packing',
  containerNo: 'CUD89304, FCIU828705',
  containerType: "20' DC",
  sealNo: 'SL112233',
  marks: 'AS ADDRESSED',
  incoterm: 'PREPAID',
};

describe('FG_HBL_FORMAT_16 (HBL Draft Jasper 16)', () => {
  it(
    'keeps routing/cargo intact without mid-word clip after section restroke',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(CODE, LIVE, { purpose: 'generate' });
      expect(generated?.blob.size).toBeGreaterThan(3000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/CUD89304/);
      expect(text).toMatch(/FCIU828705/);
      expect(text).toMatch(/Industrial valve machines/i);
      expect(text).toMatch(/LIBRA/);
      expect(text).not.toMatch(/Industrial valv[^e]|United Ara[^b]/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      await doc.destroy();
    },
  );
});
