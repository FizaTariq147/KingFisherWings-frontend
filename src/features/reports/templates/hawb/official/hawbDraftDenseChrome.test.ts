import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateHawbOfficialPdf } from './generateHawbOfficialPdf';

const liveJob = {
  entityBound: true,
  companyName: 'Zoyan Logistics',
  companyPhone: '+971541266616',
  carrier: 'EMIRATES',
  mawbNo: '176-99998888',
  hawbNo: 'JBJOBAE112600024',
  shipperLines: [
    'Hassan Ahmed',
    'house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan',
    'Faisalabad, AE',
    '+97134878928',
  ],
  consigneeLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  pieces: '10',
  grossWeight: '100',
  measurement: '100',
  commodity: 'General merchandise',
  pol: 'AEAUH',
  pod: 'AUABP',
  currencyCode: 'AED',
  declaredCarriage: 'N.V.D.',
  insurance: 'NIL',
} as const;

describe('HAWB Draft dense chrome (no leftover Fresa AWB strip)', () => {
  it(
    'skips pin 176|MAA| strip and stamps org agent + live top AWB',
    { timeout: 45000 },
    async () => {
      const { blob } = await generateHawbOfficialPdf(
        'HAWB_DRAFT_REPORT_FORMAT',
        { ...liveJob },
        { appendCustomerTerms: false },
      );

      const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');
      expect(text).not.toMatch(/176\|MAA\|23456882/);
      expect(text).toMatch(/176\|/);
      expect(text).toMatch(/99998888|176-99998888/);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/EMIRATES/);
      expect(text).toMatch(/\bK\b/);
      expect(text.toLowerCase()).not.toContain('fresa');
      // Job number must not be painted twice on the top AWB strip.
      const jobHits = (text.match(/JBJOBAE112600024/g) || []).length;
      expect(jobHits).toBeLessThanOrEqual(1);
      await doc.destroy();
    },
  );

  it(
    'does not paint a job number onto the top AWB strip when MAWB is missing',
    { timeout: 45000 },
    async () => {
      const { blob } = await generateHawbOfficialPdf(
        'HAWB_DRAFT_REPORT_FORMAT',
        {
          entityBound: true,
          companyName: 'Zoyan Logistics',
          hawbNo: 'JBJOBAE112600024',
          jobNumber: 'JBJOBAE112600024',
          shipperLines: ['LIVE SHIPPER'],
          consigneeLines: ['LIVE CONSIGNEE'],
          pieces: '2',
          grossWeight: '10',
          commodity: 'General merchandise',
        },
        { appendCustomerTerms: false },
      );
      const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items
        .filter((i): i is { str: string; transform: number[] } => 'str' in i && 'transform' in i)
        .map((i) => ({ str: i.str, y: i.transform[5] ?? 0 }));
      const topStrip = items.filter((i) => i.y > 820 && /JBJOBAE112600024/i.test(i.str));
      expect(topStrip.length).toBe(0);
      expect(items.some((i) => /Zoyan Logistics/i.test(i.str))).toBe(true);
      await doc.destroy();
    },
  );

  it(
    'Draft-2 stamps org agent + HAWB ref and drops MAA/DXB demo strip',
    { timeout: 45000 },
    async () => {
      const { blob } = await generateHawbOfficialPdf(
        'HAWB_DRAFT_REPORT_FORMAT_2',
        {
          ...liveJob,
          // Real HAWB serial — job numbers (JB…) must not paint as HAWB NO.
          hawbNo: 'HAWB-AE-00024',
          jobNumber: 'JBJOBAE112600024',
        },
        { appendCustomerTerms: false },
      );
      const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items
        .filter((i): i is { str: string; transform: number[] } => 'str' in i && 'transform' in i)
        .map((i) => ({ str: i.str, y: i.transform[5] ?? 0, x: i.transform[4] ?? 0 }));
      const text = items.map((i) => i.str).join(' ');
      expect(text).not.toMatch(/MAA\/DXB\/1900014/);
      expect(text).not.toMatch(/176\|MAA\|23456882/);
      expect(text).toMatch(/HAWB-AE-00024/);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/\bK\b/);
      expect(text.toLowerCase()).not.toContain('fresa');
      // Job number must not double as the top HAWB NO chrome.
      const topHawb = items.filter((i) => i.y > 820 && /JBJOBAE112600024/i.test(i.str));
      expect(topHawb.length).toBe(0);
      await doc.destroy();
    },
  );

  it(
    'catalogue unbound matches pin density (MAA strip, PP, place, flight, destination)',
    { timeout: 45000 },
    async () => {
      const { blob } = await generateHawbOfficialPdf(
        'HAWB_DRAFT_REPORT_FORMAT',
        {
          companyName: 'Zoyan Logistics',
          companyAddress: 'Dubai, UAE',
          companyEmail: 'ops@zoyan.example',
        },
        { appendCustomerTerms: false },
      );
      mkdirSync('tools/tmp-hawb-draft', { recursive: true });
      const pdfPath = 'tools/tmp-hawb-draft/system.pdf';
      writeFileSync(pdfPath, Buffer.from(await blob.arrayBuffer()));

      const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');
      // Origin airport on AWB strip (pin 176|MAA|…), not destination DXB.
      expect(text).toMatch(/176\|MAA\|23456882/);
      expect(text).not.toMatch(/176\|DXB\|/);
      expect(text).toMatch(/DUBAI INTERNATIONAL AIRPORT/i);
      expect(text).toMatch(/EK9876EK9876\s*20-FEB-19/i);
      expect(text).toMatch(/\bEK9876\b/);
      expect(text).toMatch(/\bPP\b/);
      expect(text).toMatch(/CHENNAI/);
      expect(text).toMatch(/0\.00/);
      expect(text).toMatch(/\bS\b/);
      expect(text).toMatch(/CTN/);
      expect(text).toMatch(/Accounting Information/i);
      expect(text).toMatch(/CONDITIONS OF CONTRACT|accepted in apparent good order/i);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).not.toMatch(/BABU|AL NASER|FRESA DEMO/i);
      await doc.destroy();
    },
  );

  it(
    'Draft-2 catalogue unbound matches pin density (HAWB NO, PP, EK9876, place, zeros)',
    { timeout: 45000 },
    async () => {
      const logoBytes = readFileSync('public/kingfisher-logo.png');
      const logoUrl = `data:image/png;base64,${logoBytes.toString('base64')}`;
      const { blob } = await generateHawbOfficialPdf(
        'HAWB_DRAFT_REPORT_FORMAT_2',
        {
          companyName: 'Zoyan Logistics',
          companyAddress: 'Dubai, UAE',
          companyEmail: 'ops@zoyan.example',
          logoUrl,
        },
        { appendCustomerTerms: false },
      );
      mkdirSync('tools/tmp-hawb-draft2', { recursive: true });
      writeFileSync(
        'tools/tmp-hawb-draft2/system.pdf',
        Buffer.from(await blob.arrayBuffer()),
      );

      const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items
        .filter((i): i is { str: string; transform: number[] } => 'str' in i && 'transform' in i)
        .map((i) => ({ str: i.str, x: i.transform[4] ?? 0, y: i.transform[5] ?? 0 }));
      const text = items.map((i) => i.str).join(' ');

      expect(text).toMatch(/Air Waybill/i);
      expect(text).toMatch(/HAWB NO\./i);
      expect(text).toMatch(/MAA\/DXB\/1900014/);
      expect(text).toMatch(/MASTER AWB|176-?23456882/i);
      expect(text).toMatch(/DUBAI INTERNATIONAL AIRPORT/i);
      expect(text).toMatch(/EK9876EK9876\s*20-FEB-19/i);
      expect(text).toMatch(/\bEK9876\b/);
      expect(text).toMatch(/\bPP\b/);
      expect(text).toMatch(/CHENNAI/);
      expect(text).toMatch(/0\.00/);
      expect(text).toMatch(/\bS\b/);
      expect(text).toMatch(/N\.C\.V/);
      expect(text).toMatch(/FREIGHT PREPAID/i);
      expect(text).toMatch(/Accounting Information/i);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).not.toMatch(/BABU|AL NASER|FRESA DEMO/i);
      expect(text).not.toMatch(/DIMS\s+IN\s+CM/i);
      // Org name in Issued-by / agent — not spilling into shipper band (y>780).
      const shipperBandOrg = items.filter(
        (i) => i.y > 780 && /Zoyan Logistics|QUICK TRANSPORT/i.test(i.str),
      );
      expect(shipperBandOrg.length).toBe(0);
      await doc.destroy();
    },
  );
});
