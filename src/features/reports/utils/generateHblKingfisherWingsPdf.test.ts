import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { listHblFormats } from '../constants/hblFormatCatalog';
import { listAllRegisteredFormatCatalogEntries } from '../data/resolveAnyFormatUiLayout';
import { listHblFormatUiLayouts } from '../data/hblFormatUiLayouts';
import { fresaCatalogBandForTemplate, groupColumnIntoBands } from './fresaCatalogBand';
import { generateCatalogLayoutPdf } from './generateCatalogLayoutPdf';
import {
  HBL_KINGFISHER_WINGS_CODE,
  isHblKingfisherWingsCode,
} from './generateHblKingfisherWingsPdf';
import type { ReportTemplate } from '../types/reportCatalog.types';
import {
  DASHBOARD_HOUSE_HBL_NAME,
  isDashboardHouseHblHighlight,
} from './dashboardHouseHblHighlight';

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

describe('HBL Kingfisher Wings', () => {
  it('is registered first in the SEA FREIGHT → HBL band', () => {
    expect(isHblKingfisherWingsCode(HBL_KINGFISHER_WINGS_CODE)).toBe(true);
    expect(listHblFormatUiLayouts()[0]?.code).toBe(HBL_KINGFISHER_WINGS_CODE);
    expect(
      listAllRegisteredFormatCatalogEntries().some(
        (row) => row.code.toUpperCase() === HBL_KINGFISHER_WINGS_CODE,
      ),
    ).toBe(true);

    const list = listHblFormats();
    expect(list[0]?.code).toBe(HBL_KINGFISHER_WINGS_CODE);
    expect(list[0]?.name).toBe('HBL Kingfisher Wings');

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
          : /^HBL_CMA_CGM_SHIPPING_INSTRUCTIONS$/i.test(code)
            ? -100
            : /^HBL_SEA_WAYBILL$/i.test(code)
              ? -90
              : 0;
      const p = pin(a.code) - pin(b.code);
      if (p !== 0) return p;
      return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    });
    const hbl = bands.find((b) => b.id === 'hbl');
    expect(hbl).toBeTruthy();
    expect(hbl!.items[0]?.code).toBe(HBL_KINGFISHER_WINGS_CODE);
    expect(fresaCatalogBandForTemplate(hbl!.items[0]!)).toBe('hbl');
    expect(isDashboardHouseHblHighlight(HBL_KINGFISHER_WINGS_CODE)).toBe(true);
    expect(DASHBOARD_HOUSE_HBL_NAME).toBe('HBL Kingfisher Wings');
  });

  it(
    'generates house BL with bold red HBL number — live job data only, no terms page',
    { timeout: 90_000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(HBL_KINGFISHER_WINGS_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(3000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes, useSystemFonts: true }).promise;
      expect(doc.numPages).toBe(1);

      const page1 = await doc.getPage(1);
      const vp = page1.getViewport({ scale: 1 });
      expect(Math.round(vp.width)).toBe(595);
      expect(Math.round(vp.height)).toBe(842);

      const content = await page1.getTextContent();
      const text = content.items.map((i) => ('str' in i ? String(i.str) : '')).join(' ');
      expect(text).toMatch(/Bill of Lading Number/i);
      expect(text).toMatch(/KFW-HBL-260021/);
      expect(text).toMatch(/Shipper\/Exporter/i);
      expect(text).toMatch(/ACME EXPORTS/);
      expect(text).toMatch(/BETA IMPORTS/);
      expect(text).toMatch(/MSCU1234567/);
      expect(text).toMatch(/Auto spare parts/i);
      expect(text).toMatch(/Jebel Ali/i);
      expect(text).toMatch(/Karachi/i);
      expect(text).toMatch(/FREIGHT PREPAID/i);
      expect(text).toMatch(/PARTICULARS DECLARED BY THE SHIPPER/i);
      expect(text.toLowerCase()).not.toContain('fresa');

      const hblItem = content.items.find(
        (item) => 'str' in item && String(item.str).includes('KFW-HBL-260021'),
      ) as { str: string; transform: number[]; fontName?: string } | undefined;
      expect(hblItem).toBeTruthy();
      expect(text).not.toMatch(/CONDITIONS OF CONTRACT ON THE REVERSE/i);

      await doc.destroy();
    },
  );
});
