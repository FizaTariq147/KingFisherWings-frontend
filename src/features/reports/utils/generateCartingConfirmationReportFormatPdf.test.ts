import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  CARTING_CONFIRMATION_REPORT_FORMAT_CODE,
  generateCartingConfirmationReportFormatPdf,
  isCartingConfirmationReportFormatCode,
} from './generateCartingConfirmationReportFormatPdf';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';

type Box = { x: number; y: number; w: number; h: number; str: string };

async function readPdf(blob: Blob): Promise<{ pages: number; text: string[]; boxes: Box[][] }> {
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const text: string[] = [];
  const boxes: Box[][] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const items = content.items.filter((it) => 'str' in it && String(it.str).trim());
    text.push(items.map((it) => ('str' in it ? String(it.str) : '')).join(' '));
    boxes.push(
      items.map((it) => {
        const t = it as { str: string; transform: number[]; width: number; height: number };
        return { x: t.transform[4]!, y: t.transform[5]!, w: t.width, h: t.height, str: t.str };
      }),
    );
  }
  return { pages: doc.numPages, text, boxes };
}

function expectNoTextOverlap(boxes: Box[]) {
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]!;
      const b = boxes[j]!;
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h * 0.7, b.y + b.h * 0.7) - Math.max(a.y, b.y);
      if (ox > 0.8 && oy > 0.8) throw new Error(`text overlap: "${a.str}" vs "${b.str}"`);
    }
  }
}

const org = {
  companyName: 'Zoyan Logistics',
  companyAddress: 'Dubai Logistics Free Zone Building 7',
  companyPhone: '+97140000000',
  companyEmail: 'ops@zoyan.example',
  printedBy: 'ops@zoyan.example',
};

describe('generateCartingConfirmationReportFormatPdf', () => {
  it('matches only the Carting Confirmation code', () => {
    expect(isCartingConfirmationReportFormatCode(CARTING_CONFIRMATION_REPORT_FORMAT_CODE)).toBe(true);
    expect(isCartingConfirmationReportFormatCode('carting_confirmation_report_format')).toBe(true);
    expect(isCartingConfirmationReportFormatCode('CARTING_CONFIRMATION_REPORT_FORMAT_2')).toBe(false);
    expect(isCartingConfirmationReportFormatCode('CARGO_MANIFEST_REPORT_FORMAT')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(CARTING_CONFIRMATION_REPORT_FORMAT_CODE)).toBe(true);
  });

  it('returns null for other codes', async () => {
    expect(await generateCartingConfirmationReportFormatPdf('CARGO_MANIFEST_REPORT_FORMAT')).toBeNull();
  });

  it('follows the pin: title, Shipper|Consignee, meta, Routing Details, Actual Container', async () => {
    const longVessel = 'MAERSK BLUE MOON VESSEL WITH A VERY LONG NAME / V032';
    const blob = await generateCartingConfirmationReportFormatPdf(CARTING_CONFIRMATION_REPORT_FORMAT_CODE, {
      ...org,
      entityBound: true,
      shipperLines: [
        'CLARION SHIPPING SERVICES LLC',
        'PALCE TOWER 1, OFFICE 1802 AND 1803 DUBAI ACADEMIC CITY RD UNITED ARAB EMIRATES',
        'PHONE: 971 4 333 3852',
      ],
      consigneeLines: ['BLUEMAX SHIPPING SERVICES PVT. LTD.', 'CHENNAI INDIA', 'PHONE: 4556785445'],
      shipmentNumber: 'BDXBSE180055',
      jobNumber: 'CCDXBSE18000045',
      mawbNo: '987877777',
      hblNo: 'JEA/MAA/1800033',
      placeOfReceipt: 'JEBEL ALI, DUBAI',
      pol: 'JEBEL ALI',
      pod: 'CHENNAI (EX MADRAS)',
      placeOfDelivery: 'CHENNAI',
      etd: '23-NOV-18',
      eta: '30-NOV-18',
      carrier: 'MAERSK LINE',
      vesselFlight: longVessel,
      loadType: 'FCL',
      freightTermsNote: 'PREPAID',
      containerNo: 'MAEU9876543',
      containerType: "20' STANDARD",
      commodity:
        'STC: PRINTING PRESS MATERIALS HS CODE: 9600000 EXPRESS RELEASE ALL DESTINATION CHARGES ARE CONSIGNEE\'S A/C FREIGHT PREPAID',
      pieces: '150',
      grossWeight: '18,000.000',
      measurement: '18.000',
    });
    expect(blob).toBeInstanceOf(Blob);
    const { pages, text, boxes } = await readPdf(blob!);
    expect(pages).toBe(1);
    const t = text[0]!;
    expect(t).toMatch(/ZOYAN LOGISTICS/);
    expect(t).toContain('Carting Confirmation');
    expect(t).toContain('Shipper :');
    expect(t).toContain('Consignee :');
    expect(t).toContain('CLARION SHIPPING SERVICES LLC');
    for (const w of 'DUBAI ACADEMIC CITY RD UNITED ARAB EMIRATES'.split(' ')) expect(t).toContain(w);
    for (const label of ['Shipment No :', 'Job No :', 'MBL No :', 'HBL No :', 'Place of Receipt :', 'Port of Loading :', 'Port of Discharge :', 'Port of Final Destination :', 'Place of Delivery :', 'ETD :', 'Carrier :', 'ETA :', 'Vessel / Voyage :', 'Movement Type :', 'PP/CC :']) {
      expect(t).toContain(label);
    }
    expect(t).toContain('Routing Details');
    expect(t).toContain('Actual Container');
    for (const h of ['Line No', 'Sea / Air / Road', 'POL', 'POD', 'Vessel / Flight Name', 'Status', 'Container', 'Loaded Date', 'No of Pcs', 'Gross Weight']) {
      expect(t).toContain(h);
    }
    for (const w of longVessel.split(' ')) expect(t).toContain(w);
    expect(t).toContain('MAEU9876543');
    expect(t).toContain('PRINTING PRESS MATERIALS');
    expect(t).toContain('18,000.000');
    expect(t).toMatch(/Printed By : ops@zoyan\.example/);
    expect(t).toMatch(/Powered by KingFisher Wings/);
    expect(t).not.toMatch(/fresa/i);
    // pin structure only — no JSON noise blocks
    expect(t).not.toMatch(/Aging|USA|Notify Party/i);
    expectNoTextOverlap(boxes[0]!);
  }, 45_000);

  it('grows with many container rows and long descriptions across pages', async () => {
    const tall = Array.from({ length: 800 }, (_, i) => `DESC${String(i + 1).padStart(4, '0')}`).join(' ');
    const rows = [
      ...Array.from({ length: 60 }, (_, i) => [
        `CONT${String(i).padStart(6, '0')}`,
        "40' HC",
        '17-NOV-18',
        `GOODS ${i + 1} PRINTING PRESS MATERIALS WITH A LONG DESCRIPTION THAT MUST WRAP IN THE CELL`,
        '17-NOV-18',
        String(i + 1),
        '1,000.000',
        '2.000',
      ]),
      ['CONT-TALL', "20' DC", '', tall, '', '1', '1.000', '1.000'],
    ];
    const blob = await generateCartingConfirmationReportFormatPdf(CARTING_CONFIRMATION_REPORT_FORMAT_CODE, {
      ...org,
      entityBound: true,
      shipmentNumber: 'SHP-MANY',
      tableRows: rows,
    });
    const { pages, text, boxes } = await readPdf(blob!);
    expect(pages).toBeGreaterThan(2);
    const all = text.join(' ');
    expect(all).toContain('CONT000000');
    expect(all).toContain('CONT000059');
    expect(all).toContain('DESC0001');
    expect(all).toContain('DESC0800');
    expect(text[1]).toMatch(/Carting Confirmation \(continued\)/);
    expect(text[1]).toContain('Container');
    expect(text[pages - 1]).toContain(`Page ${pages} of ${pages}`);
    for (const b of boxes) expectNoTextOverlap(b);
  }, 90_000);

  it('entity-bound has no demo leak; catalogue browse shows demo without Fresa', async () => {
    const bound = await generateCartingConfirmationReportFormatPdf(CARTING_CONFIRMATION_REPORT_FORMAT_CODE, {
      ...org,
      entityBound: true,
      shipmentNumber: 'SHP-ONLY',
    });
    const bt = (await readPdf(bound!)).text.join(' ');
    expect(bt).toContain('SHP-ONLY');
    expect(bt).not.toMatch(/AL NASER|4G LOGISTICS|ABCU9877666|EVERGREEN/);
    const browse = await generateCartingConfirmationReportFormatPdf(CARTING_CONFIRMATION_REPORT_FORMAT_CODE, {
      companyName: 'Zoyan Logistics',
    });
    const t = (await readPdf(browse!)).text.join(' ');
    expect(t).toMatch(/ABCU9877666|AL NASER/);
    expect(t).not.toMatch(/fresa/i);
  }, 45_000);
});
