import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { listHblFormats } from '../constants/hblFormatCatalog';
import { listAllRegisteredFormatCatalogEntries } from '../data/resolveAnyFormatUiLayout';
import { listHblFormatUiLayouts } from '../data/hblFormatUiLayouts';
import { fresaCatalogBandForTemplate, groupColumnIntoBands } from './fresaCatalogBand';
import { generateCatalogLayoutPdf } from './generateCatalogLayoutPdf';
import {
  HBL_CMA_CGM_SHIPPING_INSTRUCTIONS_CODE,
  isHblCmaCgmShippingInstructionsCode,
} from './generateHblCmaCgmShippingInstructionsPdf';
import type { ReportTemplate } from '../types/reportCatalog.types';

const LIVE = {
  entityBound: true,
  companyName: 'King Fisher Wings LLC',
  companyAddress: 'Dubai, UAE',
  companyPhone: '+971541266616',
  shipperLines: ['Hassan Ahmed', 'Faisalabad, PK'],
  consigneeLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  notifyLines: ['Hafsa Anwaar'],
  hblNo: 'CMA-BL-00042',
  bookingNo: 'BK-CMA-7788',
  voyageNo: '0FE42E1MA',
  vesselFlight: 'CMA CGM LIBRA / 0FE42E1MA',
  placeOfReceipt: 'AEAUH',
  portOfLoading: 'AEAUH',
  portOfDischarge: 'PKKHI',
  placeOfDelivery: 'PKKHI',
  pieces: '2',
  grossWeight: '200',
  measurement: '0.66',
  commodity: 'Industrial valve machines',
  containerNo: 'CUD89304, FCIU828705, TGHU3344556, MSKU1122334',
  containerType: "20' DC",
  sealNo: 'SL998877',
  incoterm: 'PREPAID',
  numberOfBls: '3',
  executedAt: 'Dubai',
  executedOn: '17-DEC-26',
  jobNumber: 'JOB-AE-11-26-00024',
};

describe('HBL Shipping Instructions', () => {
  it('is registered and pinned first in the SEA FREIGHT → HBL band', () => {
    expect(isHblCmaCgmShippingInstructionsCode(HBL_CMA_CGM_SHIPPING_INSTRUCTIONS_CODE)).toBe(
      true,
    );
    // Dashboard source: UI layouts (not hblFormatCatalog alone).
    expect(listHblFormatUiLayouts()[0]?.code).toBe('HBL_KINGFISHER_WINGS');
    expect(listHblFormatUiLayouts()[1]?.code).toBe('HBL_KINGFISHER_WINGS_DRAFT_1_1');
    expect(listHblFormatUiLayouts()[2]?.code).toBe(HBL_CMA_CGM_SHIPPING_INSTRUCTIONS_CODE);
    expect(
      listAllRegisteredFormatCatalogEntries().some(
        (row) => row.code.toUpperCase() === HBL_CMA_CGM_SHIPPING_INSTRUCTIONS_CODE,
      ),
    ).toBe(true);

    const list = listHblFormats();
    expect(list[0]?.code).toBe('HBL_KINGFISHER_WINGS');
    expect(list[1]?.code).toBe('HBL_KINGFISHER_WINGS_DRAFT_1_1');
    expect(list[2]?.code).toBe(HBL_CMA_CGM_SHIPPING_INSTRUCTIONS_CODE);
    expect(list[2]?.name).toBe('HBL Shipping Instructions');
    expect(list[2]?.name).not.toMatch(/CMA\s*CGM/i);
    expect(list[2]?.sortOrder).toBeLessThan(0);

    // FresaSamplePageTable HBL band sort (pin rank before name).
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
    expect(fresaCatalogBandForTemplate(hbl!.items[2]!)).toBe('hbl');
  });

  it(
    'generates live BL with parties, containers, BL/booking — no Fresa demo',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_CMA_CGM_SHIPPING_INSTRUCTIONS_CODE,
        LIVE,
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes }).promise;
      // Face + official BL Terms (page 2).
      expect(doc.numPages).toBe(2);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/BILL OF LADING/i);
      expect(text).toMatch(/SHIPPER/i);
      expect(text).toMatch(/CONSIGNEE/i);
      expect(text).toMatch(/NOTIFY PARTY/i);
      expect(text).toMatch(/Hassan Ahmed/);
      expect(text).toMatch(/Hafsa Anwaar/);
      expect(text).toMatch(/CMA-BL-00042/);
      expect(text).toMatch(/BK-CMA-7788/);
      expect(text).toMatch(/CUD89304/);
      expect(text).toMatch(/FCIU828705/);
      expect(text).toMatch(/TGHU3344556/);
      expect(text).toMatch(/MSKU1122334/);
      expect(text).toMatch(/CONTAINER NUMBER 1/i);
      expect(text).toMatch(/CONTAINER NUMBER 3/i);
      expect(text).toMatch(/CONTAINER NUMBER 4/i);
      // Each container once — not marks-fallback echo + numbered stack.
      expect(text.match(/CUD89304/g)?.length).toBe(1);
      expect(text.match(/FCIU828705/g)?.length).toBe(1);
      expect(text.match(/TGHU3344556/g)?.length).toBe(1);
      expect(text.match(/MSKU1122334/g)?.length).toBe(1);
      expect(text).toMatch(/NUMBER OF ORIGINAL/i);
      expect(text).toMatch(/BILLS OF LADING/i);
      expect(text).toMatch(/\(OBL\)/i);
      expect(text).toMatch(/Industrial valve machines/i);
      expect(text).toMatch(/AEAUH/);
      expect(text).toMatch(/PKKHI/);
      expect(text).toMatch(/PLACE AND DATE OF ISSUE/i);
      expect(text).toMatch(/SIGNED FOR THE SHIPPER/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/DEMO-SHIPPER|AL NASER|4G LOGISTICS/i);
      await doc.destroy();
    },
  );

  it(
    'container-only marks fallback does not double-print beside CONTAINER NUMBER stack',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(
        HBL_CMA_CGM_SHIPPING_INSTRUCTIONS_CODE,
        {
          ...LIVE,
          // Job hydrate shape: marks echoes containers (sometimes with a dup).
          marks: 'CUD89304, FCIU828705, FCIU828705',
          containerNo: 'CUD89304, FCIU828705',
        },
        { purpose: 'generate' },
      );
      expect(generated?.blob.size).toBeGreaterThan(2000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((i) => ('str' in i ? i.str : '')).join(' ');

      expect(text).toMatch(/CONTAINER NUMBER 1/i);
      expect(text).toMatch(/CONTAINER NUMBER 2/i);
      expect(text.match(/CUD89304/g)?.length).toBe(1);
      expect(text.match(/FCIU828705/g)?.length).toBe(1);
      // Comma-joined marks echo must not appear above the stack.
      expect(text).not.toMatch(/CUD89304,\s*FCIU828705/);
      await doc.destroy();
    },
  );
});
