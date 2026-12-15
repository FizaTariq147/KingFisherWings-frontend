import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  DELIVERY_CONFIRMATION_OSA_CODE,
  DELIVERY_CONFIRMATION_OSA_RPM_REF_733_CODE,
  generateDeliveryConfirmationOsaPdf,
  isDeliveryConfirmationOsaCode,
} from './generateDeliveryConfirmationOsaPdf';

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

describe('generateDeliveryConfirmationOsaPdf', () => {
  it('recognises the OSA code and its RPM 733 pin alias only', () => {
    expect(isDeliveryConfirmationOsaCode(DELIVERY_CONFIRMATION_OSA_CODE)).toBe(true);
    expect(isDeliveryConfirmationOsaCode(DELIVERY_CONFIRMATION_OSA_RPM_REF_733_CODE)).toBe(true);
    expect(isDeliveryConfirmationOsaCode('delivery_confirmation_osa_report_format')).toBe(true);
    expect(isDeliveryConfirmationOsaCode('DELIVERY_CONFIRMATION_RPM_REF_153')).toBe(false);
    expect(isDeliveryConfirmationOsaCode('DELIVERY_ORDER_REPORT_FORMAT_17')).toBe(false);
  });

  it('returns null for another code', async () => {
    expect(await generateDeliveryConfirmationOsaPdf('DELIVERY_ORDER_REPORT_FORMAT_17', {})).toBeNull();
  });

  it('prints title band, parties and the full meta grid', async () => {
    const blob = await generateDeliveryConfirmationOsaPdf(DELIVERY_CONFIRMATION_OSA_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai Logistics Free Zone Building 7',
      printedBy: 'ops@zoyan.example',
      hblNo: 'PLMAAJEA00081',
      mawbNo: 'MBLCOPY87667888',
      eta: '07-FEB-19',
      etd: '29-JAN-19',
      containerNo: 'ABCU9877666',
      containerType: "20' DC",
      vesselFlight: 'CMA CGM',
      voyageNo: '9887',
      shipmentNumber: 'B/EXP/19/0254',
      jobNumber: 'CEXP190150',
      pol: 'CHENNAI (EX MADRAS), INDIA',
      pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
      placeOfDelivery: 'JEBEL ALI, UNITED ARAB EMIRATES',
      carrier: 'CMA CGM',
      loadType: 'FCL',
      freightTermsNote: 'PREPAID',
      incoterm: 'CFR',
      billToName: '4G LOGISTICS INDIA PVT LTD',
      billToAddress: '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM CHENNAI',
      billToEmail: 'ops@client.example',
      consigneeLines: ['AL NASER TRADING COMPANY LLC', '30 AL MAKTHOOM BUILDING', 'SHARJAH UAE'],
      shipperLines: ['4G LOGISTICS INDIA PVT LTD', '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD'],
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);
    const { text } = await pdfTextAll(blob!);
    expect(text).toMatch(/DELIVERY CONFIRMATION \/ BL NO - PLMAAJEA00081/);
    expect(text).not.toMatch(/DELIVER\s+Y|DELIVERY\s+CONFIRMA(?!TION)|CONFIRMA\s+TION/);
    expect(text).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    for (const label of [
      'Origin Agent',
      'Client',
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
      'Port of Receipt',
      'Port of Loading',
      'Port of Discharge',
      'Port of Final Destination',
      'Place of Delivery',
      'Carrier',
      'Movement Type',
      'PP/CC',
      'INCO Terms',
      'ATD',
      'ATA',
      'No. & Size of Containers',
      'Remarks',
    ]) {
      expect(text.replace(/\s+/g, ' ')).toContain(`${label} :`);
    }
    expect(text).toMatch(/AL NASER TRADING COMPANY LLC/);
    expect(text).toMatch(/MBLCOPY87667888/);
    expect(text).toMatch(/CMA CGM \/ 9887/);
    expect(text).toMatch(/1 x 20' DC/);
    expect(text).toMatch(/PREPAID/);
    expect(text).toMatch(/CFR/);
    expect(text).toMatch(/EMAIL: ops@client\.example/);
    expect(text).toMatch(/Printed Date/);
    expect(text).toMatch(/Powered by KingFisher Wings/);
    expect(text).not.toMatch(/FRESA DEMO|Powered by Fresa/i);
  }, 30_000);

  it('grows client / consignee / shipper blocks independently and wraps remarks', async () => {
    const blob = await generateDeliveryConfirmationOsaPdf(DELIVERY_CONFIRMATION_OSA_RPM_REF_733_CODE, {
      companyName: 'Northwind Logistics',
      hblNo: 'HBL/MAA/26/000999',
      billToName: 'CLIENT LOGISTICS INDIA PRIVATE LIMITED WITH EXTENDED NAME',
      billToAddress:
        '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM CHENNAI TAMILNADU 600084 CLIENTADDRESSMARKER',
      consigneeLines: [
        'GULF CONSIGNEE TRADING LLC WITH EXTENDED NAME THAT MUST WRAP WITHOUT CLIPPING',
        '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE ROUND ABOUT AL NABHA SHARJAH CONSIGNEEMARKER UAE',
      ],
      shipperLines: [
        'NORTHWIND SHIPPER PRIVATE LIMITED WITH EXTENDED ADDRESS LINE FOR WRAPPING',
        'INDUSTRIAL ESTATE PHASE TWO BLOCK C UNIT 14 MUMBAI MAHARASHTRA INDIA SHIPPERMARKER',
      ],
      pol: 'CHENNAI (EX MADRAS), INDIA AND A VERY LONG PORT DESCRIPTION THAT MUST WRAP',
      pod: 'JEBEL ALI, UNITED ARAB EMIRATES AND ANOTHER VERY LONG PORT DESCRIPTION',
      vesselFlight: 'MSC EXTRAORDINARILY LONG VESSEL NAME WITH SUPPLEMENTARY DESIGNATION',
      remarks:
        'REMARKS PARAGRAPH THAT IS DELIBERATELY LONG SO THAT IT HAS TO WRAP ACROSS SEVERAL LINES OF THE REMARKS BLOCK WITHOUT BEING CLIPPED ENDOFREMARKS',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const { text } = await pdfTextAll(blob!);
    expect(text).toMatch(/DELIVERY CONFIRMATION \/ BL NO - HBL\/MAA\/26\/000999/);
    for (const marker of ['CLIENTADDRESSMARKER', 'CONSIGNEEMARKER', 'SHIPPERMARKER', 'ENDOFREMARKS']) {
      expect(text).toContain(marker);
    }
    expect(text).toMatch(/WITHOUT\s+CLIPPING/);
    expect(text).toMatch(/EXTENDED\s+ADDRESS\s+LINE/);
    expect(text).toMatch(/VERY\s+LONG\s+PORT\s+DESCRIPTION/);
    expect(text).toMatch(/EXTRAORDINARILY\s+LONG\s+VESSEL/);
    expect(text).toMatch(/WITHOUT\s+BEING\s+CLIPPED/);
  }, 30_000);
});
