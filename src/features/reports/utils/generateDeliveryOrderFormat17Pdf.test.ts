import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  DELIVERY_ORDER_FORMAT_17_CODE,
  DELIVERY_ORDER_FORMAT_17_RPM_REF_1496_CODE,
  generateDeliveryOrderFormat17Pdf,
  isDeliveryOrderFormat17Code,
} from './generateDeliveryOrderFormat17Pdf';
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

describe('generateDeliveryOrderFormat17Pdf', () => {
  it('recognises Format-17 and rpm_ref_1496', () => {
    expect(isDeliveryOrderFormat17Code(DELIVERY_ORDER_FORMAT_17_CODE)).toBe(true);
    expect(isDeliveryOrderFormat17Code(DELIVERY_ORDER_FORMAT_17_RPM_REF_1496_CODE)).toBe(
      true,
    );
    expect(isDeliveryOrderFormat17Code('DELIVERY_ORDER_REPORT_FORMAT_1')).toBe(false);
    expect(isDeliveryOrderFormat17Code('DELIVERY_ORDER_REPORT_FORMAT_15')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(DELIVERY_ORDER_FORMAT_17_CODE)).toBe(true);
  });

  it('generates intact DELIVERY ORDER UI without shredded title', async () => {
    const blob = await generateDeliveryOrderFormat17Pdf(DELIVERY_ORDER_FORMAT_17_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone',
      companyPhone: '+97155355286',
      companyEmail: 'ops@zoyan.example',
      companyWeb: 'www.zoyan.example',
      shipperLines: ['4G LOGISTICS INDIA PVT LTD', '10 DBS CENTRE'],
      consigneeLines: ['AL NASER TRADING COMPANY LLC', '30 AL MAKTHOOM'],
      billToName: '4G LOGISTICS INDIA PVT LTD',
      billToAddress: '10 DBS CENTRE NUNGAMBAKKAM',
      hblNo: 'PLMAAJEA00081',
      mawbNo: 'MBLCOPY87667888',
      invoiceNo: 'CEXP190150',
      shipmentNumber: 'B/EXP/19/0254',
      vesselFlight: 'EVERGREEN MARINE / 9887',
      pol: 'CHENNAI (EX MADRAS), INDIA',
      pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
      containerNo: 'ABCU9877666',
      containerType: "20' DC",
      pieces: '125',
      commodity:
        "STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(2000);

    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/DELIVERY ORDER/);
    expect(text).not.toMatch(/DELIVER\s+Y\s+ORDER|D\s+E\s+L\s+I\s+V\s+E\s+R/);
    expect(text).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(text).toMatch(/Client/);
    expect(text).toMatch(/Deliver To/);
    expect(text).toMatch(/Consignee/);
    expect(text).toMatch(/Shipper/);
    expect(text).toMatch(/AL NASER TRADING/);
    expect(text).toMatch(/Job Ref|HBL|MBL/);
    expect(text).toMatch(/Volume Weight|Net Weight|Gross Weight/);
    expect(text).toMatch(/ABCU9877666/);
    expect(text).toMatch(/VALVE MATERIALS/);
    expect(text).toMatch(/CONSIGNEE'?S\s+ACCOUNT/);
    expect(text).toMatch(/Truck Details|Cargo Received By/);
    expect(text).toMatch(/KingFisher Wings/);
    expect(text).not.toMatch(/Powered by Fresa|FRESA DEMO/i);
  }, 45_000);

  it('grows cells when entity-bound without demo leak', async () => {
    const blob = await generateDeliveryOrderFormat17Pdf(DELIVERY_ORDER_FORMAT_17_CODE, {
      entityBound: true,
      companyName: 'Northwind Logistics',
      consigneeLines: [
        'EXTENDED CONSIGNEE NAME THAT MUST WRAP WITHOUT CLIPPING',
      ],
      shipperLines: ['EXTENDED SHIPPER'],
      containerNo: 'MSCU1234567',
      commodity: 'LONG COMMODITY DESCRIPTION THAT MUST WRAP IN THE CARGO TABLE',
      pieces: '12',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/DELIVERY ORDER/);
    expect(text).toMatch(/NORTHWIND|Northwind/i);
    expect(text).toMatch(/EXTENDED CONSIGNEE/);
    expect(text).toMatch(/LONG COMMODITY DESCRIPTION/);
    expect(text).toMatch(/MSCU1234567/);
    expect(text).not.toMatch(/ABCU9877666|MBLCOPY87667888|PLMAAJEA00081/i);
  }, 45_000);
});
