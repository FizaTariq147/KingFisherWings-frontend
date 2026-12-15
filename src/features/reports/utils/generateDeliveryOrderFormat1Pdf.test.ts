import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  DELIVERY_ORDER_FORMAT_1_CODE,
  generateDeliveryOrderFormat1Pdf,
  isDeliveryOrderFormat1Code,
} from './generateDeliveryOrderFormat1Pdf';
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

describe('generateDeliveryOrderFormat1Pdf', () => {
  it('recognises Format-1 only', () => {
    expect(isDeliveryOrderFormat1Code(DELIVERY_ORDER_FORMAT_1_CODE)).toBe(true);
    expect(isDeliveryOrderFormat1Code('DELIVERY_ORDER_REPORT_FORMAT_15')).toBe(false);
    expect(isDeliveryOrderFormat1Code('FG_DELIVERY_ORDER_SEA_FORMAT_1')).toBe(false);
    expect(isDeliveryOrderFormat1Code('DELIVERY_ORDER_AIR_JASPER_REPORT_FORMAT')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(DELIVERY_ORDER_FORMAT_1_CODE)).toBe(true);
  });

  it('renders layout with org letterhead and growing cargo cells', async () => {
    const blob = await generateDeliveryOrderFormat1Pdf(DELIVERY_ORDER_FORMAT_1_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone',
      companyPhone: '+97155355286',
      companyEmail: 'ops@zoyan.example',
      shipperLines: ['4G LOGISTICS INDIA PVT LTD', '10 DBS CENTRE'],
      consigneeLines: ['AL NASER TRADING COMPANY LLC', '30 AL MAKTHOOM BUILDING'],
      billToName: '4G LOGISTICS INDIA PVT LTD',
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
        'STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES',
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(text).toMatch(/DELIVERY ORDER/);
    expect(text).toMatch(/PLEASE RELEASE CARGO TO/);
    expect(text).toMatch(/AL NASER TRADING/);
    expect(text).toMatch(/CLIENT|CONSIGNEE|SHIPPER/);
    expect(text).toMatch(/Job Ref|HBL|MBL/);
    expect(text).toMatch(/CONTAINER|DESCRIPTION/);
    expect(text).toMatch(/ABCU9877666/);
    expect(text).toMatch(/VALVE MATERIALS/);
    expect(text).toMatch(/REQUESTED BY|APPROVED BY/);
    expect(text).toMatch(/KingFisher Wings/);
    expect(text).not.toMatch(/Powered by Fresa|FRESA DEMO/i);
  }, 45_000);

  it('grows cells when entity-bound without demo leak', async () => {
    const blob = await generateDeliveryOrderFormat1Pdf(DELIVERY_ORDER_FORMAT_1_CODE, {
      entityBound: true,
      companyName: 'Northwind Logistics',
      consigneeLines: [
        'EXTENDED CONSIGNEE NAME THAT MUST WRAP WITHOUT CLIPPING IN THE RELEASE BOX',
      ],
      shipperLines: ['EXTENDED SHIPPER'],
      containerNo: 'MSCU1234567',
      commodity: 'LONG COMMODITY DESCRIPTION THAT MUST WRAP IN THE CARGO TABLE CELL',
      pieces: '12',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/NORTHWIND|Northwind/i);
    expect(text).toMatch(/EXTENDED CONSIGNEE NAME/);
    expect(text).toMatch(/LONG COMMODITY DESCRIPTION/);
    expect(text).toMatch(/MSCU1234567/);
    expect(text).not.toMatch(/ABCU9877666|MBLCOPY87667888|PLMAAJEA00081/i);
  }, 45_000);
});
