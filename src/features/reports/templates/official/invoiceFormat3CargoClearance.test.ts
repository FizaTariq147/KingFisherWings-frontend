import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';

const CODE = 'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE';
const TINY =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('Format-3 cargo + meta clearance', () => {
  it(
    'keeps Pcs/Weight/Volume on pin baseline; Total not in cargo row',
    { timeout: 90_000 },
    async () => {
      const result = await generateOfficialMeasuredPdf(CODE, {
        entityBound: true,
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai Airport Free Zone, Dubai, UAE',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        logoUrl: TINY,
        invoiceNumber: 'VEND001',
        jobNumber: 'Emirates9023',
        currencyCode: 'AED',
        billToLines: ['Live Bill To LLC'],
        shipperLines: ['Live Shipper Trading Co.'],
        consigneeLines: ['Live Consignee LLC', 'Consignee Road 2'],
        containerNo: 'MSCU1234567',
        pieces: '10',
        grossWeight: '100',
        measurement: '0.89',
        commodity: 'General merchandise',
        lines: [{ description: 'Ocean Freight', qty: '1', amount: '1,000.00' }],
      });
      const bytes = new Uint8Array(await result.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes, useSystemFonts: true }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items
        .filter((i): i is { str: string; transform: number[] } => 'str' in i)
        .map((i) => ({
          str: String(i.str),
          x: Number(i.transform[4] || 0),
          y: Number(i.transform[5] || 0),
        }));
      const text = items.map((i) => i.str).join(' ');
      expect(text).toMatch(/MSCU1234567/);
      expect(text).toMatch(/General merchandise/i);
      expect(text).toMatch(/\b10\b/);
      expect(text).toMatch(/\b100\b/);
      expect(text).toMatch(/0\.89/);
      expect(text).toMatch(/1[,.]?000\.00/);
      expect(text).not.toMatch(/SHIPMENT FROM INDIA/i);
      expect(text).not.toMatch(/TEMU6105051/i);

      const pcs = items.find((i) => /^(10|10\.000)$/.test(i.str.trim()) && i.y > 410 && i.y < 425);
      expect(pcs).toBeTruthy();
      expect(pcs!.y).toBeGreaterThan(417.5);
      expect(Math.abs(pcs!.y - 419.4)).toBeLessThan(1.5);

      const totalOnCargo = items.find(
        (i) =>
          /1[,.]?000\.00/.test(i.str) && Math.abs(i.y - (pcs?.y || 419)) < 2,
      );
      expect(totalOnCargo).toBeFalsy();

      expect(text).toMatch(/Live Consignee LLC/i);
      expect(text).toMatch(/Consignee Road 2/i);

      // Values must sit on the pin baseline — not shifted under a wipe from the
      // next meta row / leftover fieldSlots (visual bottom-half clip).
      const consigneeVal = items.find((i) => /Live Consignee LLC/i.test(i.str));
      expect(consigneeVal).toBeTruthy();
      expect(Math.abs((consigneeVal!.y || 0) - 650.6)).toBeLessThan(1.2);

      await doc.destroy();
    },
  );

  it(
    'does not truncate Consignee/Shipper/Shipment/POR; charge grid H-rules present',
    { timeout: 90_000 },
    async () => {
      const longShipper =
        'Live Shipper International Trading And Logistics Holdings LLC';
      const longConsignee =
        'Live Consignee Trading And Distribution Services SA';
      const result = await generateOfficialMeasuredPdf(CODE, {
        entityBound: true,
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai Airport Free Zone, Dubai, UAE',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        logoUrl: TINY,
        invoiceNumber: 'INV/11/26/00099',
        jobNumber: 'JOB/FI/11/26/00099',
        bookingNo: 'BK-SHIP-998877',
        currencyCode: 'AED',
        billToLines: ['Live Bill To LLC'],
        shipperLines: [longShipper],
        consigneeLines: [longConsignee],
        placeOfReceipt: 'AEABU AQABA FREE ZONE TERMINAL',
        placeOfDelivery: 'DUBAI FREE ZONE',
        pol: 'NHAVA SHEVA (JAWAHARLAL NEHRU), INDIA',
        pod: 'JEBEL ALI, UAE',
        lines: [
          { description: 'Ocean Freight Live', amount: '300.00' },
          { description: 'Terminal Handling', amount: '150.00' },
          { description: 'Documentation Fee', amount: '50.00' },
        ],
      });
      const bytes = new Uint8Array(await result.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes, useSystemFonts: true }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items
        .filter((i): i is { str: string; transform: number[] } => 'str' in i)
        .map((i) => ({
          str: String(i.str),
          x: Number(i.transform[4] || 0),
          y: Number(i.transform[5] || 0),
          w: Number(
            'width' in i && typeof (i as { width?: number }).width === 'number'
              ? (i as { width?: number }).width
              : 0,
          ),
        }));
      const text = items.map((i) => i.str).join(' ');

      expect(text).toMatch(/Live Shipper International Trading/i);
      expect(text).toMatch(/Logistics Holdings LLC/i);
      expect(text).not.toMatch(/Live Shipper Internation(?!al)/i);
      expect(text).toMatch(/Live Consignee Trading And Distribution/i);
      expect(text).toMatch(/Services SA/i);
      expect(text).toMatch(/AEABU AQABA FREE ZONE TERMINAL/i);
      // Shipment No falls back to booking / job when shipmentNumber missing.
      expect(text).toMatch(/BK-SHIP-998877|JOB\/FI\/11\/26\/00099/);
      expect(text).toMatch(/Ocean Freight Live/i);
      expect(text).toMatch(/Terminal Handling/i);
      expect(text).toMatch(/Documentation Fee/i);

      const shipperVal = items.find((i) =>
        /Live Shipper International/i.test(i.str),
      );
      expect(shipperVal).toBeTruthy();
      // Must stay inside the page (not paint past the right edge and look cut).
      expect((shipperVal!.x || 0) + (shipperVal!.w || 0)).toBeLessThan(590);

      // Charge table: pin H-rules restroked across the band (not only first live row).
      const ops = await page.getOperatorList();
      // pdfjs OPS.stroke = 20, closeStroke = 22 — enough path strokes for grid.
      const strokeOps = ops.fnArray.filter((fn) => fn === 20 || fn === 22).length;
      expect(strokeOps).toBeGreaterThan(40);

      await doc.destroy();
    },
  );
});
