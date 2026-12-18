import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getReportBrandingSlots } from './brandingSlots';

const CODE = 'FG_HBL_FORMAT_10';

const LIVE = {
  entityBound: true,
  companyName: 'KingFisher Wings Logistics',
  companyAddress: 'Office 1204, Business Bay Tower, Dubai, United Arab Emirates',
  companyPhone: '+971541266616',
  companyEmail: 'ops@kingfisher.example',
  shipperLines: [
    'Hassan Ahmed',
    'house no a33, street 06, green colony, Faisalabad, Punjab, Pakistan',
  ],
  consigneeLines: ['Hafsa Anwaar', 'office 12, industrial area, Faisalabad, PK'],
  notifyLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
  hblNo: 'HBL-J10-0001',
  jobNumber: 'JOB/FE/11/20/00029',
  placeOfReceipt: 'AEAUH',
  portOfLoading: 'AEAUH',
  placeOfDelivery: 'PKKHI',
  portOfDischarge: 'PKKHI',
  vesselFlight: 'LIBRA / ATFG7',
  pieces: '2',
  grossWeight: '200',
  measurement: '0.66',
  commodity: 'Industrial valve machines for export packing',
  containerNo: 'CUD89304, FCIU828705',
  containerType: "20' DC",
  sealNo: 'SL998877',
  // If marks only echo containers, stack must still print each number once.
  marks: 'CUD89304, FCIU828705, FCIU828705',
  incoterm: 'PREPAID',
  executedAt: 'Dubai',
  numberOfBls: '3',
};

describe('FG_HBL_FORMAT_10 (HBL Draft Jasper 10)', () => {
  it('branding slots wipe under-logo issuer; bound chrome owns the paint', () => {
    const slots = getReportBrandingSlots(CODE);
    expect(slots).toBeTruthy();
    // applyBranding must not paint name/address — bound chrome stamps name last.
    expect(slots!.company).toBeNull();
    expect(slots!.addressLines || []).toHaveLength(0);
    expect(slots!.companyWipes?.length).toBeGreaterThanOrEqual(2);
    for (const wipe of slots!.companyWipes || []) {
      expect(wipe.width).toBeGreaterThanOrEqual(180);
      expect(wipe.y).toBeGreaterThan(660);
    }
  });

  it(
    'generate keeps full company name + address under logo (no wipe truncate)',
    { timeout: 90000 },
    async () => {
      const generated = await generateCatalogLayoutPdf(CODE, LIVE, { purpose: 'generate' });
      expect(generated?.blob.size).toBeGreaterThan(3000);
      const bytes = new Uint8Array(await generated!.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes }).promise;
      expect(doc.numPages).toBe(1);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items.filter((i): i is { str: string; transform: number[] } => 'str' in i);
      const text = items.map((i) => i.str).join(' ');

      expect(text).toMatch(/MULTIMODAL TRANSPORT DOCUMENT/i);
      // Full org name — not erased by the address band wipe.
      expect(text).toMatch(/KingFisher Wings Logistics/i);
      expect(text).not.toMatch(/KingFisher Wings Logisti[^c]|KingFisher Wings Logis$/i);
      // Full address — not hub-only / width-32 "MUMBAI"-class clip.
      expect(text).toMatch(/Business Bay Tower/i);
      expect(text).toMatch(/United Arab Emirates/i);
      expect(text).toMatch(/Hassan Ahmed/);
      expect(text).toMatch(/Industrial valve machines/i);
      expect(text).toMatch(/CUD89304/);
      expect(text).toMatch(/FCIU828705/);
      expect(text.match(/CUD89304/g)?.length).toBe(1);
      expect(text.match(/FCIU828705/g)?.length).toBe(1);
      expect(text).not.toMatch(/CUD89304,\s*FCIU828705/);
      expect(text).not.toMatch(/Industrial valv[^e]|United Ara[^b]|Business Ba[^y]/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/DEMO-SHIPPER|NSAJED85630124277/i);

      // Issuer address sits under company, above the legal band (~655).
      const company = items.find((i) => /KingFisher Wings Logistics/i.test(i.str));
      const street = items.find((i) => /Business Bay Tower/i.test(i.str));
      expect(company).toBeTruthy();
      expect(street).toBeTruthy();
      expect(street!.transform[5]).toBeLessThan(company!.transform[5] - 4);
      expect(street!.transform[5]).toBeGreaterThan(660);

      await doc.destroy();
    },
  );
});
