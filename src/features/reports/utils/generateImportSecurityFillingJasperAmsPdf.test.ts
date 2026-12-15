import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  IMPORT_SECURITY_FILLING_JASPER_AMS_CODE,
  generateImportSecurityFillingJasperAmsPdf,
  isImportSecurityFillingJasperAmsCode,
} from './generateImportSecurityFillingJasperAmsPdf';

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

describe('generateImportSecurityFillingJasperAmsPdf', () => {
  it('matches Import Security Filling Jasper AMS code', () => {
    expect(isImportSecurityFillingJasperAmsCode(IMPORT_SECURITY_FILLING_JASPER_AMS_CODE)).toBe(
      true,
    );
    expect(isImportSecurityFillingJasperAmsCode('IMPORT_TALLY_SHEET_REPORT_FORMAT')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(IMPORT_SECURITY_FILLING_JASPER_AMS_CODE)).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(await generateImportSecurityFillingJasperAmsPdf('IMPORT_TALLY_SHEET_REPORT_FORMAT', {})).toBeNull();
  });

  it('prints ISF title, required parties and full wrapping cargo description', async () => {
    const longDesc =
      'STC: PRINTING PRESS MATERIALS HS CODE: 9600000 EXPRESS RELEASE ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT FREIGHT PREPAID FCL';
    const blob = await generateImportSecurityFillingJasperAmsPdf(
      IMPORT_SECURITY_FILLING_JASPER_AMS_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai UAE',
        printedBy: 'ops@zoyan.example',
        shipperLines: [
          'CLARION SHIPPING SERVICES LLC',
          'PALACE TOWER 1 OFFICE 1802 AND 1803',
          'DUBAI ACADEMIC CITY RD UNITED ARAB EMIRATES',
        ],
        consigneeLines: ['BLUEMAX SHIPPING SERVICES PVT LTD', 'CHENNAI', 'INDIA'],
        notifyLines: ['SAME AS CONSIGNEE'],
        mawbNo: '987877777',
        hblNo: 'JEA/MAA/1800033',
        vesselFlight: 'MAERSK BLUE MOON',
        voyageNo: 'V032',
        pod: 'CHENNAI (EX MADRAS), INDIA',
        pol: 'UNITED ARAB EMIRATES',
        etd: '23-NOV-18',
        eta: '30-NOV-18',
        containerNo: 'MAEU9876543',
        pieces: '150',
        grossWeight: '18,000.000',
        netWeight: '16,600.000',
        measurement: '18.000',
        commodity: longDesc,
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/Importer Security Filing/);
    expect(text).toMatch(/Manufacturer\/Supplier/);
    expect(text).toMatch(/Seller/);
    expect(text).toMatch(/Buyer/);
    expect(text).toMatch(/Ship To/);
    expect(text).toMatch(/Container Stuffing Location/);
    expect(text).toMatch(/Consolidator/);
    expect(text).toMatch(/CLARION SHIPPING/);
    expect(text).toMatch(/BLUEMAX SHIPPING/);
    expect(text).toMatch(/M B\/L#|H B\/L#/);
    expect(text).toMatch(/JEA\/MAA\/1800033/);
    for (const word of longDesc.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/SENDER/);
    expect(text).toMatch(/ISF IMPORTER/);
    expect(text).toMatch(/RECEIVER/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });
});
