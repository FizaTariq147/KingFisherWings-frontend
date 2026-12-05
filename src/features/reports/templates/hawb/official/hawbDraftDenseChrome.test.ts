import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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
  vesselFlight: 'EK9876 / 20-FEB-26',
  accounting: 'FREIGHT PREPAID',
  handling: 'CTN 1-10',
  invoiceDate: '18-FEB-26',
  executedAt: 'ABU DHABI',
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
      // UN/LOCODE AEAUH → IATA AUH on the top strip (never XXX).
      expect(text).toMatch(/176\|AUH\|99998888/);
      expect(text).toMatch(/176-99998888/);
      expect(text).toMatch(/17699998888/);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/EMIRATES/);
      expect(text).toMatch(/\bK\b/);
      expect(text).toMatch(/\bPP\b/);
      expect(text).toMatch(/\bEK9876\b/);
      expect(text).toMatch(/CTN/);
      expect(text).toMatch(/18-FEB-26/);
      expect(text).toMatch(/ABU DHABI/);
      expect(text.toLowerCase()).not.toContain('fresa');
      // Job number must not be painted twice on the top AWB strip.
      const jobHits = (text.match(/JBJOBAE112600024/g) || []).length;
      expect(jobHits).toBeLessThanOrEqual(1);
      // Executed-at must not dual-paint.
      const placeHits = (text.match(/ABU DHABI/g) || []).length;
      expect(placeHits).toBe(1);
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
      const items = content.items
        .filter((i): i is { str: string; transform: number[] } => 'str' in i && 'transform' in i)
        .map((i) => ({ str: i.str, x: i.transform[4] ?? 0, y: i.transform[5] ?? 0 }));
      const text = items.map((i) => i.str).join(' ');
      // Origin airport on AWB strip (pin 176|MAA|…), not destination DXB.
      expect(text).toMatch(/176\|MAA\|23456882/);
      expect(text).not.toMatch(/176\|DXB\|/);
      expect(text).toMatch(/DUBAI INTERNATIONAL AIRPORT/i);
      expect(text).toMatch(/EK9876EK9876\s*20-FEB-19/i);
      expect(text).toMatch(/\bEK9876\b/);
      expect(text).toMatch(/\bPP\b/);
      expect(text).toMatch(/\bDXB\b/);
      expect(text).toMatch(/CHENNAI/);
      expect(text).toMatch(/0\.00/);
      expect(text).toMatch(/\bS\b/);
      expect(text).toMatch(/CTN\s*1-20/i);
      expect(text).toMatch(/CTN\s*-\s*1-20/i);
      expect(text).toMatch(/17623456882/);
      expect(text).toMatch(/Accounting Information/i);
      // Cell labels must stay whole (value wipes used to clip these).
      expect(text).toMatch(/Issuing Carrier's Agent Name and city/);
      expect(text).toMatch(/Declared Value for Carriage/);
      expect(text).toMatch(/Declared Value for Customs/);
      expect(text).toMatch(/Airport of Destination/);
      // Section grid restroke keeps outer + mid rules (pin 10→585 / 825.5 / 49.5).
      expect(items.some((i) => /Accounting Information/i.test(i.str))).toBe(true);
      expect(text).toMatch(/CONDITIONS OF CONTRACT|accepted in apparent good order/i);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).not.toMatch(/BABU|AL NASER|FRESA DEMO/i);
      // No dual-paint on place / prepaid.
      const chennaiPlace = items.filter(
        (i) => Math.abs(i.y - 66.9) < 1 && /CHENNAI/i.test(i.str),
      );
      expect(chennaiPlace.length).toBe(1);
      const ppAt385 = items.filter(
        (i) => Math.abs(i.y - 524.2) < 1 && Math.abs(i.x - 385.8) < 1 && i.str === 'PP',
      );
      expect(ppAt385.length).toBe(1);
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
      expect(text).toMatch(/Issuing Carrier's Agent Name and city/);
      expect(text).toMatch(/Declared Value for Carriage/);
      expect(text).toMatch(/Declared Value for Customs/);
      expect(text).toMatch(/Airport of Destination/);
      expect(text).toMatch(/Signature of Issuing Carrier or its Agent/);
      expect(text).toMatch(/such part is properly/);
      expect(text).toMatch(/EXTRA COPY/i);
      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).not.toMatch(/BABU|AL NASER|FRESA DEMO/i);
      // Org logo in pin box @387,785.
      const ops = await page.getOperatorList();
      const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      type M = [number, number, number, number, number, number];
      const stack: M[] = [[1, 0, 0, 1, 0, 0]];
      const mul = (a: number[], b: M): M => [
        a[0]! * b[0] + a[1]! * b[2],
        a[0]! * b[1] + a[1]! * b[3],
        a[2]! * b[0] + a[3]! * b[2],
        a[2]! * b[1] + a[3]! * b[3],
        a[4]! * b[0] + a[5]! * b[2] + b[4],
        a[4]! * b[1] + a[5]! * b[3] + b[5],
      ];
      let ctm = stack[0]!;
      let logoHits = 0;
      for (let i = 0; i < ops.fnArray.length; i += 1) {
        const fn = ops.fnArray[i];
        const a = (ops.argsArray[i] || []) as number[];
        if (fn === OPS.save) stack.push(ctm.slice() as M);
        else if (fn === OPS.restore) {
          stack.pop();
          ctm = stack[stack.length - 1]!;
        } else if (fn === OPS.transform) {
          ctm = mul(a, ctm);
          stack[stack.length - 1] = ctm;
        } else if (
          fn === OPS.paintImageXObject ||
          fn === OPS.paintInlineImageXObject ||
          fn === OPS.paintImageMaskXObject
        ) {
          if (ctm[4]! > 380 && ctm[4]! < 470 && ctm[5]! > 770 && ctm[5]! < 830) logoHits += 1;
        }
      }
      expect(logoHits, 'Draft-2 org logo in pin box').toBeGreaterThan(0);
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
