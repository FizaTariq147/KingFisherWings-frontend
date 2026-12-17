import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  WMS_ASN_LOCATION_WISE_ALIAS_TARGET,
  isWmsAsnDuplicateCatalogCode,
  resolveWmsAsnCanonicalCode,
  shouldExposeWmsAsnFaceInCatalogue,
} from './wmsAsnDuplicateCatalog';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  generateWmsFamilyPdf,
  isWmsFamilyPdfCode,
  resolveWmsFaceProfile,
} from './generateWmsFamilyPdf';
import { listAllRegisteredFormatCatalogEntries } from '../data/resolveAnyFormatUiLayout';
import { listWmsFormats } from '../constants/wmsFormatCatalog';

async function pdfTextAll(blob: Blob): Promise<string> {
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const text: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text.push(content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' '));
  }
  return text.join(' ');
}

function compact(s: string): string {
  return s.replace(/\s+/g, '');
}

describe('wmsAsnDuplicateCatalog', () => {
  it('hides Location Wise 1 and REF from the catalogue', () => {
    expect(isWmsAsnDuplicateCatalogCode('ADVANCE_SHIPPING_NOTE_LOCATION_WISE_1')).toBe(true);
    expect(isWmsAsnDuplicateCatalogCode('ADVANCE_SHIPPING_NOTE_LOCATION_WISE_REF')).toBe(true);
    expect(shouldExposeWmsAsnFaceInCatalogue('ADVANCE_SHIPPING_NOTE_LOCATION_WISE_1')).toBe(
      false,
    );
    expect(shouldExposeWmsAsnFaceInCatalogue('ADVANCE_SHIPPING_NOTE_LOCATION_WISE_REF')).toBe(
      false,
    );
    expect(shouldExposeWmsAsnFaceInCatalogue('ADVANCE_SHIPPING_NOTE_LOCATION_WISE')).toBe(true);
    expect(shouldExposeWmsAsnFaceInCatalogue('ADVANCE_SHIPPING_NOTE_LOCATION_WISE_2')).toBe(true);

    const dashboard = new Set(
      listAllRegisteredFormatCatalogEntries().map((row) => row.code.toUpperCase()),
    );
    expect(dashboard.has('ADVANCE_SHIPPING_NOTE_LOCATION_WISE_1')).toBe(false);
    expect(dashboard.has('ADVANCE_SHIPPING_NOTE_LOCATION_WISE_REF')).toBe(false);
    expect(dashboard.has('ADVANCE_SHIPPING_NOTE_LOCATION_WISE')).toBe(true);
    expect(dashboard.has('ADVANCE_SHIPPING_NOTE_LOCATION_WISE_2')).toBe(true);

    const wmsCodes = new Set(listWmsFormats().map((row) => row.code.toUpperCase()));
    expect(wmsCodes.has('ADVANCE_SHIPPING_NOTE_LOCATION_WISE_1')).toBe(false);
    expect(wmsCodes.has('ADVANCE_SHIPPING_NOTE_LOCATION_WISE_REF')).toBe(false);
  });

  it('maps hidden aliases to Location Wise-2 for dedicated generate', () => {
    expect(resolveWmsAsnCanonicalCode('ADVANCE_SHIPPING_NOTE_LOCATION_WISE_1')).toBe(
      WMS_ASN_LOCATION_WISE_ALIAS_TARGET,
    );
    expect(resolveWmsAsnCanonicalCode('ADVANCE_SHIPPING_NOTE_LOCATION_WISE_REF')).toBe(
      WMS_ASN_LOCATION_WISE_ALIAS_TARGET,
    );
    expect(resolveWmsAsnCanonicalCode('ADVANCE_SHIPPING_NOTE_LOCATION_WISE')).toBe(
      'ADVANCE_SHIPPING_NOTE_LOCATION_WISE',
    );
    expect(isWmsFamilyPdfCode(WMS_ASN_LOCATION_WISE_ALIAS_TARGET)).toBe(true);
    expect(isWmsFamilyPdfCode('ADVANCE_SHIPPING_NOTE_LOCATION_WISE_1')).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(WMS_ASN_LOCATION_WISE_ALIAS_TARGET)).toBe(true);
    const profile = resolveWmsFaceProfile('ADVANCE_SHIPPING_NOTE_LOCATION_WISE_1')!;
    expect(profile.code).toBe(WMS_ASN_LOCATION_WISE_ALIAS_TARGET);
    expect(profile.title).toMatch(/LOCATION WISE/i);
  });

  it(
    'Location Wise-2 (and hidden aliases) keep long product/location text fully wrapped when bound',
    async () => {
      const longProduct =
        'INDUSTRIAL FASTENER KIT WITH EXTENDED WAREHOUSE PRODUCT DESCRIPTION THAT MUST WRAP ACROSS CELLS';
      const longLocation = 'DXB-WH-ZONE-A-AISLE-12-RACK-07-BIN-0044-OVERFLOW-SECONDARY';
      for (const code of [
        'ADVANCE_SHIPPING_NOTE_LOCATION_WISE',
        'ADVANCE_SHIPPING_NOTE_LOCATION_WISE_2',
        'ADVANCE_SHIPPING_NOTE_LOCATION_WISE_1',
        'ADVANCE_SHIPPING_NOTE_LOCATION_WISE_REF',
      ]) {
        const blob = await generateWmsFamilyPdf(code, {
          companyName: 'Zoyan Logistics',
          referenceNo: 'ASN-LW-BOUND-001',
          billToName: 'LOCATION WISE CUSTOMER LLC',
          placeOfDelivery: longLocation,
          tableRows: [['1', longProduct, longLocation, 'SN-998877', '24']],
          entityBound: true,
        });
        expect(blob).toBeTruthy();
        const text = await pdfTextAll(blob!);
        expect(text).toMatch(/LOCATION WISE/i);
        expect(text).toContain('LOCATION WISE CUSTOMER');
        expect(compact(text)).toContain(compact(longProduct));
        expect(compact(text)).toContain(compact(longLocation));
        expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO|AL NASER TRADING/i);
        expect(text).toMatch(/Powered by KingFisher Wings/i);
      }
    },
    45_000,
  );
});
