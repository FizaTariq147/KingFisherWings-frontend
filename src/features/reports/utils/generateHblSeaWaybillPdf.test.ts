import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { listHblFormats } from '../constants/hblFormatCatalog';
import { listAllRegisteredFormatCatalogEntries } from '../data/resolveAnyFormatUiLayout';
import { listHblFormatUiLayouts } from '../data/hblFormatUiLayouts';
import { fresaCatalogBandForTemplate, groupColumnIntoBands } from './fresaCatalogBand';
import { generateCatalogLayoutPdf } from './generateCatalogLayoutPdf';
import { HBL_CMA_CGM_SHIPPING_INSTRUCTIONS_CODE } from './generateHblCmaCgmShippingInstructionsPdf';
import {
  HBL_SEA_WAYBILL_CODE,
  isHblSeaWaybillCode,
} from './generateHblSeaWaybillPdf';
import type { ReportTemplate } from '../types/reportCatalog.types';

const LIVE = {
  entityBound: true,
  companyName: 'King Fisher Wings LLC',
  companyAddress: 'Dubai, UAE',
  companyPhone: '+971541266616',
  shipperLines: [
    'TRENDY PRODUCTS CO., LTD',
    '779-12, DAE LIM 3-DONG',
    'YOUNG DEUNG PO, SEOUL, KOREA',
    'TEL : 833-5058',
  ],
  consigneeLines: [
    'CARGO CONNECT LOGISTICS- FZCO',
    'DSO IFZA - IFZA PROPERTIES DUBAI',
    'SILICONE OASIS, DUBAI, U.A.E',
  ],
  notifyLines: [
    'CARGO CONNECT LOGISTICS- FZCO',
    'DSO IFZA - IFZA PROPERTIES DUBAI',
    'SILICONE OASIS, DUBAI, U.A.E',
  ],
  hblNo: 'SELA76095201',
  bookingNo: 'SELA76095201',
  voyageNo: '0022W',
  vesselFlight: 'HMM RAON / 0022W',
  placeOfReceipt: 'BUSAN, KOREA',
  portOfLoading: 'BUSAN, KOREA',
  portOfDischarge: 'JEBEL ALI, U.A.E.',
  placeOfDelivery: 'JEBEL ALI, U.A.E.',
  pieces: '616',
  grossWeight: '10450.000',
  measurement: '70.3000',
  commodity: 'MANICURE IMPLEMENTS',
  containerNo: 'SEGU5697999',
  containerType: "40'H DC",
  sealNo: '25H0294483',
  freightTermsNote: 'PREPAID',
  loadType: 'CY / CY',
  numberOfBls: 'NIL',
  executedAt: 'SEOUL, KOREA',
  executedOn: 'DEC. 28, 2025',
  shippedOnBoardDate: 'DEC. 28, 2025',
  jobNumber: 'JOB-TP-251218',
  marks: 'NAJAFI TRADING\nDUBAI',
};

describe('HBL Sea Waybill', () => {
  it('is registered directly under HBL Shipping Instructions', () => {
    expect(isHblSeaWaybillCode(HBL_SEA_WAYBILL_CODE)).toBe(true);
    expect(listHblFormatUiLayouts()[0]?.code).toBe('HBL_KINGFISHER_WINGS');
    expect(listHblFormatUiLayouts()[1]?.code).toBe('HBL_KINGFISHER_WINGS_DRAFT_1_1');
    expect(listHblFormatUiLayouts()[2]?.code).toBe(HBL_CMA_CGM_SHIPPING_INSTRUCTIONS_CODE);
    expect(listHblFormatUiLayouts()[3]?.code).toBe(HBL_SEA_WAYBILL_CODE);
    expect(
      listAllRegisteredFormatCatalogEntries().some(
        (row) => row.code.toUpperCase() === HBL_SEA_WAYBILL_CODE,
      ),
    ).toBe(true);

    const list = listHblFormats();
    expect(list[0]?.code).toBe('HBL_KINGFISHER_WINGS');
    expect(list[1]?.code).toBe('HBL_KINGFISHER_WINGS_DRAFT_1_1');
    expect(list[2]?.code).toBe(HBL_CMA_CGM_SHIPPING_INSTRUCTIONS_CODE);
    expect(list[3]?.code).toBe(HBL_SEA_WAYBILL_CODE);
    expect(list[3]?.name).toBe('HBL Sea Waybill');

    const seaItems = listAllRegisteredFormatCatalogEntries()
      .filter((row) => row.family === 'sea_docs')
      .map(
        (row): ReportTemplate => ({
          id: row.code,
          code: row.code,
          name: row.name,
          family: row.family,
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
              : /^HBL_SEA_WAYBILL$/i.test(code)
                ? -90
                : 0;
      const p = pin(a.code) - pin(b.code);
      if (p !== 0) return p;
      return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    });
    const hbl = bands.find((b) => b.id === 'hbl');
    expect(hbl).toBeTruthy();
    expect(hbl!.items[0]?.code).toBe('HBL_KINGFISHER_WINGS');
    expect(hbl!.items[1]?.code).toBe('HBL_KINGFISHER_WINGS_DRAFT_1_1');
    expect(hbl!.items[2]?.code).toBe(HBL_CMA_CGM_SHIPPING_INSTRUCTIONS_CODE);
    expect(hbl!.items[3]?.code).toBe(HBL_SEA_WAYBILL_CODE);
    expect(fresaCatalogBandForTemplate(hbl!.items[3]!)).toBe('hbl');
  });

  it(
    'generates SEA WAYBILL face + BL Terms from job data — no Fresa / HMM invent',
    { timeout: 90_000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(HBL_SEA_WAYBILL_CODE, LIVE, {
        purpose: 'generate',
      });
      expect(generated?.blob.size).toBeGreaterThan(3000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes, useSystemFonts: true }).promise;
      expect(doc.numPages).toBeGreaterThanOrEqual(2);

      const page1 = await doc.getPage(1);
      const vp = page1.getViewport({ scale: 1 });
      expect(Math.round(vp.width)).toBe(595);
      expect(Math.round(vp.height)).toBe(842);

      const content = await page1.getTextContent();
      const text = content.items.map((i) => ('str' in i ? String(i.str) : '')).join(' ').replace(/\s+/g, ' ');
      // Pin underlay chrome (exact reference labels / title — no invented page frame).
      expect(text).toMatch(/SEA WAYBILL/i);
      expect(text).toMatch(/NON-NEGOTIABLE COPY/i);
      expect(text).toMatch(/Shipper\/Exporter/i);
      expect(text).toMatch(/PARTICULARS FURNISHED BY SHIPPER/i);
      expect(text).toMatch(/Hague-Visby Rules/i);
      // Mid-page watermark (reference COPY / Non Negotiable)
      expect(text).toMatch(/\bCOPY\b/);
      expect(text).toMatch(/Non Negotiable/i);
      // Live job stamps
      expect(text).toMatch(/TRENDY PRODUCTS/);
      expect(text).toMatch(/CARGO CONNECT/);
      expect(text).toMatch(/SELA76095201/);
      expect(text).toMatch(/HMM RAON/);
      expect(text).toMatch(/0022W/);
      expect(text).not.toMatch(/HMM RAON\s+V#\s+HMM RAON/i);
      expect(text).toMatch(/BUSAN/);
      expect(text).toMatch(/JEBEL ALI/);
      expect(text).toMatch(/SEGU5697999/);
      expect(text).toMatch(/25H0294483/);
      expect(text).toMatch(/MANICURE IMPLEMENTS/);
      // Container No. / Seal No. stamped as identity (not truncated out of the face).
      expect(text).toMatch(/SEGU5697999[\s\S]{0,40}25H0294483/);
      expect(text).toMatch(/FREIGHT PREPAID/i);
      expect(text).toMatch(/FREIGHT ALL AS ARRANGED/i);
      expect(text).toMatch(/KING FISHER WINGS LLC AS CARRIER/i);
      // Live carrier / date stamps — pin red OBD / HMM carrier must not be the only face values.
      expect(text).toMatch(/DEC\.?\s*28/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      const page2 = await doc.getPage(2);
      const vp2 = page2.getViewport({ scale: 1 });
      expect(Math.round(vp2.width)).toBe(595);
      expect(Math.round(vp2.height)).toBe(842);
      const termsContent = await page2.getTextContent();
      const terms = termsContent.items.map((i) => ('str' in i ? String(i.str) : '')).join(' ');
      expect(terms).toMatch(/DEFINITION|Carrier|Bill of Lading/i);

      await doc.destroy();
    },
  );

  const pageTexts = async (record: Record<string, unknown>) => {
    const made = await generateCatalogLayoutPdf(HBL_SEA_WAYBILL_CODE, record, { purpose: 'generate' });
    const doc = await getDocument({ data: new Uint8Array(await made!.blob.arrayBuffer()), useSystemFonts: true }).promise;
    const texts: string[] = [];
    for (let n = 1; n <= doc.numPages; n += 1) {
      const { items } = await (await doc.getPage(n)).getTextContent();
      texts.push(items.map((i) => ('str' in i ? String(i.str) : '')).join(' ').replace(/\s+/g, ' '));
    }
    await doc.destroy();
    return texts;
  };

  it('holds no sample shipment, not even as hidden text', { timeout: 90_000 }, async () => {
    const [text] = await pageTexts({ entityBound: true, companyName: 'King Fisher Wings LLC', hblNo: 'KFW-1' });
    expect(text).toContain('KFW-1');
    expect(text).not.toMatch(/TRENDY|CARGO CONNECT|SELA7609|HMM|HDMU|SEGU|NAJAFI|MANICURE|2025|DECEMBER|10,785/);
  });

  it('prints long values in full and never a weight as the volume', { timeout: 90_000 }, async () => {
    const [text] = await pageTexts({
      ...LIVE,
      vesselFlight: 'CMA CGM CHRISTOPHE COLOMBUS',
      voyageNo: '0PGDTW1MA',
      portOfDischarge: 'KHALIFA PORT, ABU DHABI, UNITED ARAB EMIRATES',
      measurement: '',
      chargeableWeight: '987.000',
      shippedOnBoardDate: '',
    });
    expect(text).toContain('CMA CGM CHRISTOPHE COLOMBUS V# 0PGDTW1MA');
    expect(text).toContain('KHALIFA PORT, ABU DHABI, UNITED ARAB EMIRATES');
    expect(text).toContain('10,450.000');
    expect(text).not.toContain('987');
    // The date of issue is not proof of loading: it prints once, beside the place of issue.
    expect(text!.match(/DEC\. 28, 2025/g)).toHaveLength(1);
  });

  it('moves cargo that does not fit to an attached list', { timeout: 90_000 }, async () => {
    const numbers = Array.from({ length: 12 }, (_, i) => `TCLU12345${10 + i}`);
    const texts = await pageTexts({ ...LIVE, containerNo: numbers.join(', ') });
    expect(texts).toHaveLength(3);
    expect(texts[0]).toContain('AS PER ATTACHED LIST');
    expect(texts[0]).toContain('TWELVE(12) CONTAINERS ONLY');
    for (const number of numbers) expect(texts[1]).toContain(number);
  });
});
