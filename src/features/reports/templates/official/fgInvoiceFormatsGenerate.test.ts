import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { getReportBrandingSlots } from './brandingSlots';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/fg-invoice-formats-2-8',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const FORMAT14_CLASS = [
  'FG_INVOICE_FORMAT1_RPM_REF_443',
  'FG_INVOICE_FORMAT2_FCY_RPM_REF_490',
  'FG_INVOICE_FORMAT3_FCY_RPM_REF_1012',
  'FG_INVOICE_FORMAT3_RPM_REF_478',
  'FG_INVOICE_FORMAT4_FCY_RPM_REF_1433',
  'FG_INVOICE_FORMAT8_RPM_REF_1011',
] as const;

const LETTERHEAD_ONLY = [
  'FG_INVOICE_FORMAT5_RPM_REF_672',
  'FG_INVOICE_FORMAT7_RPM_REF_894',
  'FG_INVOICE_FORMAT7_INR_RPM_REF_897',
  'FG_INVOICE_FORMAT9_RPM_REF_1055',
] as const;

const liveData = () => {
  const logoBytes = existsSync('public/kingfisher-logo.png')
    ? readFileSync('public/kingfisher-logo.png')
    : null;
  const logoUrl = logoBytes
    ? `data:image/png;base64,${logoBytes.toString('base64')}`
    : TINY_PNG;
  return {
    entityBound: true as const,
    companyName: 'Zoyan Logistics',
    companyAddress: 'QuickParcel hub Dubai, Dubai Airport Free Zone, Dubai, UAE',
    companyPhone: '+971541266616',
    companyEmail: 'ops@zoyan.example',
    companyWeb: 'www.zoyan.example',
    logoUrl,
    printedBy: 'ops@zoyan.example',
    printedDate: '04-DEC-26 1:00PM',
    invoiceNumber: 'MAAINV1900716',
    billToLines: ['Live Bill To LLC', 'Bill To Road 1', 'Chennai, India'],
    shipperLines: ['Live Shipper LLC', 'Shipper Road'],
    consigneeLines: ['Live Consignee LLC'],
    jobNumber: 'CEXP190148',
  };
};

describe('FG Invoice Formats 1–9 branding (dashboard 30–40)', () => {
  it('Format-14-class FG codes get right letterhead + For signature slots', () => {
    for (const code of FORMAT14_CLASS) {
      const slots = getReportBrandingSlots(code);
      expect(slots?.logo?.x, code).toBeCloseTo(28, 0);
      expect(slots?.logo?.y, code).toBeCloseTo(770, 0);
      expect(slots?.company?.align, code).toBe('right');
      expect(slots?.company?.y, code).toBeCloseTo(804, 0);
      expect(slots?.company?.width, code).toBeCloseTo(220, 0);
      expect(slots?.addressLines?.length, code).toBe(5);
      expect(slots?.addressLines?.[0]?.y, code).toBeCloseTo(793, 0);
      expect(slots?.signatureBy?.x, code).toBeCloseTo(429.6, 0);
      const expectSigY = /^FG_INVOICE_FORMAT1_RPM_REF_443$/i.test(code) ? 46.4 : 41.4;
      expect(slots?.signatureBy?.y, code).toBeCloseTo(expectSigY, 0);
      for (const wipe of slots?.companyWipes || []) {
        expect(wipe.y, `${code} wipe ${JSON.stringify(wipe)}`).toBeGreaterThan(740);
      }
    }
  });

  it('FG Format-5 / 7 / 9 letterhead-only slots (no For chip on Format-5/9)', () => {
    const fmt5 = getReportBrandingSlots('FG_INVOICE_FORMAT5_RPM_REF_672');
    expect(fmt5?.addressLines?.length).toBe(5);
    expect(fmt5?.signatureBy).toBeNull();

    const fmt9 = getReportBrandingSlots('FG_INVOICE_FORMAT9_RPM_REF_1055');
    expect(fmt9?.addressLines?.length).toBe(5);
    expect(fmt9?.signatureBy).toBeNull();

    const fmt7 = getReportBrandingSlots('FG_INVOICE_FORMAT7_RPM_REF_894');
    expect(fmt7?.addressLines?.length).toBe(5);
    expect(fmt7?.signatureBy?.x).toBeCloseTo(33, 0);
    expect(fmt7?.signatureBy?.y).toBeCloseTo(46.7, 0);

    const fmt7i = getReportBrandingSlots('FG_INVOICE_FORMAT7_INR_RPM_REF_897');
    expect(fmt7i?.signatureBy?.x).toBeCloseTo(37, 0);
    expect(fmt7i?.signatureBy?.y).toBeCloseTo(42, 0);
  });

  it('FG Format-6 gets Format-1 letterhead + FOR signature', () => {
    const slots = getReportBrandingSlots('FG_INVOICE_FORMAT6_RPM_REF_691');
    expect(slots?.company?.y).toBeCloseTo(811.7, 0);
    expect(slots?.company?.size).toBeCloseTo(15.8, 0);
    expect(slots?.addressLines?.length).toBe(3);
    expect(slots?.signatureBy?.x).toBeCloseTo(383.3, 0);
    expect(slots?.signatureBy?.y).toBeCloseTo(131.7, 0);
    for (const wipe of slots?.companyWipes || []) {
      expect(wipe.y, JSON.stringify(wipe)).toBeGreaterThan(770);
    }
  });

  it(
    'LIVE Zayan: FG Format1 letterhead + For org @46.4, no Fresa leftovers',
    { timeout: 120000 },
    async () => {
      const code = 'FG_INVOICE_FORMAT1_RPM_REF_443';
      mkdirSync(OUT, { recursive: true });
      const result = await generateOfficialMeasuredPdf(code, liveData());
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'FORMAT1_GENERATED.pdf'), bytes);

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
      expect(text).toMatch(/For Zoyan Logistics/);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      const forSig = items.filter(
        (i) => /^For Zoyan Logistics$/i.test(i.str.trim()) && i.y < 60,
      );
      expect(forSig.length).toBeGreaterThanOrEqual(1);
      expect(forSig[0]!.y).toBeCloseTo(46.4, 0);
      await doc.destroy();
    },
  );

  it(
    'LIVE Zayan: FG Format2 letterhead + bill-to + For org, no Fresa leftovers',
    { timeout: 120000 },
    async () => {
      const code = 'FG_INVOICE_FORMAT2_FCY_RPM_REF_490';
      mkdirSync(OUT, { recursive: true });
      const result = await generateOfficialMeasuredPdf(code, liveData());
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'FORMAT2_GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
      expect(doc.numPages).toBe(1);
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
      expect(text).toMatch(/QuickParcel hub Dubai/i);
      expect(text).toMatch(/www\.zoyan\.example/i);
      expect(text).toMatch(/Live Bill To LLC/);
      expect(text).toMatch(/Live Shipper LLC/);
      expect(text).toMatch(/For Zoyan Logistics/);
      expect(text).toMatch(/Printed By/i);

      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      expect(text).not.toMatch(/Powered [Bb]y\s*:?\s*Fresa/i);
      expect(text).not.toMatch(/DEMO LOGISTICS/i);
      expect(text).not.toMatch(/DEMO-SHIPPER/i);

      const letterhead = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y > 780,
      );
      expect(letterhead.length).toBeGreaterThanOrEqual(1);
      expect(letterhead[0]!.x).toBeGreaterThan(300);

      const contacts = items
        .filter((i) => i.x >= 350 && i.y >= 755 && i.y <= 800)
        .sort((a, b) => b.y - a.y);
      if (contacts.length >= 2) {
        for (let i = 0; i + 1 < contacts.length; i += 1) {
          const gap = contacts[i]!.y - contacts[i + 1]!.y;
          if (gap > 0.5) expect(gap).toBeGreaterThanOrEqual(7.5);
        }
      }

      await doc.destroy();
    },
  );

  it(
    'LIVE Zayan: FG Format6 FOR org + letterhead, no Fresa leftovers',
    { timeout: 120000 },
    async () => {
      const code = 'FG_INVOICE_FORMAT6_RPM_REF_691';
      mkdirSync(OUT, { recursive: true });
      const result = await generateOfficialMeasuredPdf(code, liveData());
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'FORMAT6_GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items
        .filter((i): i is { str: string } => Boolean(i && 'str' in i && i.str))
        .map((i) => String(i.str))
        .join(' ');

      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/FOR Zoyan Logistics/);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      await doc.destroy();
    },
  );

  it(
    'LIVE Zayan: FG Format7 issuer name + letterhead, no Fresa leftovers',
    { timeout: 120000 },
    async () => {
      const code = 'FG_INVOICE_FORMAT7_RPM_REF_894';
      mkdirSync(OUT, { recursive: true });
      const result = await generateOfficialMeasuredPdf(code, liveData());
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'FORMAT7_GENERATED.pdf'), bytes);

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
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);

      const issuer = items.filter(
        (i) => /^Zoyan Logistics$/i.test(i.str.trim()) && i.y < 60 && i.x < 120,
      );
      expect(issuer.length).toBeGreaterThanOrEqual(1);
      // AUTHORIZED SIGNATURE is static pin chrome (may be vector or image).
      const auth = items.filter((i) => /AUTHORIZED SIGNATURE/i.test(i.str));
      if (auth.length) {
        expect(auth[0]!.x).toBeGreaterThan(300);
      }

      await doc.destroy();
    },
  );

  it(
    'LIVE Zayan: FG Format9 letterhead only, no For chip / no Fresa leftovers',
    { timeout: 120000 },
    async () => {
      const code = 'FG_INVOICE_FORMAT9_RPM_REF_1055';
      mkdirSync(OUT, { recursive: true });
      const result = await generateOfficialMeasuredPdf(code, liveData());
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'FORMAT9_GENERATED.pdf'), bytes);

      const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items
        .filter((i): i is { str: string } => Boolean(i && 'str' in i && i.str))
        .map((i) => String(i.str))
        .join(' ');
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/QuickParcel hub Dubai/i);
      expect(text).not.toMatch(/For Zoyan Logistics/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/fresatechnologies/i);
      await doc.destroy();
    },
  );

  // Keep LETTERHEAD_ONLY referenced so the cluster stays explicit in the suite.
  it('lists letterhead-only FG codes', () => {
    expect(LETTERHEAD_ONLY.length).toBe(4);
  });
});
