import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from '../generateOfficialMeasuredPdf';

const CODE = 'HBL_DRAFT_REPORT_FORMAT_26';
const OUT = 'tools/tmp-f26-routing';

const LIVE = {
  entityBound: true,
  companyName: 'King Fisher Wings Logistics',
  companyAddress: 'Dubai',
  companyPhone: '+9710000000',
  companyEmail: 'ops@example.com',
  printedBy: 'ops@example.com',
  hblNo: 'HBL-F26-0001',
  jobNumber: 'JOB/FE/11/26/00026',
  shipperLines: ['Live Shipper LLC'],
  consigneeLines: ['Live Consignee SA'],
  notifyLines: ['Live Notify'],
  placeOfReceipt: 'Mundra ICD',
  portOfLoading: 'Nhava Sheva',
  portOfDischarge: 'Jebel Ali',
  placeOfDelivery: 'Dubai Free Zone',
  vesselFlight: 'EVER GIVEN / 001E',
  marks: 'MK-26',
  containerNo: 'MSCU2222222',
  pieces: '20',
  commodity: 'MACHINERY PARTS',
  grossWeight: '9000',
  measurement: '12',
  netWeight: '8500',
  freightTermsNote: 'PREPAID',
};

describe('HBL_DRAFT_REPORT_FORMAT_26 routing + cargo bind', () => {
  it(
    'stamps Place of acceptance (receipt) separately from Place of Delivery',
    { timeout: 90000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const result = await generateOfficialMeasuredPdf(CODE, LIVE);
      const bytes = new Uint8Array(await result.blob.arrayBuffer());
      writeFileSync(`${OUT}/${CODE}-routing.pdf`, bytes);
      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items.filter((i) => 'str' in i && String(i.str).trim()) as Array<{
        str: string;
        transform: number[];
      }>;
      const text = items.map((i) => i.str).join(' ');

      expect(text).toMatch(/Mundra ICD/i);
      expect(text).toMatch(/Nhava Sheva/i);
      expect(text).toMatch(/Jebel Ali/i);
      expect(text).toMatch(/Dubai Free Zone/i);
      expect(text).toMatch(/EVER GIVEN/i);
      expect(text).toMatch(/MACHINERY PARTS/i);
      expect(text).toMatch(/HBL-F26-0001/i);
      expect(text).not.toMatch(/NIL MARKS/i);
      expect(text).not.toMatch(/STC:\s*VALVE/i);

      const acceptance = items.find((i) => /Mundra ICD/i.test(i.str));
      expect(acceptance).toBeTruthy();
      expect(acceptance!.transform[5]).toBeGreaterThan(535);
      expect(acceptance!.transform[5]).toBeLessThan(555);

      const delivery = items.find((i) => /Dubai Free Zone/i.test(i.str));
      expect(delivery).toBeTruthy();
      expect(delivery!.transform[5]).toBeGreaterThan(500);
      expect(delivery!.transform[5]).toBeLessThan(525);
      await doc.destroy();
    },
  );
});
