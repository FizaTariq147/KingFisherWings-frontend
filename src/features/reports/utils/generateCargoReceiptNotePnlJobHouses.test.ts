import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  CARGO_RECEIPT_NOTE_FOR_EXPORT_CFS_REPORT_FORMAT_CODE,
  generateCargoReceiptNoteForExportCfsPdf,
  isCargoReceiptNoteForExportCfsCode,
} from './generateCargoReceiptNoteForExportCfsPdf';
import {
  SHIPMENT_PROFIT_AND_LOSS_REPORT_FORMAT_CODE,
  generateShipmentProfitAndLossReportFormatPdf,
  isShipmentProfitAndLossReportFormatCode,
} from './generateShipmentProfitAndLossReportFormatPdf';
import {
  JOB_HOUSES_RECORD_LIST_REPORT_FORMAT,
  generateJobHousesRecordListPdf,
  isJobHousesRecordListCode,
} from './generateJobHousesRecordListPdf';

async function pdfTextAll(blob: Blob): Promise<string> {
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const text: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text.push(content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' '));
  }
  await doc.destroy();
  return text.join(' ');
}

describe('CFS Receipt / Shipment P&L / Job Houses dedicated faces', () => {
  it('matches codes and prefers dedicated client pdf', () => {
    expect(
      isCargoReceiptNoteForExportCfsCode(CARGO_RECEIPT_NOTE_FOR_EXPORT_CFS_REPORT_FORMAT_CODE),
    ).toBe(true);
    expect(isShipmentProfitAndLossReportFormatCode(SHIPMENT_PROFIT_AND_LOSS_REPORT_FORMAT_CODE)).toBe(
      true,
    );
    expect(isJobHousesRecordListCode(JOB_HOUSES_RECORD_LIST_REPORT_FORMAT)).toBe(true);
    expect(
      prefersDedicatedClientPdfOverPack(CARGO_RECEIPT_NOTE_FOR_EXPORT_CFS_REPORT_FORMAT_CODE),
    ).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(SHIPMENT_PROFIT_AND_LOSS_REPORT_FORMAT_CODE)).toBe(
      true,
    );
    expect(prefersDedicatedClientPdfOverPack(JOB_HOUSES_RECORD_LIST_REPORT_FORMAT)).toBe(true);
  });

  it('prints Cargo Receipt Note with full description and CFS note', async () => {
    const longDesc =
      'STC: VALVE MATERIALS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT INCLUDING SPARE PARTS';
    const blob = await generateCargoReceiptNoteForExportCfsPdf(
      CARGO_RECEIPT_NOTE_FOR_EXPORT_CFS_REPORT_FORMAT_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Chennai Tamil Nadu',
        printedBy: 'ops@zoyan.example',
        shipperLines: [
          '4G LOGISTICS INDIA PVT LTD WITH VERY LONG SHIPPER NAME',
          '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD CHENNAI',
        ],
        consigneeLines: [
          '4G LOGISTICS INDIA PVT LTD WITH VERY LONG CLIENT NAME',
          '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD CHENNAI',
        ],
        shipmentNumber: 'B/EXP/19/0257',
        jobNumber: 'CEXP190152',
        mawbNo: 'MBLNO12347890',
        hblNo: 'PLMAAJEA00044',
        placeOfReceipt: 'CHENNAI',
        pol: 'CHENNAI (EX MADRAS), INDIA',
        pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
        placeOfDelivery: 'JEBEL ALI, UNITED ARAB EMIRATES',
        etd: '08-FEB-19',
        eta: '25-FEB-19',
        carrier: 'SAFMARINE',
        vesselFlight: 'MSC MARINA / 987W',
        freightTermsNote: 'PREPAID',
        pieces: '15',
        grossWeight: '2,400.00',
        measurement: '3.50',
        commodity: longDesc,
        invoiceDate: '07-FEB-19',
        remarks: 'GOOD CONDITION - SEAWORTHY',
        executedAt: 'A C MULENGA',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/CARGO RECEIPT NOTE/);
    expect(text).not.toMatch(/CARGO RECEIP\s+T|RECEIPT NOT\s+E/);
    expect(text).toContain('B/EXP/19/0257');
    expect(text).toMatch(/CFS Location/);
    expect(text).toMatch(/A C MULENGA/);
    expect(text).toMatch(/VERY LONG SHIPPER/);
    for (const word of longDesc.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/GOOD CONDITION - SEAWORTHY/);
    expect(text).toMatch(/Cargo Received in Good Condition/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });

  it('prints Shipment Profit And Loss with growing charge names', async () => {
    const blob = await generateShipmentProfitAndLossReportFormatPdf(
      SHIPMENT_PROFIT_AND_LOSS_REPORT_FORMAT_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai Logistics Free Zone',
        printedBy: 'ops@zoyan.example',
        shipperLines: [
          'OECL SHIPPING AND LOGISTICS PVT LTD VERY LONG NAME',
          'CHENNAI TAMIL NADU INDIA',
        ],
        consigneeLines: ['TITAN INTERNATIONAL SHIPPING LLC', 'DUBAI UNITED ARAB EMIRATES'],
        notifyLines: ['TITAN INTERNATIONAL SHIPPING LLC', 'DUBAI'],
        shipmentNumber: 'BDXBSFI180130',
        jobNumber: 'CCDXBSFI18000032',
        mawbNo: '930000121',
        hblNo: 'MAA/JEA/1800003A',
        pol: 'CHENNAI (EX MADRAS), INDIA',
        pod: 'JEBEL ALI, UAE',
        placeOfDelivery: 'DUBAI',
        etd: '01-FEB-19',
        eta: '08-FEB-19',
        carrier: 'CMA CGM & ANL LLC',
        vesselFlight: 'EMMA MAERSK / E850',
        loadType: 'FCL',
        freightTermsNote: 'PREPAID',
        containerNo: 'MAEU9876543',
        containerType: "20' STANDARD",
        pieces: '97',
        grossWeight: '23,000.000',
        measurement: '24.800',
        commodity: 'STC: CLOTHES HS CODE: 9678900 INCLUDING ASSORTED GARMENTS',
        lines: [
          { description: 'DELIVERY ORDER CHARGES FOR EXTENDED TERMINAL SERVICES', amount: '74.25' },
          { description: 'BL EXCHANGE FEE', amount: '74.25' },
        ],
        invoiceDate: '17-NOV-18',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/SHIPMENT PROFIT AND LOSS/);
    expect(text).not.toMatch(/SHIPMENT PROFI\s+T|PROFIT AND LOS\s+S/);
    expect(text).toContain('BDXBSFI180130');
    expect(text).toMatch(/VERY LONG NAME/);
    expect(text).toMatch(/DELIVERY ORDER CHARGES FOR EXTENDED/);
    expect(text).toMatch(/TERMINAL SERVICES/);
    expect(text).toMatch(/ASSORTED GARMENTS/);
    expect(text).toMatch(/Net Profit/);
    expect(text).toMatch(/Gross Profit/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });

  it('prints Job Houses Record List with full forwarder names', async () => {
    const longFwd = 'VERY LONG FORWARDER AND SHIPPER TRADING COMPANY LIMITED';
    const blob = await generateJobHousesRecordListPdf(JOB_HOUSES_RECORD_LIST_REPORT_FORMAT, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai Logistics Free Zone',
      printedBy: 'ops@zoyan.example',
      shipperLines: ['ORIGIN SHIPPER LLC', 'DUBAI'],
      consigneeLines: ['TEAM SHIPPING CO LLC', 'DUBAI'],
      jobNumber: 'CCDXBSI18000060',
      mawbNo: '98000001',
      pol: 'CHENNAI (EX MADRAS), INDIA',
      pod: 'JEBEL ALI, UAE',
      etd: '17-NOV-18',
      eta: '23-NOV-18',
      carrier: 'CMA CGM & ANL LLC',
      vesselFlight: 'MAERSK CHARLIE / V033',
      containerNo: 'MAEU9876543',
      containerType: "20' STANDARD",
      tableHeaders: [
        'House B/L',
        'PP/CC',
        'POF',
        'Forwarder / Shipper',
        'Notify / Consignee',
        'No of Pcs',
        'G.Weight',
        'Volume',
        'Chargeable Unit',
      ],
      tableRows: [
        [
          'MAA/JEA/1800006',
          'PREPAID',
          'AEJEA',
          longFwd,
          'SAME AS CONSIGNEE',
          '17',
          '4,500.000',
          '4.600',
          '4.600',
        ],
      ],
      invoiceDate: '23-NOV-18',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/JOB HOUSES\s*\/\s*RECORD LIST/i);
    expect(text).toContain('CCDXBSI18000060');
    expect(text).toMatch(/House B\/L/);
    expect(text).toMatch(/MAA\/JEA\/1800006/);
    for (const word of longFwd.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });
});
