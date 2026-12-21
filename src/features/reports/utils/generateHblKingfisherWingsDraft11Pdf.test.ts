import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { listHblFormats } from '../constants/hblFormatCatalog';
import { listAllRegisteredFormatCatalogEntries } from '../data/resolveAnyFormatUiLayout';
import { listHblFormatUiLayouts } from '../data/hblFormatUiLayouts';
import { fresaCatalogBandForTemplate, groupColumnIntoBands } from './fresaCatalogBand';
import { generateCatalogLayoutPdf, prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  HBL_KINGFISHER_WINGS_DRAFT_11_CODE,
  isHblKingfisherWingsDraft11Code,
} from './generateHblKingfisherWingsDraft11Pdf';
import {
  DASHBOARD_HOUSE_HBL_DRAFT_NAME,
  isDashboardHouseFormatHighlight,
  isDashboardHouseHblDraftHighlight,
} from './dashboardHouseHblHighlight';
import type { ReportTemplate } from '../types/reportCatalog.types';

const LIVE = {
  entityBound: true,
  companyName: 'KINGFISHER WINGS LOGISTICS LLC DUBAI',
  companyAddress: 'Dubai, UAE',
  shipperLines: ['ACME EXPORTS LLC', 'Jebel Ali, Dubai, UAE'],
  consigneeLines: ['BETA IMPORTS LTD', 'Karachi, Pakistan'],
  notifyLines: ['BETA IMPORTS LTD', 'Karachi, Pakistan'],
  hblNo: 'KFW-HBL-260021',
  bookingNo: 'BK-7788',
  voyageNo: '026W',
  vesselFlight: 'MSC OSCAR / 026W',
  placeOfReceipt: 'Jebel Ali, UAE',
  portOfLoading: 'Jebel Ali, UAE',
  portOfDischarge: 'Karachi, Pakistan',
  placeOfDelivery: 'Karachi, Pakistan',
  pieces: '120',
  grossWeight: '18500',
  commodity: 'Auto spare parts',
  containerNo: 'MSCU1234567',
  containerType: "40' HC",
  sealNo: 'SL445566',
  freightTermsNote: 'PREPAID',
  loadType: 'CY/CY FCL/FCL',
  numberOfBls: '3',
  executedOn: '21-DEC-26',
  shippedOnBoardDate: '20-DEC-26',
  jobNumber: 'JOB-AE-12-26-00021',
  marks: 'BETA / KARACHI',
};

describe('HBL Kingfisher Wings Draft 1.1', () => {
  it('is registered directly below HBL Kingfisher Wings', () => {
    expect(isHblKingfisherWingsDraft11Code(HBL_KINGFISHER_WINGS_DRAFT_11_CODE)).toBe(true);
    expect(listHblFormatUiLayouts()[0]?.code).toBe('HBL_KINGFISHER_WINGS');
    expect(listHblFormatUiLayouts()[1]?.code).toBe(HBL_KINGFISHER_WINGS_DRAFT_11_CODE);
    expect(listHblFormats()[0]?.code).toBe('HBL_KINGFISHER_WINGS');
    expect(listHblFormats()[1]?.code).toBe(HBL_KINGFISHER_WINGS_DRAFT_11_CODE);
    expect(listHblFormats()[1]?.name).toBe('HBL Kingfisher Wings Draft 1.1');
    expect(prefersDedicatedClientPdfOverPack(HBL_KINGFISHER_WINGS_DRAFT_11_CODE)).toBe(true);
    expect(
      listAllRegisteredFormatCatalogEntries().some(
        (row) => row.code.toUpperCase() === HBL_KINGFISHER_WINGS_DRAFT_11_CODE,
      ),
    ).toBe(true);

    const seaItems = listAllRegisteredFormatCatalogEntries()
      .filter((row) => row.family === 'sea_docs')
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
    const bands = groupColumnIntoBands('sea', seaItems, (a, b) => {
      const pin = (code: string) =>
        /^HBL_KINGFISHER_WINGS$/i.test(code)
          ? -110
          : /^HBL_KINGFISHER_WINGS_DRAFT_1_1$/i.test(code)
            ? -105
            : /^HBL_CMA_CGM_SHIPPING_INSTRUCTIONS$/i.test(code)
              ? -100
              : 0;
      const p = pin(a.code) - pin(b.code);
      if (p !== 0) return p;
      return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    });
    const hbl = bands.find((b) => b.id === 'hbl');
    expect(hbl).toBeTruthy();
    expect(hbl!.items[0]?.code).toBe('HBL_KINGFISHER_WINGS');
    expect(hbl!.items[1]?.code).toBe(HBL_KINGFISHER_WINGS_DRAFT_11_CODE);
    expect(fresaCatalogBandForTemplate(hbl!.items[1]!)).toBe('hbl');
    expect(isDashboardHouseHblDraftHighlight(HBL_KINGFISHER_WINGS_DRAFT_11_CODE)).toBe(true);
    expect(isDashboardHouseFormatHighlight(HBL_KINGFISHER_WINGS_DRAFT_11_CODE)).toBe(true);
    expect(DASHBOARD_HOUSE_HBL_DRAFT_NAME).toBe('HBL Kingfisher Wings Draft 1.1');
  });

  it(
    'generates Draft 1.1 from live job data — one page, no terms, no invented demo leftovers',
    { timeout: 90_000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(HBL_KINGFISHER_WINGS_DRAFT_11_CODE, LIVE, {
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
      expect(text).toMatch(/DRAFT/);
      expect(text).toMatch(/Bill of Lading Number/i);
      expect(text).toMatch(/KFW-HBL-260021/);
      const hblItem = content.items.find(
        (item) => 'str' in item && String(item.str).includes('KFW-HBL-260021'),
      ) as { str: string; transform: number[] } | undefined;
      expect(hblItem).toBeTruthy();
      expect(hblItem!.transform[4]).toBeGreaterThan(400);
      expect(text).toMatch(/ACME EXPORTS/);
      expect(text).toMatch(/BETA IMPORTS/);
      expect(text).toMatch(/MSCU1234567/);
      expect(text).toMatch(/Auto spare parts/i);
      expect(text).toMatch(/Jebel Ali/i);
      expect(text).toMatch(/Karachi/i);
      expect(text).toMatch(/FREIGHT PREPAID/i);
      expect(text).toMatch(/CY\/CY FCL\/FCL/);
      expect(text).toMatch(/PARTICULARS DECLARED BY THE SHIPPER/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/CONDITIONS OF CONTRACT ON THE REVERSE/i);

      await doc.destroy();
    },
  );

  it(
    'leaves freight, load type and originals blank when the job has none',
    { timeout: 90_000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_KINGFISHER_WINGS_DRAFT_11_CODE,
        {
          entityBound: true,
          companyName: 'KINGFISHER WINGS LOGISTICS LLC DUBAI',
          shipperLines: ['ACME EXPORTS LLC'],
          consigneeLines: ['BETA IMPORTS LTD'],
          hblNo: 'KFW-HBL-260021',
        },
        { purpose: 'generate' },
      );
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes, useSystemFonts: true }).promise;
      const page1 = await doc.getPage(1);
      const content = await page1.getTextContent();
      const text = content.items.map((i) => ('str' in i ? String(i.str) : '')).join(' ');
      expect(text).not.toMatch(/FREIGHT PREPAID/i);
      expect(text).not.toMatch(/CY\/CY FCL\/FCL/);
      expect(text).not.toMatch(/\b03\b/);
      await doc.destroy();
    },
  );
});
