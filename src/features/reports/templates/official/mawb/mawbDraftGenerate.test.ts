import { mkdirSync, writeFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { describe, expect, it } from 'vitest';
import { generateCatalogLayoutPdf } from '../../../utils/generateCatalogLayoutPdf';
import { generateOfficialMeasuredPdf } from '../generateOfficialMeasuredPdf';
import { getOfficialMeasuredFace } from '../officialFaceRegistry';
import { mapMawbToOfficialFaceData } from './mapMawbToOfficialFaceData';
import { MAWB_DRAFT_MEASURED_CODE } from './mawbDraftStamp';

const LIVE = {
  entityBound: true,
  companyName: 'KingFisher Wings LLC',
  companyAddress: 'Dubai Airport Free Zone, UAE',
  companyPhone: '+971-4-000-0000',
  shipperLines: ['GLOBAL EXPORTERS LTD', '12 Anna Salai', 'Chennai 600002, India'],
  consigneeLines: ['GULF IMPORT TRADING LLC', 'Deira, Dubai, United Arab Emirates'],
  mawbNo: '157-98765432',
  jobNumber: 'JB-2026-00042',
  pol: 'Chennai (MAA)',
  pod: 'Dubai International (DXB)',
  vesselFlight: 'EK9876 20-NOV-26',
  carrier: 'Emirates',
  currencyCode: 'USD',
  pieces: '20',
  grossWeight: '1250.00',
  measurement: '1250.00',
  commodity: 'PAPER CUPS\nSTC 20 CTN',
  accounting: 'FREIGHT PREPAID',
};

async function pageTexts(blob: Blob): Promise<{ pages: string[]; numPages: number }> {
  const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
  const pages: string[] = [];
  for (let index = 1; index <= doc.numPages; index += 1) {
    const page = await doc.getPage(index);
    const content = await page.getTextContent();
    pages.push(content.items.map((item) => ('str' in item ? item.str : '')).join(' '));
  }
  const numPages = doc.numPages;
  await doc.destroy();
  return { pages, numPages };
}

describe('MAWB_DRAFT_REPORT_FORMAT measured face', () => {
  it('promotes a usable face: IATA chrome plus the field slots a job fills', () => {
    const face = getOfficialMeasuredFace(MAWB_DRAFT_MEASURED_CODE);
    expect(face).toBeTruthy();
    expect(face!.pageCount).toBe(9);
    expect(face!.widthPt).toBe(595);
    expect(face!.heightPt).toBe(842);
    const keys = new Set(face!.fieldSlots.map((slot) => slot.key));
    for (const key of [
      'shipper',
      'consignee',
      'agent',
      'departure',
      'destination',
      'toCode',
      'byCarrier',
      'flightDate',
      'pieces',
      'grossWeight',
      'chargeableWeight',
      'nature',
      'total',
      'accounting',
      'mawbNo',
      'executedOn',
      'executedAt',
    ]) {
      expect(keys.has(key), key).toBe(true);
    }
    expect(face!.fieldSlots.length).toBeGreaterThan(30);
    const first = face!.pages[0]!;
    expect(first.lines.length).toBeGreaterThan(150);
    expect(first.rects.length).toBeGreaterThan(5);
    const chrome = first.texts.map((run) => run[0]).join(' ');
    expect(chrome).toContain('Shipper Name and Address');
    expect(chrome).toContain('ORIGINAL 3 (FOR SHIPPER)');
    // No Fresa demo identity or demo cargo baked into the chrome.
    expect(chrome).not.toMatch(/fresa|demo|PAPER CUPS|EMIRATES EK|23456882|NEHRU/i);
  });

  it('generates the entity-bound PDF: ORIGINAL 3 copy set, live shipper, no Fresa', async () => {
    const { blob, face } = await generateOfficialMeasuredPdf(
      MAWB_DRAFT_MEASURED_CODE,
      mapMawbToOfficialFaceData(LIVE),
    );
    mkdirSync('tools/tmp-mawb', { recursive: true });
    writeFileSync('tools/tmp-mawb/mawb-live.pdf', Buffer.from(await blob.arrayBuffer()));

    const { pages, numPages } = await pageTexts(blob);
    expect(numPages).toBe(face.pageCount);
    const first = pages[0]!;
    expect(first).toContain('ORIGINAL 3 (FOR SHIPPER)');
    expect(first).toMatch(/GLOBAL EXPORTERS\s+LTD/);
    expect(first).toMatch(/GULF IMPORT TRADING\s+LLC/);
    expect(first).toContain('KingFisher Wings LLC');
    expect(first).toContain('157-98765432');
    expect(first).toContain('157|MAA|98765432');
    expect(first).toContain('PAPER CUPS');
    expect(first).toContain('DXB');
    expect(first).toContain('Shipper Name and Address');
    for (const text of pages) {
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toContain('23456882');
      expect(text).not.toMatch(/NEHRU|EMIRATES EK|SEAWAY/i);
      // Job refs are never AWB serials.
      expect(text).not.toContain('JB-2026-00042');
    }
    // Full pin copy set still available when maxPages is not capped.
    expect(numPages).toBe(9);
    expect(pages[1]).toContain('ORIGINAL 2 (FOR CONSIGNEE)');
    expect(pages[8]).toContain('DRAFT');
  }, 60_000);

  it('never prints a job number as the AWB serial', async () => {
    const { blob } = await generateOfficialMeasuredPdf(
      MAWB_DRAFT_MEASURED_CODE,
      mapMawbToOfficialFaceData({ ...LIVE, mawbNo: 'JB-2026-00042' }),
    );
    const { pages } = await pageTexts(blob);
    expect(pages[0]).not.toContain('JB-2026-00042');
    expect(pages[0]).not.toMatch(/\b\d{3}-\d{8}\b/);
  }, 60_000);

  it('routes from-job generate as a single ORIGINAL 3 page (not the 9-copy set)', async () => {
    const generated = await generateCatalogLayoutPdf(MAWB_DRAFT_MEASURED_CODE, LIVE, {
      purpose: 'generate',
    });
    expect(generated?.blob.size).toBeGreaterThan(5000);
    const { pages, numPages } = await pageTexts(generated!.blob);
    expect(numPages).toBe(1);
    expect(pages[0]).toContain('ORIGINAL 3 (FOR SHIPPER)');
    expect(pages[0]).toContain('GLOBAL EXPORTERS LTD');
    expect(pages[0].toLowerCase()).not.toContain('fresa');
  }, 60_000);

  it('keeps shipper address left of the Account Number box', async () => {
    const longAddress =
      'house no p33, street 06, Peoples colony no 2, Faisalabad, Pakistan near main bazaar';
    const { blob } = await generateOfficialMeasuredPdf(
      MAWB_DRAFT_MEASURED_CODE,
      mapMawbToOfficialFaceData({
        ...LIVE,
        shipperLines: ['Hassan Ahmed', longAddress, 'Faisalabad, AE'],
      }),
      { maxPages: 1 },
    );
    const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
    const page = await doc.getPage(1);
    const content = await page.getTextContent();
    // Shipper cell baselines sit above ~740; Account Number divider ~x 160.
    // Ignore signature stamps that reuse the shipper name lower on the page.
    const accountEdge = 158;
    for (const item of content.items) {
      if (!('str' in item) || !('transform' in item)) continue;
      const str = String(item.str || '');
      const x = item.transform[4] ?? 0;
      const y = item.transform[5] ?? 0;
      if (y < 740 || x > 50) continue;
      if (!/house|Peoples|colony|Faisalabad|Pakistan|bazaar|Hassan|street|p33/i.test(str)) {
        continue;
      }
      const w =
        'width' in item && typeof item.width === 'number' && item.width > 0
          ? item.width
          : str.length * 4.2;
      expect(x + w, `shipper spill @(${x.toFixed(1)},${y.toFixed(1)}): "${str}"`).toBeLessThanOrEqual(
        accountEdge + 2,
      );
    }
    const joined = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');
    expect(joined).toMatch(/Hassan Ahmed/);
    expect(joined).toMatch(/house no p33|Peoples colony/i);
    await doc.destroy();
  }, 60_000);

  it('leaves unknown cells blank instead of inventing data', async () => {
    const { blob } = await generateOfficialMeasuredPdf(
      MAWB_DRAFT_MEASURED_CODE,
      mapMawbToOfficialFaceData({
        entityBound: true,
        companyName: 'KingFisher Wings LLC',
        shipperLines: ['SOLO SHIPPER'],
      }),
    );
    const { pages } = await pageTexts(blob);
    expect(pages[0]).toContain('SOLO SHIPPER');
    expect(pages[0]).not.toMatch(/\b176-\d{8}\b/);
    expect(pages[0]).not.toMatch(/PAPER CUPS|FREIGHT PREPAID|N\.V\.D\./);
  }, 60_000);
});
