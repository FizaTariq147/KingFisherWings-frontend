import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  FG_ARRIVAL_NOTICE_CODE,
  FG_ARRIVAL_NOTICE_FORMAT_2_CODE,
  FG_ARRIVAL_NOTICE_FORMAT_3_CODE,
  FG_ARRIVAL_NOTICE_FORMAT2_RPM_REF_593_CODE,
  FG_ARRIVAL_NOTICE_FORMAT3_RPM_REF_893_CODE,
  FG_ARRIVAL_NOTICE_RPM_REF_399_CODE,
  FG_ARRIVAL_NOTICE_WITHOUT_CHARGES_CODE,
  generateFgArrivalNoticeFamilyPdf,
  isFgArrivalNoticeFamilyCode,
  resolveFgArrivalNoticeVariant,
} from './generateFgArrivalNoticeFamilyPdf';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';

async function pdfTextAll(blob: Blob): Promise<string> {
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const text: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text.push(
      content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' '),
    );
  }
  return text.join(' ');
}

describe('generateFgArrivalNoticeFamilyPdf', () => {
  it('routes all FG Arrival Notice family codes (not cargo/SEA)', () => {
    expect(resolveFgArrivalNoticeVariant(FG_ARRIVAL_NOTICE_CODE)).toBe('freightBill');
    expect(resolveFgArrivalNoticeVariant(FG_ARRIVAL_NOTICE_RPM_REF_399_CODE)).toBe(
      'freightBill',
    );
    expect(resolveFgArrivalNoticeVariant(FG_ARRIVAL_NOTICE_FORMAT_2_CODE)).toBe('invoice');
    expect(resolveFgArrivalNoticeVariant(FG_ARRIVAL_NOTICE_FORMAT2_RPM_REF_593_CODE)).toBe(
      'invoice',
    );
    expect(resolveFgArrivalNoticeVariant(FG_ARRIVAL_NOTICE_FORMAT_3_CODE)).toBe('format3');
    expect(resolveFgArrivalNoticeVariant(FG_ARRIVAL_NOTICE_FORMAT3_RPM_REF_893_CODE)).toBe(
      'format3',
    );
    expect(resolveFgArrivalNoticeVariant(FG_ARRIVAL_NOTICE_WITHOUT_CHARGES_CODE)).toBe(
      'invoice',
    );
    expect(isFgArrivalNoticeFamilyCode('FG_CARGO_ARRIVAL_NOTICE')).toBe(false);
    expect(isFgArrivalNoticeFamilyCode('FG_CARGO_ARRIVAL_NOTICE_SEA')).toBe(false);
    expect(isFgArrivalNoticeFamilyCode('CARGO_ARRIVAL_NOTICE_SEA_FORMAT_1')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(FG_ARRIVAL_NOTICE_RPM_REF_399_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(FG_ARRIVAL_NOTICE_FORMAT2_RPM_REF_593_CODE)).toBe(
      true,
    );
    expect(prefersDedicatedClientPdfOverPack(FG_ARRIVAL_NOTICE_FORMAT3_RPM_REF_893_CODE)).toBe(
      true,
    );
    expect(prefersDedicatedClientPdfOverPack(FG_ARRIVAL_NOTICE_WITHOUT_CHARGES_CODE)).toBe(
      true,
    );
  });

  it('draws org letterhead + freight-bill title for rpm_ref_399', async () => {
    const blob = await generateFgArrivalNoticeFamilyPdf(FG_ARRIVAL_NOTICE_RPM_REF_399_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai Logistics Free Zone',
      companyPhone: '+97155355286',
      companyEmail: 'ops@zoyan.example',
      shipperLines: ['4G LOGISTICS INDIA PVT LTD'],
      consigneeLines: ['AL NASER TRADING COMPANY LLC'],
      notifyLines: ['AL NASER TRADING COMPANY LLC'],
      hblNo: 'PLMAAJEA00081',
      mawbNo: 'MBLCOPY87667888',
      containerNo: 'ABCU9877666',
      sealNo: 'SL345566',
      pieces: '125',
      commodity: 'STC: VALVE MATERIALS FOR MACHINERY PARTS',
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(text).toMatch(/ARRIVAL NOTICE\s*\/\s*FREIGHT BILL/);
    expect(text).toMatch(/HOUSE B\/L|PLMAAJEA00081/);
    expect(text).toMatch(/ABCU9877666/);
    expect(text).toMatch(/VALVE MATERIALS/);
    expect(text).toMatch(/Printed By/);
    expect(text).toMatch(/KingFisher Wings/);
    expect(text).not.toMatch(/Powered by Fresa|FRESA DEMO/i);
  }, 45_000);

  it('Format-2 / Without Charges get invoice title; without omits charge total', async () => {
    const f2 = await generateFgArrivalNoticeFamilyPdf(FG_ARRIVAL_NOTICE_FORMAT2_RPM_REF_593_CODE, {
      companyName: 'Northwind Logistics',
      consigneeLines: ['EXTENDED CONSIGNEE NAME'],
      shipperLines: ['EXTENDED SHIPPER NAME'],
      commodity: 'LONG COMMODITY THAT MUST WRAP',
    });
    const wc = await generateFgArrivalNoticeFamilyPdf(FG_ARRIVAL_NOTICE_WITHOUT_CHARGES_CODE, {
      companyName: 'Northwind Logistics',
      consigneeLines: ['EXTENDED CONSIGNEE NAME'],
      shipperLines: ['EXTENDED SHIPPER NAME'],
      commodity: 'LONG COMMODITY THAT MUST WRAP',
      entityBound: true,
    });
    expect(f2).toBeTruthy();
    expect(wc).toBeTruthy();
    const t2 = await pdfTextAll(f2!);
    const tw = await pdfTextAll(wc!);
    expect(t2).toMatch(/ARRIVAL NOTICE\s*&\s*INVOICE/);
    expect(t2).toMatch(/NORTHWIND|Northwind/i);
    expect(t2).toMatch(/PALLET\s+REWORK|TOTAL DUE/i);
    expect(tw).toMatch(/ARRIVAL NOTICE\s*&\s*INVOICE/);
    expect(tw).toMatch(/EXTENDED CONSIGNEE/);
    expect(tw).not.toMatch(/PALLET REWORK|TOTAL DUE/i);
    expect(tw).toMatch(/KingFisher Wings/);
  }, 45_000);

  it('Format-3 rpm_ref_893 draws ARRIVAL NOTICE letterhead dynamically', async () => {
    const blob = await generateFgArrivalNoticeFamilyPdf(
      FG_ARRIVAL_NOTICE_FORMAT3_RPM_REF_893_CODE,
      {
        companyName: 'Zoyan Logistics',
        shipperLines: ['4G LOGISTICS INDIA PVT LTD'],
        consigneeLines: ['AL NASER TRADING COMPANY LLC'],
        notifyLines: ['AL NASER TRADING COMPANY LLC'],
        hblNo: 'PLMAAJEA00081',
        mawbNo: 'MBLCOPY87667888',
        containerNo: 'ABCU9877666',
        commodity: 'STC: VALVE MATERIALS FOR MACHINERY PARTS',
      },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(text).toMatch(/ARRIVAL NOTICE/);
    expect(text).not.toMatch(/FREIGHT BILL|ARRIVAL NOTICE\s*&\s*INVOICE/);
    expect(text).toMatch(/SHIPPER|CONSIGNEE|NOTIFY/);
    expect(text).toMatch(/KingFisher Wings/);
    expect(text).not.toMatch(/Powered by Fresa|FRESA DEMO/i);
  }, 45_000);
});
