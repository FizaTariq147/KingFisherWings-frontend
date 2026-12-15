import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  DELIVERY_CONFIRMATION_REPORT_FORMAT_CODE,
  DELIVERY_CONFIRMATION_RPM_REF_153_CODE,
  generateDeliveryConfirmationReportFormatPdf,
  isDeliveryConfirmationReportFormatCode,
} from './generateDeliveryConfirmationReportFormatPdf';

async function pdfTextAll(blob: Blob): Promise<{ text: string; pages: number }> {
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const text: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text.push(content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' '));
  }
  return { text: text.join(' '), pages: doc.numPages };
}

describe('generateDeliveryConfirmationReportFormatPdf', () => {
  it('recognises the report format code and RPM 153 alias only', () => {
    expect(isDeliveryConfirmationReportFormatCode(DELIVERY_CONFIRMATION_REPORT_FORMAT_CODE)).toBe(
      true,
    );
    expect(isDeliveryConfirmationReportFormatCode(DELIVERY_CONFIRMATION_RPM_REF_153_CODE)).toBe(
      true,
    );
    expect(isDeliveryConfirmationReportFormatCode('delivery_confirmation_report_format')).toBe(
      true,
    );
    expect(isDeliveryConfirmationReportFormatCode('DELIVERY_CONFIRMATION_OSA_REPORT_FORMAT')).toBe(
      false,
    );
    expect(isDeliveryConfirmationReportFormatCode('DELIVERY_ORDER_REPORT_FORMAT_17')).toBe(false);
  });

  it('returns null for another code', async () => {
    expect(
      await generateDeliveryConfirmationReportFormatPdf('DELIVERY_CONFIRMATION_OSA_REPORT_FORMAT', {}),
    ).toBeNull();
  });

  it('prints intact title, parties, meta and Dear Sir letter without shredding', async () => {
    const blob = await generateDeliveryConfirmationReportFormatPdf(
      DELIVERY_CONFIRMATION_REPORT_FORMAT_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai Logistics Free Zone Building 7',
        printedBy: 'ops@zoyan.example',
        hblNo: 'DMMMAA20190202',
        mawbNo: 'MAEU9812678888',
        eta: '10-FEB-19',
        etd: '01-FEB-19',
        containerNo: 'TTNU1982735',
        vesselFlight: 'MSC MARINA',
        voyageNo: '982W',
        shipmentNumber: 'B/SI/19/0039',
        jobNumber: 'CSI190007',
        placeOfReceipt: 'DAMMAM',
        pol: 'JEBEL ALI, UNITED ARAB EMIRATES',
        pod: 'CHENNAI (EX MADRAS), INDIA',
        placeOfDelivery: 'CHENNAI',
        carrier: 'SAFMARINE',
        loadType: 'LCL',
        freightTermsNote: 'PREPAID',
        billToName: '4G LOGISTICS INDIA PVT LTD',
        billToAddress:
          '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM CHENNAI TAMILNADU 600084 INDIA',
        billToEmail: 'ops@client.example',
        consigneeLines: [
          '4G LOGISTICS INDIA PVT LTD',
          '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD',
          'CHENNAI TAMILNADU 600084 INDIA',
        ],
        shipperLines: [
          'AL SHARQI SHIPPING CO LLC',
          '151 KHALID BIN WALID ROAD OFFICE 104',
          'AL SAFA C BLDG SAUDI ARABIA',
        ],
        notifyLines: [
          '4G LOGISTICS INDIA PVT LTD',
          '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD',
          'CHENNAI TAMILNADU 600084 INDIA',
        ],
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);
    const { text } = await pdfTextAll(blob!);
    expect(text).toMatch(/DELIVERY CONFIRMATION \/ BL NO - DMMMAA20190202/);
    expect(text).not.toMatch(/DELIVER\s+Y|DELIVERY\s+CONFIRMA(?!TION)|CONFIRMA\s+TION/);
    expect(text).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    for (const label of [
      'Client',
      'Notify',
      'Consignee',
      'Shipper',
      'Deliver To',
      'MBL No',
      'HBL No',
      'ETA',
      'ETD',
      'Container',
      'Vessel / Voyage',
      'Shipment No',
      'Job No',
      'Place of Receipt',
      'Port of Loading',
      'Port of Discharge',
      'Carrier',
      'Movement Type',
      'PP/CC',
    ]) {
      expect(text.replace(/\s+/g, ' ')).toContain(`${label} :`);
    }
    expect(text).toMatch(/Dear Sir/i);
    expect(text).toMatch(/three\s+working\s+days\s+grace\s+period/i);
    expect(text).toMatch(/NUNGAMBAKKAM/);
    expect(text).toMatch(/AL SHARQI SHIPPING/);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });

  it('keeps every word of long party and port text (no truncation)', async () => {
    const longPort =
      'CHENNAI EX MADRAS INTERNATIONAL CONTAINER TERMINAL COMPLEX SOUTH INDIA';
    const blob = await generateDeliveryConfirmationReportFormatPdf(
      DELIVERY_CONFIRMATION_REPORT_FORMAT_CODE,
      {
        companyName: 'Zoyan Logistics',
        hblNo: 'LONGHBL99001',
        pol: longPort,
        pod: 'JEBEL ALI UNITED ARAB EMIRATES FREEZONE SOUTH GATE COMPLEX',
        billToName: 'VERY LONG CLIENT TRADING AND LOGISTICS HOLDINGS PRIVATE LIMITED',
        billToAddress:
          'BLOCK A FLOOR 12 INDUSTRIAL PARK ROAD NEAR METRO STATION CHENNAI TAMIL NADU INDIA',
        consigneeLines: [
          'VERY LONG CONSIGNEE TRADING COMPANY LLC INTERNATIONAL BRANCH',
          'BUILDING NUMBER 30 AL MAKTHOOM ROUND ABOUT AL NABHA SHARJAH UAE',
        ],
        shipperLines: [
          'VERY LONG SHIPPER EXPORT SERVICES PRIVATE LIMITED',
          'WAREHOUSE COMPLEX UNIT 9 SECTOR 15 INDUSTRIAL AREA',
        ],
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const { text } = await pdfTextAll(blob!);
    expect(text).not.toMatch(/DELIVER\s+Y/);
    for (const word of longPort.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/VERY LONG CLIENT TRADING/);
    expect(text).toMatch(/VERY LONG CONSIGNEE TRADING/);
    expect(text).toMatch(/VERY LONG SHIPPER EXPORT/);
    expect(text).toMatch(/INDUSTRIAL PARK ROAD/);
    expect(text).toMatch(/FREEZONE SOUTH GATE/);
  });
});
