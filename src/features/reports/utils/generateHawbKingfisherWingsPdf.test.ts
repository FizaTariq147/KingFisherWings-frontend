import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { listHawbFormats, listHawbFormatsWithHouse } from '../constants/hawbFormatCatalog';
import { listAllRegisteredFormatCatalogEntries } from '../data/resolveAnyFormatUiLayout';
import { listHawbFormatUiLayouts } from '../data/hawbFormatUiLayouts';
import { fresaCatalogBandForTemplate, groupColumnIntoBands } from './fresaCatalogBand';
import { generateCatalogLayoutPdf, prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  HAWB_KINGFISHER_WINGS_CODE,
  isHawbKingfisherWingsCode,
} from './generateHawbKingfisherWingsPdf';
import type { ReportTemplate } from '../types/reportCatalog.types';
import {
  DASHBOARD_HOUSE_HAWB_NAME,
  isDashboardHouseHawbHighlight,
} from './dashboardHouseHblHighlight';
import { shouldExposeHawbInPrimaryCatalogue } from './officialFormatGovernance';

const LIVE = {
  entityBound: true,
  companyName: 'KINGFISHER WINGS LOGISTICS LLC DUBAI',
  companyAddress: 'Dubai, UAE',
  shipperLines: ['ACME EXPORTS LLC', 'Jebel Ali, Dubai, UAE'],
  consigneeLines: ['BETA IMPORTS LTD', 'Karachi, Pakistan'],
  shipperAccountNo: 'SHP-10021',
  consigneeAccountNo: 'CNE-20045',
  hawbNo: 'KFW-HAWB-260021',
  mawbNo: '176-12345675',
  bookingNo: 'BK-7788',
  vesselFlight: 'EK601',
  carrier: 'Emirates',
  portOfLoading: 'DXB',
  portOfDischarge: 'KHI',
  pieces: '12',
  grossWeight: '240',
  measurement: '280',
  commodity: 'Auto spare parts',
  freightTermsNote: 'PREPAID',
  currencyCode: 'AED',
  accounting: 'JOB NO.: JOB-AE-12-26-00021',
  executedOn: '21-DEC-26',
  executedAt: 'DXB',
  etd: '22-DEC-26',
  jobNumber: 'JOB-AE-12-26-00021',
  handling: 'KEEP DRY',
};

describe('AWB Kingfisher Wings', () => {
  it('is registered first in the AIR FREIGHT → HAWB band', () => {
    expect(isHawbKingfisherWingsCode(HAWB_KINGFISHER_WINGS_CODE)).toBe(true);
    expect(listHawbFormatUiLayouts()[0]?.code).toBe(HAWB_KINGFISHER_WINGS_CODE);
    expect(listHawbFormatsWithHouse()[0]?.code).toBe(HAWB_KINGFISHER_WINGS_CODE);
    expect(listHawbFormats()).toHaveLength(5);
    expect(shouldExposeHawbInPrimaryCatalogue(HAWB_KINGFISHER_WINGS_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(HAWB_KINGFISHER_WINGS_CODE)).toBe(true);
    expect(
      listAllRegisteredFormatCatalogEntries().some(
        (row) => row.code.toUpperCase() === HAWB_KINGFISHER_WINGS_CODE,
      ),
    ).toBe(true);

    const airItems = listAllRegisteredFormatCatalogEntries()
      .filter((row) => row.family === 'air_docs')
      .map(
        (row): ReportTemplate => ({
          id: row.code,
          code: row.code,
          name: row.name,
          family: row.family,
          contexts: ['job'],
          formats: ['PDF'],
          is_active: true,
        }),
      );
    const bands = groupColumnIntoBands('air', airItems, (a, b) => {
      const pin = (code: string) => (/^HAWB_KINGFISHER_WINGS$/i.test(code) ? -110 : 0);
      const p = pin(a.code) - pin(b.code);
      if (p !== 0) return p;
      return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    });
    const hawb = bands.find((b) => b.id === 'hawb');
    expect(hawb).toBeTruthy();
    expect(hawb!.items[0]?.code).toBe(HAWB_KINGFISHER_WINGS_CODE);
    expect(fresaCatalogBandForTemplate(hawb!.items[0]!)).toBe('hawb');
    expect(isDashboardHouseHawbHighlight(HAWB_KINGFISHER_WINGS_CODE)).toBe(true);
    expect(DASHBOARD_HOUSE_HAWB_NAME).toBe('AWB Kingfisher Wings');
  });

  it(
    'generates house AWB from live job data — one page, no terms',
    { timeout: 90_000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(HAWB_KINGFISHER_WINGS_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(2500);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes, useSystemFonts: true }).promise;
      expect(doc.numPages).toBe(1);

      const page1 = await doc.getPage(1);
      const vp = page1.getViewport({ scale: 1 });
      expect(Math.round(vp.width)).toBe(595);
      expect(Math.round(vp.height)).toBe(842);

      const content = await page1.getTextContent();
      const text = content.items.map((i) => ('str' in i ? String(i.str) : '')).join(' ');
      expect(text).toMatch(/Air Waybill/i);
      expect(text).toMatch(/KFW-HAWB-260021/);
      expect(text).toMatch(/Shipper's Name and Address/i);
      expect(text).toMatch(/Shipper's Account Number/i);
      expect(text).toMatch(/Consignee's Account Number/i);
      expect(text).toMatch(/SHP-10021/);
      expect(text).toMatch(/CNE-20045/);
      expect(text).toMatch(/ACME EXPORTS/);
      expect(text).toMatch(/BETA IMPORTS/);
      expect(text).toMatch(/DXB/);
      expect(text).toMatch(/KHI/);
      expect(text).toMatch(/Auto spare parts/i);
      expect(text).toMatch(/PREPAID/i);
      expect(text).toMatch(/Weight Charge \(Prepaid\)/);
      expect(text).toMatch(/Weight Charge \(Collect\)/);
      expect(text).toMatch(/Valuation Charge/);
      expect(text).toMatch(/Total Other Charges Due Agent/);
      expect(text).toMatch(/Total Other Charges Due Carrier/);
      expect(text).toMatch(/Total Prepaid/);
      expect(text).toMatch(/Total Collect/);
      expect(text).toMatch(/Currency Conversion Rates/);
      expect(text).toMatch(/CC Charges in Dest\. Currency/);
      expect(text).toMatch(/For Carriers Use only/);
      expect(text).toMatch(/Charges at Destination/);
      expect(text).toMatch(/Total Collect Charges/);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/Airway Terms and Conditions/i);

      await doc.destroy();
    },
  );
});
