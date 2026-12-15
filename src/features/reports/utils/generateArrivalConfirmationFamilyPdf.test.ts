import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  ARRIVAL_CONFIRMATION_CODE,
  ARRIVAL_CONFIRMATION_FORMAT_1_CODE,
  ARRIVAL_INFORMATION_CODE,
  generateArrivalConfirmationFamilyPdf,
  isArrivalConfirmationFamilyCode,
  resolveArrivalConfirmationFamilyVariant,
} from './generateArrivalConfirmationFamilyPdf';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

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
      if (ox > 0.8 && oy > 0.8) {
        throw new Error(`text overlap: "${a.str}" vs "${b.str}"`);
      }
    }
  }
}

const org: InvoiceFormatPdfData = {
  companyName: 'Zoyan Logistics',
  companyAddress: 'Dubai Logistics Free Zone Building 7',
  companyPhone: '+97140000000',
  companyEmail: 'ops@zoyan.example',
  printedBy: 'ops@zoyan.example',
};

const longPort =
  'JEBEL ALI FREE ZONE SOUTH CONTAINER TERMINAL BERTH 14 GATE 3 DUBAI UNITED ARAB EMIRATES';
const longDesc = Array.from({ length: 70 }, (_, i) => `ITEM${String(i + 1).padStart(3, '0')}`).join(' ');

const base: InvoiceFormatPdfData = {
  ...org,
  entityBound: true,
  shipperLines: ['4G LOGISTICS INDIA PVT LTD', '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM CHENNAI'],
  consigneeLines: ['AL NASER TRADING COMPANY LLC', '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE ROUND ABOUT'],
  notifyLines: ['NOTIFY HOLDINGS LLC', 'PO BOX 100 DUBAI'],
  hblNo: 'PLMAAJEA00081',
  mawbNo: 'MBLCOPY87667888',
  jobNumber: 'CEXP190150',
  shipmentNumber: 'B/EXP/19/0254',
  etd: '29-JAN-19',
  eta: '07-FEB-19',
  vesselFlight: 'CMA CGM',
  voyageNo: '9887',
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: longPort,
  placeOfDelivery: longPort,
  carrier: 'CMA CGM',
  loadType: 'FCL',
  freightTermsNote: 'FREIGHT PREPAID',
  containerNo: 'ABCU9877666',
  containerType: "20' DC",
  commodity: longDesc,
  pieces: '125',
  grossWeight: '18,000.000',
  measurement: '24.000',
  netWeight: '17,000.000',
};

describe('generateArrivalConfirmationFamilyPdf', () => {
  it('matches only the three catalogue codes (+ RPM aliases), not FG / other arrival notices', () => {
    expect(resolveArrivalConfirmationFamilyVariant(ARRIVAL_CONFIRMATION_FORMAT_1_CODE)).toBe('format1');
    expect(resolveArrivalConfirmationFamilyVariant('ARRIVAL_CONFIRMATION_RPM_REF_152')).toBe('format1');
    expect(resolveArrivalConfirmationFamilyVariant(ARRIVAL_CONFIRMATION_CODE)).toBe('report');
    expect(resolveArrivalConfirmationFamilyVariant('ARRIVAL_CONFIRMATION_FORMAT1_RPM_REF_732')).toBe('report');
    expect(resolveArrivalConfirmationFamilyVariant(ARRIVAL_INFORMATION_CODE)).toBe('information');
    expect(resolveArrivalConfirmationFamilyVariant('ARRIVAL_INFORMATION_RPM_REF_839')).toBe('information');
    for (const no of [
      'FG_ARRIVAL_INFORMATION',
      'FG_ARRIVAL_INFORMATION_RPM_REF_871',
      'FG_ARRIVAL_NOTICE',
      'ARRIVAL_NOTICE_REPORT_FORMAT_1',
      'CARGO_ARRIVAL_NOTICE_SEA_FORMAT_1',
      'ARRIVAL_CONFIRMATION_FORMAT_2',
      '',
    ]) {
      expect(isArrivalConfirmationFamilyCode(no)).toBe(false);
    }
    expect(prefersDedicatedClientPdfOverPack(ARRIVAL_CONFIRMATION_FORMAT_1_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(ARRIVAL_CONFIRMATION_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack(ARRIVAL_INFORMATION_CODE)).toBe(true);
    // FG Arrival Information has its own dedicated face (not this family).
    expect(prefersDedicatedClientPdfOverPack('FG_ARRIVAL_INFORMATION')).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(await generateArrivalConfirmationFamilyPdf('FG_ARRIVAL_INFORMATION', base)).toBeNull();
  });

  it('Format-1: letter + grid, org letterhead, NO Shipper/Consignee columns', async () => {
    const blob = await generateArrivalConfirmationFamilyPdf(ARRIVAL_CONFIRMATION_FORMAT_1_CODE, base);
    expect(blob).toBeInstanceOf(Blob);
    const { pages, text, boxes } = await readPdf(blob!);
    expect(pages).toBe(1);
    const t = text[0]!;
    expect(t).toMatch(/ZOYAN LOGISTICS/);
    expect(t).toMatch(/ARRIVAL CONFIRMATION \/ BL NO - PLMAAJEA00081/);
    expect(t).toMatch(/Dear Sir,/);
    expect(t).toMatch(/We are pleased to announce the arrival of your shipment in/);
    // long port wraps but is never dropped
    for (const w of longPort.split(' ')) expect(t).toContain(w);
    expect(t).toMatch(/CMA CGM \/ 9887/);
    expect(t).toMatch(/Printed By : ops@zoyan\.example/);
    expect(t).toMatch(/Powered by KingFisher Wings/);
    expect(t).toMatch(/Page 1 of 1/);
    expect(t).not.toMatch(/AL NASER|4G LOGISTICS|NOTIFY HOLDINGS/);
    expect(t).not.toMatch(/Shipper|Consignee/);
    expect(t).not.toMatch(/Fresa|FRESA/);
    expectNoTextOverlap(boxes[0]!);
  }, 45_000);

  it('Report Format: Shipper|Consignee, 8-col cargo with growing Description wrap', async () => {
    const blob = await generateArrivalConfirmationFamilyPdf(ARRIVAL_CONFIRMATION_CODE, base);
    const { pages, text, boxes } = await readPdf(blob!);
    const t = text.join(' ');
    expect(t).toMatch(/Shipper :/);
    expect(t).toMatch(/Consignee :/);
    expect(t).toMatch(/AL NASER TRADING COMPANY LLC/);
    expect(t).toMatch(/ARRIVAL CONFIRMATION \/ BL NO - PLMAAJEA00081/);
    for (const h of ['Container', 'Type', 'CFS Point', 'Description', 'No of Pcs', 'Gross Weight', 'Volume', 'Remarks']) {
      expect(t).toContain(h);
    }
    for (let i = 1; i <= 70; i++) expect(t).toContain(`ITEM${String(i).padStart(3, '0')}`);
    expect(t).toContain('ABCU9877666');
    expect(t).toContain('18,000.000');
    expect(t).toMatch(/Printed By/);
    expect(t).toMatch(/Powered by KingFisher Wings/);
    expect(t).not.toMatch(/Fresa|FRESA/);
    for (const b of boxes) expectNoTextOverlap(b);
    expect(pages).toBeGreaterThanOrEqual(1);
  }, 45_000);

  it('Information: navy title, 2x2 parties, 8-col cargo, container note, terms + bank', async () => {
    const blob = await generateArrivalConfirmationFamilyPdf(ARRIVAL_INFORMATION_CODE, {
      ...base,
      entityBound: false,
      remarks: 'HANDLE WITH CARE',
      bankAccountName: 'ZOYAN LOGISTICS LLC',
      bankName: 'EMIRATES NBD',
      bankIban: 'AE00 0000 0000 0000 0000 000',
    });
    const { text, boxes } = await readPdf(blob!);
    const t = text.join(' ');
    expect(t).toMatch(/ARRIVAL INFORMATION/);
    expect(t).not.toMatch(/BL NO -/);
    for (const label of ['Shipper :', 'Consignee :', 'Notify Party :', 'Agent :']) expect(t).toContain(label);
    expect(t).toContain('NOTIFY HOLDINGS LLC');
    expect(t).toMatch(/Zoyan Logistics|ZOYAN LOGISTICS/);
    for (const h of ['No. of Pkgs', 'Goods Description', 'Chargeable Unit', 'Net Weight']) expect(t).toContain(h);
    expect(t).toContain('17,000.000');
    expect(t).toMatch(/No\. of Container/);
    expect(t).toContain('HANDLE WITH CARE');
    expect(t).toMatch(/Terms & Conditions/);
    expect(t).toContain('AMOUNT WILL BE ACCEPTED IN CASH ONLY');
    expect(t).toContain('ACCOUNT NAME: ZOYAN LOGISTICS LLC');
    expect(t).toContain('BANK NAME - EMIRATES NBD');
    expect(t).not.toMatch(/Fresa|FRESA/);
    for (const b of boxes) expectNoTextOverlap(b);
  }, 45_000);

  it('entity-bound does not leak demo parties / rows / terms', async () => {
    const blob = await generateArrivalConfirmationFamilyPdf(ARRIVAL_INFORMATION_CODE, {
      ...org,
      entityBound: true,
      hblNo: 'HBL-ONLY-1',
    });
    const { text } = await readPdf(blob!);
    const t = text.join(' ');
    expect(t).toContain('Printed By');
    expect(t).not.toMatch(/AL NASER|4G LOGISTICS|ABCU9877666|VALVE MATERIALS|CASH ONLY|EMIRATES NBD/);
    const f1 = await generateArrivalConfirmationFamilyPdf(ARRIVAL_CONFIRMATION_FORMAT_1_CODE, {
      ...org,
      entityBound: true,
      hblNo: 'HBL-ONLY-1',
    });
    const t1 = (await readPdf(f1!)).text.join(' ');
    expect(t1).toContain('HBL-ONLY-1');
    expect(t1).not.toMatch(/JEBEL ALI|CMA CGM|ABCU9877666/);
  }, 45_000);

  it('catalogue browse (not entity-bound) shows layout demo without Fresa identity', async () => {
    for (const code of [ARRIVAL_CONFIRMATION_FORMAT_1_CODE, ARRIVAL_CONFIRMATION_CODE, ARRIVAL_INFORMATION_CODE]) {
      const blob = await generateArrivalConfirmationFamilyPdf(code, { companyName: 'Zoyan Logistics' });
      const t = (await readPdf(blob!)).text.join(' ');
      expect(t).toMatch(/ABCU9877666|JEBEL ALI/);
      expect(t).not.toMatch(/fresa/i);
    }
  }, 60_000);

  it('paginates many cargo rows and slices a row taller than a page without dropping text', async () => {
    const tall = Array.from({ length: 900 }, (_, i) => `TALL${String(i + 1).padStart(4, '0')}`).join(' ');
    const rows = [
      ...Array.from({ length: 40 }, (_, i) => [
        `CONT${String(i).padStart(7, '0')}`,
        "40' HC",
        '',
        `GOODS ${i + 1} ${longDesc.slice(0, 120)}`,
        String(i + 1),
        '1,000.000',
        '2.000',
        '',
      ]),
      ['TALLCONT001', "20' DC", '', tall, '1', '1.000', '1.000', ''],
    ];
    const blob = await generateArrivalConfirmationFamilyPdf(ARRIVAL_CONFIRMATION_CODE, {
      ...org,
      entityBound: true,
      hblNo: 'HBL-MANY',
      tableRows: rows,
    });
    const { pages, text } = await readPdf(blob!);
    expect(pages).toBeGreaterThan(2);
    const all = text.join(' ');
    expect(all).toContain('CONT0000000');
    expect(all).toContain('CONT0000039');
    expect(all).toContain('TALL0001');
    expect(all).toContain('TALL0900');
    expect(text[pages - 1]).toMatch(/Page \d+ of \d+/);
    expect(text[1]).toMatch(/continued/);
    expect(text[1]).toContain('Description');
  }, 90_000);
});
