import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from '../generateOfficialMeasuredPdf';

const CODE = 'HBL_DRAFT_REPORT_FORMAT_25';
const OUT = 'tools/tmp-f25-routing';

const LIVE = {
  entityBound: true,
  companyName: 'King Fisher Wings Logistics',
  companyAddress: 'Dubai',
  companyPhone: '+9710000000',
  companyEmail: 'ops@example.com',
  printedBy: 'ops@example.com',
  hblNo: 'HBL-F25-0001',
  bookingNo: 'BK-F25-0001',
  referenceNo: 'MBL-F25-0001',
  jobNumber: 'JOB/FE/11/26/00025',
  shipperLines: ['Live Shipper LLC'],
  consigneeLines: ['Live Consignee SA'],
  notifyLines: ['Live Notify'],
  placeOfReceipt: 'CHENNAI (EX MADRAS), INDIA',
  portOfLoading: 'CHENNAI (EX MADRAS), INDIA',
  portOfDischarge: 'JEBEL ALI, UNITED ARAB EMIRATES',
  placeOfDelivery: 'JEBEL ALI, UNITED ARAB EMIRATES',
  vesselFlight: 'MSC LORETO / 0XYZ1',
  loadType: 'FCL',
  preCarriage: 'Truck',
  marks: 'MK-25',
  containerNo: 'CUD89304, FCIU828705, TGHU3344556, MSKU1122334',
  containerType: "20' DC",
  sealNo: 'SL112233',
  pieces: '40',
  commodity: 'VALVE MATERIALS FOR MACHINERY PARTS',
  grossWeight: '18000',
  measurement: '24',
  freightTermsNote: 'PREPAID',
  numberOfBls: '3(THREE)',
  executedAt: 'Dubai',
  executedOn: '17-DEC-26',
};

describe('HBL_DRAFT_REPORT_FORMAT_25 routing + cargo bind', () => {
  it(
    'stamps POR/POL/POD/marks/goods once — no duplicated container pile-up',
    { timeout: 90000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const result = await generateOfficialMeasuredPdf(CODE, LIVE);
      const bytes = new Uint8Array(await result.blob.arrayBuffer());
      writeFileSync(`${OUT}/${CODE}-routing.pdf`, bytes);
      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items
        .filter((i) => 'str' in i && String(i.str).trim())
        .map((i) => ('str' in i ? i.str : ''))
        .join(' ');

      expect(text).toMatch(/CHENNAI/);
      expect(text).toMatch(/JEBEL ALI/);
      expect(text).toMatch(/UNITED ARAB EMIRATES/);
      expect(text).toMatch(/MSC LORETO/i);
      expect(text).toMatch(/MK-25/i);
      expect(text).toMatch(/CUD89304/);
      expect(text).toMatch(/FCIU828705/);
      expect(text).toMatch(/TGHU3344556/);
      expect(text).toMatch(/MSKU1122334/);
      expect(text).toMatch(/20'\s*DC/);
      expect(text).toMatch(/SL112233/);
      expect(text).toMatch(/VALVE MATERIALS/i);
      expect(text).toMatch(/HBL-F25-0001/i);
      expect(text).toMatch(/3\(THREE\)/);
      expect(text).toMatch(/Dubai/);
      // Section labels survive value wipes.
      expect(text).toMatch(/VESSEL VOYAGE/i);
      expect(text).toMatch(/PLACE OF RECEIPT/i);
      expect(text).toMatch(/PORT OF LOADING/i);
      expect(text).toMatch(/MARKS & Nos \/ CONTAINER Nos/i);
      expect(text).toMatch(/No OF ORIGINAL B\/Ls/i);
      expect(text).toMatch(/FREIGHT PAYABLE AT/i);
      expect(text).toMatch(/PLACE AND DATE OF ISSUE/i);
      // Each container identity appears once (not marks-fallback + stack).
      expect(text.match(/CUD89304/g)?.length).toBe(1);
      expect(text.match(/FCIU828705/g)?.length).toBe(1);
      expect(text.match(/TGHU3344556/g)?.length).toBe(1);
      expect(text.match(/MSKU1122334/g)?.length).toBe(1);
      expect(text).not.toMatch(/NIL MARKS/i);
      expect(text).not.toMatch(/125\s*PACKAGES/i);
      expect(text).not.toMatch(/STC:\s*VALVE/i);
      expect(text).not.toMatch(/SL345567|SL3455689|ABCU9877666/i);
      await doc.destroy();
    },
  );

  it(
    'container-only marks fallback does not double-print container nos',
    { timeout: 90000 },
    async () => {
      const result = await generateOfficialMeasuredPdf(CODE, {
        ...LIVE,
        marks: 'CUD89304, FCIU828705',
      });
      const bytes = new Uint8Array(await result.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items
        .filter((i) => 'str' in i && String(i.str).trim())
        .map((i) => ('str' in i ? i.str : ''))
        .join(' ');
      expect(text.match(/CUD89304/g)?.length).toBe(1);
      expect(text.match(/FCIU828705/g)?.length).toBe(1);
      await doc.destroy();
    },
  );
});
