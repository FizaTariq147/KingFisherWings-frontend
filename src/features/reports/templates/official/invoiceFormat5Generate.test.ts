import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { getReportBrandingSlots } from './brandingSlots';

const CODE = 'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA';
const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format5-tax-india',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('INVOICE_REPORT_FORMAT_5 Tax Invoice India', () => {
  it('has letterhead chrome and footer wipe', () => {
    const slots = getReportBrandingSlots(CODE);
    expect(slots?.logo).toBeTruthy();
    expect(slots?.company).toBeTruthy();
    expect(slots?.company?.color?.toLowerCase()).toBe('#0f4d96');
    expect(slots?.addressLines?.length).toBe(3);
    expect(slots?.addressLines?.[0]?.width).toBeGreaterThanOrEqual(200);
    expect(slots?.footer?.poweredByWipe).toBeTruthy();
    for (const wipe of slots?.companyWipes || []) {
      expect(wipe.y, JSON.stringify(wipe)).toBeGreaterThan(770);
    }
  });

  it(
    'LIVE Zayan: letterhead stack, bank clear, no Fresa identity, no collapse',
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
        printedDate: '04-DEC-26 11:13AM',
        invoiceNumber: 'MAAINV1900717',
        billToLines: ['Live Bill To LLC', 'Bill To Road 1', 'Dubai, UAE'],
        shipperLines: ['Live Shipper LLC'],
        consigneeLines: ['Live Consignee LLC'],
      });
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
      expect(doc.numPages).toBe(1);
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

      expect(text).toMatch(/INVOICE/);
      expect(text).toMatch(/Bill To/);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/Live Bill To LLC/);
      expect(text).toMatch(/Live Consignee LLC/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/WEB\s*:\s*www\.zoyan\.example/i);
      expect(text).toMatch(/Beneficiary Name:\s*Zoyan Logistics/i);
      expect(text).toMatch(/QuickParcel hub Dubai/i);

      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/Powered by Fresa/i);
      expect(text).not.toMatch(/473A-?\s*SAI SHAHI/i);
      expect(text).not.toMatch(/PAHILAJRAI/i);
      expect(text).not.toMatch(/YOUR COMPANY NAME/i);

      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 780,
      );
      expect(letterhead.length).toBeGreaterThanOrEqual(1);

      // Letterhead contacts must stay above the INVOICE title bar (~760).
      const contacts = items.filter(
        (i) =>
          i.y >= 760 &&
          i.y <= 810 &&
          i.x > 350 &&
          /QuickParcel|Dubai|Airport|WEB|zoyan|971/i.test(i.str),
      );
      for (const run of contacts) {
        expect(run.y, run.str).toBeGreaterThanOrEqual(783);
      }

      await doc.destroy();

      try {
        execFileSync(
          'pdftoppm',
          ['-png', '-r', '120', '-singlefile', path.join(OUT, 'GENERATED.pdf'), path.join(OUT, 'gen')],
          { stdio: 'ignore' },
        );
      } catch {
        // optional
      }
    },
  );

  it(
    'Shipper falls back to letterhead name+address; no pin 4G/gistics remnant',
    { timeout: 120000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const logoBytes = existsSync('public/kingfisher-logo.png')
        ? readFileSync('public/kingfisher-logo.png')
        : null;
      const logoUrl = logoBytes
        ? `data:image/png;base64,${logoBytes.toString('base64')}`
        : TINY_PNG;

      // Catalogue Generate: org chrome set, shipper only bare org name (tenant enrich).
      const result = await generateOfficialMeasuredPdf(CODE, {
        entityBound: false,
        companyName: 'Zoyan Logistics',
        companyAddress:
          'QuickParcel hub Dubai Airport Free Zone, Resident Khalifa City A, Abu Dhabi, Dubai, AE',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        logoUrl,
        shipperLines: ['Zoyan Logistics'],
      });
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED-shipper-header.pdf'), bytes);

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
        }));
      const text = items.map((i) => i.str).join(' ');

      const shipperRow = items.filter(
        (i) => Math.abs(i.y - 687.4) <= 2 && i.x >= 80 && i.x < 300,
      );
      const shipperText = shipperRow.map((i) => i.str).join(' ');
      expect(shipperText).toMatch(/Zoyan Logistics/i);
      expect(shipperText).toMatch(/QuickParcel hub Dubai/i);
      // One stamp only — fieldSlot must not double-draw bare name at x≈90.
      const zoyanOnShipperRow = shipperRow.filter((i) => /Zoyan Logistics/i.test(i.str));
      expect(zoyanOnShipperRow.length).toBe(1);
      // Value after ":" column (pin @133.6) — never in front of the Shipper label.
      expect(zoyanOnShipperRow[0]!.x).toBeGreaterThan(130);
      expect(zoyanOnShipperRow[0]!.x).toBeLessThan(140);
      // No mid-word clip of Airport / no pin 4G remnant.
      expect(shipperText).not.toMatch(/Airpo$/i);
      expect(shipperText).not.toMatch(/(^|[^Lo])gistics/i);
      expect(shipperText).not.toMatch(/4G/i);
      expect(text).not.toMatch(/4G\s*LOGISTICS/i);
      expect(text).not.toMatch(/AL NASER/i);
      expect(text).not.toMatch(/GSTNO9876666554/i);
      expect(text).not.toMatch(/NUNGAMBAKKAM/i);

      // Detail grid: colons + structure labels stay aligned (not eaten by sample skip).
      const colonAtShipper = items.some(
        (i) => Math.abs(i.y - 687.4) <= 2 && i.str.trim() === ':' && i.x > 120 && i.x < 132,
      );
      expect(colonAtShipper).toBe(true);
      expect(text).toMatch(/Place of Receipt/i);
      expect(text).toMatch(/Vessel\s*\/\s*Voyage/i);
      expect(text).toMatch(/Port of Discharge/i);

      // Single Shipper baseline — must not collide with Job No @677.2.
      const shipperBelow = items.filter(
        (i) =>
          i.y < 685 &&
          i.y > 670 &&
          i.x >= 120 &&
          i.x < 280 &&
          /Zoyan|QuickParcel|Airport|Khalifa/i.test(i.str),
      );
      expect(shipperBelow).toHaveLength(0);

      await doc.destroy();
    },
  );

  it(
    'entityBound live charges: wipe pin TERMINAL/4G leftovers; wrap long description before SAC',
    { timeout: 120000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const logoBytes = existsSync('public/kingfisher-logo.png')
        ? readFileSync('public/kingfisher-logo.png')
        : null;
      const logoUrl = logoBytes
        ? `data:image/png;base64,${logoBytes.toString('base64')}`
        : TINY_PNG;

      const longDesc =
        'LIVE OCEAN FREIGHT HANDLING AND DOCUMENTATION SERVICE FOR JEBEL ALI';
      const result = await generateOfficialMeasuredPdf(CODE, {
        entityBound: true,
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub Dubai, Dubai Airport Free Zone, Dubai, UAE',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        logoUrl,
        invoiceNumber: 'INV-CH-5001',
        dueDate: '31-MAR-26',
        shipmentNumber: 'SHP-7788',
        placeOfReceipt: 'Nhava Sheva',
        portOfDischarge: 'Jebel Ali',
        vesselFlight: 'CMA CGM TITAN / 0ABCE',
        etd: '10-MAR-26',
        eta: '20-MAR-26',
        currencyCode: 'INR',
        jobNumber: 'JOB-9001',
        billToLines: ['Live Bill To LLC'],
        lines: [
          {
            description: longDesc,
            sac: '996511',
            qty: '1',
            rate: '1,000.00',
            amount: '1,000.00',
            taxAmount: '180.00',
          },
        ],
      });
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED-charges.pdf'), bytes);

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

      expect(text).toMatch(/LIVE OCEAN FREIGHT/i);
      expect(text).toMatch(/996511/);
      expect(text).toMatch(/1,000\.00/);
      expect(text).toMatch(/Nhava Sheva/i);
      expect(text).toMatch(/Jebel Ali/i);
      expect(text).toMatch(/CMA CGM TITAN/i);
      expect(text).not.toMatch(/TERMINAL HANDLING/i);
      expect(text).not.toMatch(/4G\s*LOGISTICS/i);
      expect(text).not.toMatch(/FREIGHT CHARGE/i);
      expect(text).not.toMatch(/SEAL FEE/i);
      expect(text).not.toMatch(/BILL OF LADING/i);

      // Description must stay left of the SAC column (~188).
      const liveDesc = items.filter((i) =>
        /LIVE OCEAN|HANDLING AND|DOCUMENTATION SERVICE/i.test(i.str),
      );
      expect(liveDesc.length).toBeGreaterThan(0);
      for (const run of liveDesc) {
        expect(run.x + (run.w || 0), run.str).toBeLessThan(186);
      }

      await doc.destroy();
    },
  );

  it(
    'job-bound invoice: parties/meta stay in cells; no route spill into Bill To; no overlap',
    { timeout: 120000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const logoBytes = existsSync('public/kingfisher-logo.png')
        ? readFileSync('public/kingfisher-logo.png')
        : null;
      const logoUrl = logoBytes
        ? `data:image/png;base64,${logoBytes.toString('base64')}`
        : TINY_PNG;

      const longJob = 'JOB/FE/12/26/00042-EXTRA-LONG-REFERENCE';
      const longVessel =
        'MSC LORETO / 0XYZ1 / CMA CGM EXTRA LONG CARRIER NAME';
      const result = await generateOfficialMeasuredPdf(CODE, {
        entityBound: true,
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub Dubai, Dubai Airport Free Zone, Dubai, UAE',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        logoUrl,
        printedBy: 'ops@zoyan.example',
        printedDate: '09-DEC-26 10:00AM',
        // Job-only catalogue: document no. mirrors job no.
        invoiceNumber: longJob,
        jobNumber: longJob,
        billToLines: ['Nested Consignee SA'],
        shipperLines: ['Nested Shipper LLC'],
        consigneeLines: ['Nested Consignee SA'],
        placeOfReceipt: 'Mundra ICD Nhava Sheva Gateway West Terminal',
        portOfDischarge: 'Jebel Ali Free Zone South Gate Complex',
        vesselFlight: longVessel,
        etd: '01-APR-26',
        eta: '18-APR-26',
        currencyCode: 'USD',
        commodity: 'General merchandise — long description',
      });
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED-job-bound.pdf'), bytes);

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

      expect(text).toMatch(/Nested Consignee SA/i);
      expect(text).toMatch(/Nested Shipper LLC/i);
      expect(text).toMatch(/Mundra ICD|Nhava Sheva/i);
      expect(text).toMatch(/Jebel Ali/i);
      expect(text).toMatch(/MSC LORETO/i);
      expect(text).toMatch(/JOB\/FE\/12\/26\/00042/i);
      // Must not jam route arrow into Bill To cell.
      expect(text).not.toMatch(/Nhava Sheva\s*→\s*Jebel Ali/i);
      expect(text).not.toMatch(/FRESA DEMO/i);

      // Party stamps stay in the body (not letterhead / footer) and inside page.
      for (const run of items.filter((i) =>
        /Nested (Consignee|Shipper)/i.test(i.str),
      )) {
        expect(run.x, run.str).toBeGreaterThan(80);
        expect(run.x + (run.w || 0), run.str).toBeLessThan(580);
        expect(run.y, run.str).toBeLessThan(760);
        expect(run.y, run.str).toBeGreaterThan(220);
      }
      // Shipper value stays in the left column after the ":" (pin ~133).
      for (const run of items.filter((i) => /Nested Shipper/i.test(i.str))) {
        expect(run.x, run.str).toBeGreaterThan(120);
        expect(run.x + (run.w || 0), run.str).toBeLessThan(300);
      }

      // Meta values must not climb into letterhead.
      for (const run of items.filter((i) =>
        /Mundra|Jebel Ali|MSC LORETO|0XYZ1/i.test(i.str),
      )) {
        expect(run.y, run.str).toBeLessThan(760);
      }

      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 780,
      );
      expect(letterhead.length).toBeGreaterThanOrEqual(1);

      await doc.destroy();
    },
  );

  it(
    'entityBound long meta wraps in column (no 55-char hard cut); letterhead + footer intact',
    { timeout: 120000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const logoBytes = existsSync('public/kingfisher-logo.png')
        ? readFileSync('public/kingfisher-logo.png')
        : null;
      const logoUrl = logoBytes
        ? `data:image/png;base64,${logoBytes.toString('base64')}`
        : TINY_PNG;

      // >55 chars so the old slice(0,55) would mid-word-cut "International".
      const longPor =
        'Nhava Sheva Jawaharlal Nehru Port Trust International Gateway West';
      const longVessel =
        'CMA CGM TITAN VOYAGE ZERO ABC EXTRA LONG VESSEL NAME STRING';
      const result = await generateOfficialMeasuredPdf(CODE, {
        entityBound: true,
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub Dubai, Dubai Airport Free Zone, Dubai, UAE',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        logoUrl,
        printedBy: 'ops@zoyan.example',
        printedDate: '08-DEC-26 11:00AM',
        invoiceNumber: 'INV-WRAP-5002',
        placeOfReceipt: longPor,
        vesselFlight: longVessel,
        billToLines: ['Live Bill To LLC'],
      });
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED-meta-wrap.pdf'), bytes);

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

      // Wrapped on whole words (old path hard-cut to "…Internationa" at 55 chars).
      expect(text).toMatch(/Nhava Sheva/i);
      expect(text).toMatch(/Jawaharlal|Nehru|Port Trust/i);
      expect(text).not.toMatch(/Internationa(?:\s|$)/i);
      expect(text).toMatch(/CMA CGM TITAN/i);
      expect(text).toMatch(/VOYAGE|ZERO|ABC/i);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/Printed By/i);
      expect(text).toMatch(/Printed Date/i);

      // Place of Receipt value stays in the left meta column (before right labels ~300).
      const porRuns = items.filter((i) =>
        /Nhava Sheva|Jawaharlal|Nehru|Port Trust|International|Gateway|West/i.test(i.str),
      );
      expect(porRuns.length).toBeGreaterThan(0);
      for (const run of porRuns) {
        expect(run.x + (run.w || 0), run.str).toBeLessThan(300);
        expect(run.y, run.str).toBeLessThan(760);
        expect(run.y, run.str).toBeGreaterThan(220);
      }

      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 780,
      );
      expect(letterhead.length).toBeGreaterThanOrEqual(1);

      await doc.destroy();
    },
  );
});
