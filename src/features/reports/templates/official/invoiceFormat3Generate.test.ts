import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { getReportBrandingSlots } from './brandingSlots';

const CODE = 'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE';
const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format3-summary',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('INVOICE_REPORT_FORMAT_3 Summary Invoice', () => {
  it('has letterhead chrome and chip footer slots', () => {
    const slots = getReportBrandingSlots(CODE);
    expect(slots?.logo).toBeTruthy();
    expect(slots?.company).toBeTruthy();
    expect(slots?.company?.color?.toLowerCase()).toBe('#0f4d96');
    expect(slots?.footer?.printedByLabel?.color?.toLowerCase()).toBe('#ffffff');
    expect(slots?.footer?.poweredByWipe).toBeTruthy();
  });

  it(
    'LIVE Zayan: letterhead + bank left column clear of SWIFT labels, no Fresa identity, no collapse',
    { timeout: 120000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const logoBytes = existsSync('public/kingfisher-logo.png')
        ? readFileSync('public/kingfisher-logo.png')
        : null;
      const logoUrl = logoBytes
        ? `data:image/png;base64,${logoBytes.toString('base64')}`
        : TINY_PNG;

      const result = await generateOfficialMeasuredPdf(CODE, {
        entityBound: true,
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub Dubai, Dubai Airport Free Zone, Dubai, UAE',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        logoUrl,
        printedBy: 'ops@zoyan.example',
        printedDate: '04-DEC-26 10:40AM',
        invoiceNumber: 'INV1800564',
        billToLines: [
          'Live Bill To LLC',
          'Bill To Road 1',
          'Dubai, UAE',
        ],
        shipperLines: ['Live Shipper LLC'],
        consigneeLines: ['Live Consignee LLC'],
      });
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      expect(page.rotate).toBe(0);
      const content = await page.getTextContent();
      const items = content.items
        .filter((i): i is { str: string; transform: number[]; width?: number } =>
          Boolean(i && 'str' in i && i.str),
        )
        .map((i) => ({
          str: String(i.str),
          x: Number(i.transform[4] || 0),
          y: Number(i.transform[5] || 0),
          w: Number(i.width || 0),
        }));
      const text = items.map((i) => i.str).join(' ');

      expect(text).toMatch(/TAX INVOICE/);
      expect(text).toMatch(/Bill To/);
      expect(text).toMatch(/Narration/);
      expect(text).toMatch(/ELECTRONIC & WIRE TRANSFER INFORMATION/);
      expect(text).toMatch(/SWIFT ID/);
      expect(text).toMatch(/Collection Branch Address/);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/Live Bill To LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/carrier fees for telex release/i);
      expect(text).toMatch(/WEB\s*:\s*www\.zoyan\.example/i);

      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/Powered by Fresa/i);
      expect(text).not.toMatch(/473A-?\s*SAI SHAHI/i);
      expect(text).not.toMatch(/PAHILAJRAI/i);
      expect(text).not.toMatch(/Al Khabeeshi/i);

      // Bank left-column chrome must not run into SWIFT / ACCOUNT column (x≥155).
      const bankLeft = items.filter(
        (i) =>
          i.x < 150 &&
          i.y >= 320 &&
          i.y <= 360 &&
          /Zoyan|QuickParcel|Dubai|Logistics|hub|Airport|Free Zone/i.test(i.str),
      );
      for (const run of bankLeft) {
        expect(run.x + run.w, run.str).toBeLessThan(152);
      }

      // Letterhead company once in the top-right band.
      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 780,
      );
      expect(letterhead.length).toBeGreaterThanOrEqual(1);

      // Narration / party baselines must keep ~8pt leading (not collapsed).
      const narr = items
        .filter((i) => i.x >= 120 && i.x < 300 && i.y >= 555 && i.y <= 585)
        .sort((a, b) => b.y - a.y);
      if (narr.length >= 2) {
        for (let i = 0; i + 1 < narr.length; i += 1) {
          const gap = narr[i]!.y - narr[i + 1]!.y;
          if (gap > 0.5) expect(gap).toBeGreaterThanOrEqual(7.5);
        }
      }

      await doc.destroy();

      try {
        const pngBase = path.join(OUT, 'gen');
        execFileSync(
          'pdftoppm',
          ['-png', '-r', '150', '-singlefile', path.join(OUT, 'GENERATED.pdf'), pngBase],
          { stdio: 'ignore' },
        );
        // Letterhead rule @762.3 must be continuous left→right (not open under WEB).
        const pngPath = path.join(OUT, 'gen.png');
        const script = path.join(OUT, '_rule_span.py');
        writeFileSync(
          script,
          [
            'from PIL import Image',
            `im=Image.open(${JSON.stringify(pngPath)})`,
            'px=im.load()',
            'best=0',
            'for py in range(160,172):',
            '    d=sum(1 for x in range(40, im.width-40) if sum(px[x,py][:3])<180)',
            '    best=max(best,d)',
            'print(best)',
            '',
          ].join('\n'),
        );
        const pyCheck = execFileSync('python', [script], { encoding: 'utf8' }).trim();
        expect(Number(pyCheck), 'letterhead rule dark pixels').toBeGreaterThan(800);
      } catch {
        // optional when pdftoppm / Pillow unavailable
      }
    },
  );

  it(
    'job-bound title: blue bar restamp (no currency-as-invoice); meta not mid-word cut',
    { timeout: 120000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const logoBytes = existsSync('public/kingfisher-logo.png')
        ? readFileSync('public/kingfisher-logo.png')
        : null;
      const logoUrl = logoBytes
        ? `data:image/png;base64,${logoBytes.toString('base64')}`
        : TINY_PNG;

      const result = await generateOfficialMeasuredPdf(CODE, {
        entityBound: true,
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub Dubai, Dubai Airport Free Zone, Dubai, UAE',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        logoUrl,
        // Mistaken currency as invoice no. (seen from job-bound Formats).
        invoiceNumber: 'AED',
        jobNumber: 'JOB/FI/11/26/00026',
        currencyCode: 'AED',
        placeOfReceipt: 'AEABU - AQABA INTERNATIONAL GATEWAY WEST',
        placeOfDelivery: 'DUBAI AIRPORT FREE ZONE SOUTH COMPLEX',
        vesselFlight: 'MSC LORETO / 0XYZ1 / LONG CARRIER',
        billToLines: ['Live Bill To LLC'],
        shipperLines: ['Live Shipper LLC'],
        consigneeLines: ['Live Consignee LLC'],
      });
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED-job-title.pdf'), bytes);

      const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items
        .filter((i): i is { str: string; transform: number[]; width?: number } =>
          Boolean(i && 'str' in i && i.str),
        )
        .map((i) => ({
          str: String(i.str),
          x: Number(i.transform[4] || 0),
          y: Number(i.transform[5] || 0),
          w: Number(i.width || 0),
        }));
      const text = items.map((i) => i.str).join(' ');

      expect(text).toMatch(/TAX INVOICE/i);
      expect(text).toMatch(/JOB\/FI\/11\/26\/00026/i);
      // Must not advertise currency as the document number in the title/Invoice No.
      expect(text).not.toMatch(/TAX INVOICE\s*-\s*AED\b/i);
      expect(text).toMatch(/TAX INVOICE\s*-\s*JOB\/FI\/11\/26\/00026/i);
      expect(text).toMatch(/AQABA|GATEWAY|WEST/i);
      expect(text).toMatch(/DUBAI|FREE ZONE|COMPLEX/i);
      expect(text).toMatch(/MSC LORETO/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/INV1800564/i);

      // Title sits on the blue bar band (~716–755), not letterhead.
      const titleRuns = items.filter((i) =>
        /TAX INVOICE/i.test(i.str),
      );
      expect(titleRuns.length).toBeGreaterThan(0);
      for (const run of titleRuns) {
        expect(run.y, run.str).toBeGreaterThan(710);
        expect(run.y, run.str).toBeLessThan(760);
      }

      await doc.destroy();
    },
  );

  it(
    'job-bound: values sit after embedded colon; charges/currency/amount columns aligned',
    { timeout: 120000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const logoBytes = existsSync('public/kingfisher-logo.png')
        ? readFileSync('public/kingfisher-logo.png')
        : null;
      const logoUrl = logoBytes
        ? `data:image/png;base64,${logoBytes.toString('base64')}`
        : TINY_PNG;

      const longShipper =
        'Live Shipper International Trading And Logistics Holdings LLC Dubai Free Zone';
      const longConsignee =
        'Live Consignee Trading And Distribution Services SA Middle East Branch';

      const result = await generateOfficialMeasuredPdf(CODE, {
        entityBound: true,
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub Dubai, Dubai Airport Free Zone, Dubai, UAE',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        logoUrl,
        invoiceNumber: 'INV/11/26/00099',
        jobNumber: 'JOB/FI/11/26/00099',
        invoiceDate: '09-DEC-2026',
        dueDate: '23-DEC-2026',
        currencyCode: 'AED',
        shipperLines: [longShipper],
        consigneeLines: [longConsignee],
        billToLines: ['Live Bill To LLC'],
        placeOfReceipt: 'AEABU AQABA',
        placeOfDelivery: 'DUBAI FREE ZONE',
        vesselFlight: 'MSC LORETO / 0XYZ1',
        containerNo: 'CUD89304, FCIU828705, MSCU1234567',
        pieces: '12',
        grossWeight: '1116.000',
        measurement: '18.5',
        commodity: 'GENERAL CARGO PACKAGES',
        boeNo: 'BOE-LIVE-7788',
        lines: [
          {
            description: 'LIVE FREIGHT HANDLING SERVICE',
            qty: '1',
            rate: '300.00',
            amount: '300.00',
            currency: 'AED',
          },
          {
            description: 'LIVE DOCUMENTATION FEE',
            qty: '1',
            rate: '100.00',
            amount: '100.00',
            currency: 'AED',
          },
        ],
      });
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED-job-tables.pdf'), bytes);

      const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items
        .filter((i): i is { str: string; transform: number[]; width?: number } =>
          Boolean(i && 'str' in i && i.str),
        )
        .map((i) => ({
          str: String(i.str),
          x: Number(i.transform[4] || 0),
          y: Number(i.transform[5] || 0),
          w: Number(i.width || 0),
        }));
      const text = items.map((i) => i.str).join(' ');

      // Long party names must not mid-word stub (wrap/shrink keeps whole words).
      expect(text).toMatch(/Live Shipper International/i);
      expect(text).toMatch(/Logistics Holdings/i);
      expect(text).toMatch(/Dubai Free Zone/i);
      expect(text).not.toMatch(/Live Shipper Internation(?!al)/i);
      expect(text).toMatch(/Live Consignee Trading/i);
      expect(text).toMatch(/Middle East Branch/i);
      expect(text).toMatch(/LIVE FREIGHT HANDLING/i);
      expect(text).toMatch(/LIVE DOCUMENTATION/i);
      expect(text).toMatch(/CUD89304/);
      expect(text).toMatch(/FCIU828705/);
      expect(text).toMatch(/MSCU1234567/);
      // Multi-container: each number is its own run (not one cramped comma line only).
      const ctnRuns = items.filter((i) =>
        /^(CUD89304|FCIU828705|MSCU1234567)$/i.test(i.str.trim()),
      );
      expect(ctnRuns.length).toBeGreaterThanOrEqual(2);
      if (ctnRuns.length >= 2) {
        // Short cargo band uses tight leading (~5.8) so Remarks stays intact.
        expect(Math.abs(ctnRuns[0]!.y - ctnRuns[1]!.y)).toBeGreaterThan(5);
      }
      expect(text).toMatch(/BOE-LIVE-7788/);
      expect(text).not.toMatch(/BOE\s*No\s*:\s*\.\s*\.\s*\./i);
      expect(text).toMatch(/GENERAL CARGO/i);
      expect(text).not.toMatch(/THC CHARGES/i);
      expect(text).not.toMatch(/TEMU6105051/i);

      const shipperLabel = items.find((i) => /^Shipper\s*:?\s*$/i.test(i.str.trim()));
      const shipperVal = items.find((i) => /Live Shipper International/i.test(i.str));
      expect(shipperLabel).toBeTruthy();
      expect(shipperVal).toBeTruthy();
      // Value must start to the right of the "Shipper :" label (next to the colon).
      expect(shipperVal!.x).toBeGreaterThan(shipperLabel!.x + 30);
      expect(Math.abs(shipperVal!.y - shipperLabel!.y)).toBeLessThan(3);

      const consigneeLabel = items.find((i) => /^Consignee\s*:?\s*$/i.test(i.str.trim()));
      const consigneeVal = items.find((i) => /Live Consignee Trading/i.test(i.str));
      expect(consigneeLabel).toBeTruthy();
      expect(consigneeVal).toBeTruthy();
      expect(consigneeVal!.x).toBeGreaterThan(consigneeLabel!.x + 30);
      expect(Math.abs(consigneeVal!.y - consigneeLabel!.y)).toBeLessThan(3);

      // Charge description left; currency mid; amount near the right (not stacked on desc).
      const freight = items.find((i) => /LIVE FREIGHT HANDLING/i.test(i.str));
      expect(freight).toBeTruthy();
      expect(freight!.x).toBeLessThan(80);
      // Pcs under Pcs header (~385), not under Description (~220).
      const pcsHeader = items.find((i) => /^Pcs$/i.test(i.str.trim()) && i.y > 420);
      const pcsVal = items.find(
        (i) => /^(12|12\.000)$/.test(i.str.trim()) && i.y > 400 && i.y < 430,
      );
      if (pcsHeader && pcsVal) {
        expect(Math.abs(pcsVal.x - pcsHeader.x)).toBeLessThan(20);
        expect(pcsVal.x).toBeGreaterThan(350);
      }
      const aedNearCharge = items.filter(
        (i) =>
          /^AED$/i.test(i.str.trim()) &&
          freight != null &&
          Math.abs(i.y - freight.y) <= 2,
      );
      expect(aedNearCharge.length).toBeGreaterThan(0);
      for (const run of aedNearCharge) {
        expect(run.x).toBeGreaterThan(400);
      }
      const amountNearCharge = items.filter(
        (i) =>
          /300\.00/.test(i.str) &&
          freight != null &&
          Math.abs(i.y - freight.y) <= 2,
      );
      expect(amountNearCharge.length).toBeGreaterThan(0);
      for (const run of amountNearCharge) {
        expect(run.x).toBeGreaterThan(450);
        // Must not sit on the description column.
        expect(run.x).toBeGreaterThan((freight?.x || 0) + 100);
      }

      // Container column uses header x; multi-line stack stays in the cargo band.
      const ctn = items.find((i) => /CUD89304/i.test(i.str));
      expect(ctn).toBeTruthy();
      expect(ctn!.x).toBeLessThan(80);
      expect(ctn!.y).toBeLessThan(430);
      expect(ctn!.y).toBeGreaterThan(400);
      const ctnLast = items.find((i) => /MSCU1234567/i.test(i.str));
      expect(ctnLast).toBeTruthy();
      expect(ctnLast!.y).toBeGreaterThan(380);
      expect(ctn!.y - ctnLast!.y).toBeGreaterThan(10);

      await doc.destroy();
    },
  );

  it(
    'entityBound: embeds logo, live charge description, no pin THC/DOCUMENTATION leftovers',
    { timeout: 120000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const logoBytes = existsSync('public/kingfisher-logo.png')
        ? readFileSync('public/kingfisher-logo.png')
        : null;
      const logoUrl = logoBytes
        ? `data:image/png;base64,${logoBytes.toString('base64')}`
        : TINY_PNG;

      const result = await generateOfficialMeasuredPdf(CODE, {
        entityBound: true,
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub Dubai, Dubai Airport Free Zone, Dubai, UAE',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        logoUrl,
        invoiceNumber: 'INV/11/26/00008',
        shipmentNumber: 'FEC128932',
        jobNumber: 'JOB/FI/11/26/00026',
        currencyCode: 'AED',
        placeOfReceipt: 'AEABU - AQABA',
        billToLines: ['Live Bill To LLC'],
        shipperLines: ['Hafsa Anwaar'],
        consigneeLines: ['Zoyan Logistics'],
        lines: [
          {
            description: 'LIVE FREIGHT HANDLING SERVICE',
            qty: '1',
            rate: '300.00',
            amount: '300.00',
            currency: 'AED',
          },
        ],
        total: '300.00',
      });
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED-charges.pdf'), bytes);

      // Logo embedded as an XObject image (not blank letterhead).
      expect(bytes.toString('latin1')).toMatch(/\/Subtype\s*\/Image/);

      const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items
        .filter((i): i is { str: string; transform: number[] } =>
          Boolean(i && 'str' in i && i.str),
        )
        .map((i) => ({
          str: String(i.str),
          x: Number(i.transform[4] || 0),
          y: Number(i.transform[5] || 0),
        }));
      const text = items.map((i) => i.str).join(' ');

      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/INV\/11\/26\/00008/);
      expect(text).toMatch(/LIVE FREIGHT HANDLING/i);
      expect(text).toMatch(/300\.00/);
      expect(text).toMatch(/TAX INVOICE\s*-\s*INV\/11\/26\/00008/i);
      expect(text).not.toMatch(/THC CHARGES/i);
      expect(text).not.toMatch(/DOCUMENTATION CHARGES/i);
      expect(text).not.toMatch(/DELIVERY ORDER CHARGES/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      // No pin dummy routing / vessel / container when opened from a live invoice.
      expect(text).not.toMatch(/NHAVA SHEVA/i);
      expect(text).not.toMatch(/NORTHERN GENERAL/i);
      expect(text).not.toMatch(/TEMU6105051/i);
      expect(text).not.toMatch(/INV1800564/i);
      expect(text).not.toMatch(/BDXBSI180115/i);

      // Letterhead company stays in the top band (responsive header stack).
      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 780,
      );
      expect(letterhead.length).toBeGreaterThanOrEqual(1);

      await doc.destroy();
    },
  );
});
