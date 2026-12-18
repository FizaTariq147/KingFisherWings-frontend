import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from '../generateOfficialMeasuredPdf';

const CODE = 'HBL_DRAFT_REPORT_FORMAT_29';
const OUT = 'tools/tmp-f29-routing';

describe('HBL_DRAFT_REPORT_FORMAT_29 routing + cargo bind', () => {
  it(
    'stamps Place of Receipt, POL, POD, marks, description and weights from job data',
    { timeout: 90000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const result = await generateOfficialMeasuredPdf(CODE, {
        companyName: 'King Fisher Wings Logistics',
        companyAddress: 'Dubai',
        companyPhone: '+9710000000',
        companyEmail: 'ops@example.com',
        printedBy: 'ops@example.com',
        entityBound: true,
        hblNo: 'KYZ98630',
        jobNumber: 'JOB/FE/11/26/00029',
        bookingNo: 'BK-00029',
        shipperLines: ['Hassan Ahmed', 'Faisalabad Pakistan'],
        consigneeLines: ['Hassan Ahmed', 'Faisalabad Pakistan'],
        notifyLines: ['Hassan Ahmed'],
        placeOfReceipt: 'CHENNAI PORT TRUST TERMINAL COMPLEX (EX MADRAS), INDIA',
        portOfLoading: 'CHENNAI PORT TRUST TERMINAL COMPLEX (EX MADRAS), INDIA',
        portOfDischarge: 'JEBEL ALI FREE ZONE UNITED ARAB EMIRATES',
        placeOfDelivery: 'JEBEL ALI FREE ZONE UNITED ARAB EMIRATES',
        vesselFlight: 'MSC OSCAR MEGAMAX CONTAINER SHIP / 0XYZ1E',
        loadType: 'FCL',
        referenceNo: 'MBL-00029-CARRIER-REF',
        bookingNo: 'BK-00029-VERY-LONG-BOOKING-REFERENCE',
        marks: 'MK-29 HANDLE WITH CARE',
        containerNo: 'MSCU1234567',
        pieces: '40',
        commodity: 'VALVE MATERIALS FOR MACHINERY PARTS INCLUDING GASKETS',
        grossWeight: '18000',
        measurement: '24',
        netWeight: '17000',
        freightTermsNote: 'FREIGHT PREPAID',
        freightPayableAt: 'CHENNAI',
        shippedOnBoardDate: '16-JAN-26',
        numberOfBls: '3',
      });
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

      expect(text).toMatch(/Place of Receipt/i);
      expect(text).toMatch(/Port of Loading/i);
      expect(text).toMatch(/Port of Discharge/i);
      expect(text).toMatch(/CHENNAI PORT TRUST/i);
      expect(text).toMatch(/JEBEL ALI FREE ZONE/i);
      expect(text).toMatch(/MSC OSCAR/i);
      expect(text).toMatch(/MK-29/i);
      expect(text).toMatch(/MSCU1234567/);
      expect(text.match(/MSCU1234567/g)?.length).toBe(1);
      expect(text).toMatch(/VALVE MATERIALS/i);
      expect(text).toMatch(/40\s*PACKAGES/i);
      expect(text).toMatch(/18000\s*KGS/i);
      expect(text).toMatch(/24\s*CBM/i);
      expect(text).toMatch(/FREIGHT PREPAID/i);
      expect(text).toMatch(/BK-00029/i);

      // No mid-word stubs from char-clip fit.
      expect(text).not.toMatch(/TERMINAL C\b/i);
      expect(text).not.toMatch(/UNITED ARA\b/i);
      expect(text).not.toMatch(/UNITED A\b/i);

      // Pin demo leftovers must not survive when bound.
      expect(text).not.toMatch(/NIL MARKS/i);
      expect(text).not.toMatch(/STC:\s*VALVE/i);
      expect(text).not.toMatch(/PLMAAJEA00081/i);
      expect(text).not.toMatch(/\bACCOUNT\b/);

      // Labels stay above values — no wipe-into-label overlap.
      const porLabel = items.find((i) => /^Place of Receipt/i.test(i.str));
      const polLabel = items.find((i) => /^Port of Loading/i.test(i.str));
      const vesselLabel = items.find((i) => /Vessel Name\s*\/\s*Voy/i.test(i.str));
      expect(porLabel).toBeTruthy();
      expect(polLabel).toBeTruthy();
      expect(vesselLabel).toBeTruthy();
      expect(porLabel!.transform[5]).toBeGreaterThan(570);
      expect(vesselLabel!.transform[5]).toBeGreaterThan(540);

      const receipt = items.find((i) => /CHENNAI PORT TRUST/i.test(i.str));
      expect(receipt).toBeTruthy();
      expect(receipt!.transform[5]).toBeGreaterThan(558);
      expect(receipt!.transform[5]).toBeLessThan(porLabel!.transform[5] - 4);

      const goods = items.find((i) => /VALVE MATERIALS/i.test(i.str));
      expect(goods).toBeTruthy();
      expect(goods!.transform[5]).toBeGreaterThan(450);
      expect(goods!.transform[5]).toBeLessThan(505);
      // Description header must sit above goods value.
      const descLabel = items.find((i) => /^Description of Goods$/i.test(i.str));
      expect(descLabel).toBeTruthy();
      expect(goods!.transform[5]).toBeLessThan(descLabel!.transform[5] - 2);

      // Routing cell rules restroked after wipe.
      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const paths: number[][] = [];
      for (let i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.constructPath) continue;
        const args = ops.argsArray[i] as [number[], number[], number[]?];
        if (Array.isArray(args?.[1]) && args[1].length >= 4) paths.push(args[1]);
      }
      const hasRule = (y: number, x1: number, x2: number) =>
        paths.some((c) => c.includes(y) && c.includes(x1) && c.includes(x2));
      expect(hasRule(581, 15.5, 299.3), 'missing routing top H 581').toBe(true);
      expect(hasRule(552, 15.5, 158.5), 'missing routing mid H 552').toBe(true);

      await doc.destroy();
    },
  );

  it(
    'container-only marks fallback does not double-print container nos',
    { timeout: 90000 },
    async () => {
      const result = await generateOfficialMeasuredPdf(CODE, {
        entityBound: true,
        companyName: 'King Fisher Wings Logistics',
        hblNo: 'KYZ98630',
        shipperLines: ['Live Shipper'],
        consigneeLines: ['Live Consignee'],
        marks: 'CUD89304, FCIU828705, FCIU828705',
        containerNo: 'CUD89304, FCIU828705',
        pieces: '2',
        commodity: 'machines',
      });
      const bytes = new Uint8Array(await result.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');
      expect(text.match(/CUD89304/g)?.length).toBe(1);
      expect(text.match(/FCIU828705/g)?.length).toBe(1);
      expect(text).not.toMatch(/CUD89304,\s*FCIU828705,\s*FCIU828705/);
      await doc.destroy();
    },
  );
});

