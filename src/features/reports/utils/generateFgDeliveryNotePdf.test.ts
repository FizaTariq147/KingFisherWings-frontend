import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  FG_DELIVERY_NOTE_CODE,
  FG_DELIVERY_NOTE_RPM_REF_1276_CODE,
  generateFgDeliveryNotePdf,
  isFgDeliveryNoteCode,
} from './generateFgDeliveryNotePdf';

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

describe('generateFgDeliveryNotePdf', () => {
  it('matches FG Delivery Note (+ hidden RPM 1276)', () => {
    expect(isFgDeliveryNoteCode(FG_DELIVERY_NOTE_CODE)).toBe(true);
    expect(isFgDeliveryNoteCode(FG_DELIVERY_NOTE_RPM_REF_1276_CODE)).toBe(true);
    expect(isFgDeliveryNoteCode('FG_DELIVERY_NOTE_FORMAT_1')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(FG_DELIVERY_NOTE_CODE)).toBe(true);
  });

  it('returns null for unrelated codes', async () => {
    expect(await generateFgDeliveryNotePdf('FG_DELIVERY_NOC_LETTER', {})).toBeNull();
  });

  it('prints DELIVERY NOTE title, M/S, cargo and acknowledgement with full wrap', async () => {
    const longDesc =
      'STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT EXPRESS RELEASE';
    const blob = await generateFgDeliveryNotePdf(FG_DELIVERY_NOTE_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai Logistics Free Zone Building 7',
      printedBy: 'ops@zoyan.example',
      invoiceDate: '29-JAN-19',
      jobNumber: 'CEXP190150',
      consigneeLines: [
        'AL NASER TRADING COMPANY LLC INTERNATIONAL DISTRIBUTION BRANCH',
        '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE SHARJAH UAE',
      ],
      pieces: '125',
      containerType: "20' DC",
      grossWeight: '18000',
      commodity: longDesc,
      hblNo: 'PLMAAJEA00081',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/DELIVERY NOTE/);
    expect(text).not.toMatch(/DELIVER\s+Y\s+NOTE|DELIVERY\s+NOT\s+E/);
    expect(text).toMatch(/Job Number/);
    expect(text).toMatch(/CEXP190150/);
    expect(text).toMatch(/M\/S/);
    expect(text).toMatch(/AL NASER TRADING/);
    expect(text).toMatch(/Driver Name/);
    expect(text).toMatch(/Vehicle No/);
    expect(text).toMatch(/Contact No/);
    expect(text).toMatch(/Description/);
    for (const word of longDesc.split(/\s+/)) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/B\/L No\.?\s*PLMAAJEA00081|PLMAAJEA00081/);
    expect(text).toMatch(/RECEIVED ABOVE SHIPMENT IN FULL/);
    expect(text).toMatch(/Receiver/);
    expect(text).toMatch(/Transporter/);
    expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO/i);
    expect(text).toMatch(/Powered by KingFisher Wings/i);
  });
});
