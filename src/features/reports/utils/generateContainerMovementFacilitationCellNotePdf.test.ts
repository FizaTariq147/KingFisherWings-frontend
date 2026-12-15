import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  CONTAINER_MOVEMENT_FACILITATION_CELL_NOTE_CODE,
  generateContainerMovementFacilitationCellNotePdf,
  isContainerMovementFacilitationCellNoteCode,
} from './generateContainerMovementFacilitationCellNotePdf';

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

describe('generateContainerMovementFacilitationCellNotePdf', () => {
  it('recognises only the Cell Note code', () => {
    expect(
      isContainerMovementFacilitationCellNoteCode(CONTAINER_MOVEMENT_FACILITATION_CELL_NOTE_CODE),
    ).toBe(true);
    expect(
      isContainerMovementFacilitationCellNoteCode('container_movement_facilitation_cell_note_report_format'),
    ).toBe(true);
    expect(isContainerMovementFacilitationCellNoteCode('CONTAINER_VGM_FORM_REPORT_FORMAT')).toBe(false);
    expect(isContainerMovementFacilitationCellNoteCode('CARTING_CONFIRMATION_REPORT_FORMAT')).toBe(false);
  });

  it('returns null for another code', async () => {
    expect(await generateContainerMovementFacilitationCellNotePdf('CONTAINER_VGM_FORM_REPORT_FORMAT', {})).toBeNull();
  });

  it('prints the full title band, all nine headers and the row', async () => {
    const blob = await generateContainerMovementFacilitationCellNotePdf(
      CONTAINER_MOVEMENT_FACILITATION_CELL_NOTE_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai Logistics Free Zone Building 7',
        printedBy: 'ops@zoyan.example',
        jobNumber: 'CCDXBSE18000045',
        vesselFlight: 'MAERSK BLUR MOON',
        voyageNo: 'V032',
        hblNo: 'HBLU098777',
        mawbNo: '987877777',
        placeOfDelivery: 'CHENNAI',
        pieces: '150 Bundles',
        grossWeight: '18000 kgs',
        loadType: 'FCL',
        placeOfReceipt: 'JEBEL ALI, DUBAI',
        consigneeLines: [
          'ACME TECHNOLOGIES PRIVATE LIMITED',
          '473A SAI SHAI APPARTMENT 10 STREET KAMAKOTTI NAGAR PALLIKARANAI TAMIL NADU 600100',
          'PHONE: 9597859388 FAX: 9597859389',
        ],
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);
    const { text } = await pdfTextAll(blob!);
    expect(text).toMatch(/CONTAINER MOVEMENT FACILITATION CELL NOTE - CCDXBSE18000045/);
    expect(text).not.toMatch(/CONT\s+AINER|CONT AINER|MOVEMENT\s+F\b/);
    for (const h of [
      'Vessel / Voyage',
      'BL No',
      'MBL No',
      'Place of Delivery',
      'No of Pcs',
      'Gross Weight in (K.gs)',
      'Name and Address of Consignee',
      'Service Type',
      'Place of Receipt',
    ]) {
      // headers may wrap inside narrow cells, so compare on a whitespace-free basis
      expect(text.replace(/\s+/g, '')).toContain(h.replace(/\s+/g, ''));
    }
    expect(text).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(text.replace(/\s+/g, '')).toContain('MAERSKBLURMOON/V032');
    expect(text).toMatch(/HBLU098777/);
    expect(text).toMatch(/987877777/);
    expect(text).toMatch(/KAMAKOTTI/);
    expect(text).toMatch(/PALLIKARANAI/);
    expect(text).toMatch(/9597859388/);
    expect(text).toMatch(/18000 kgs/);
    expect(text).toMatch(/Powered by KingFisher Wings/);
    expect(text).toMatch(/Page 1 of 1/);
    expect(text).not.toMatch(/FRESA DEMO|Powered by Fresa/i);
  }, 30_000);

  it('wraps a very long job number and grows the consignee cell without losing words', async () => {
    const blob = await generateContainerMovementFacilitationCellNotePdf(
      CONTAINER_MOVEMENT_FACILITATION_CELL_NOTE_CODE,
      {
        companyName: 'Northwind Logistics',
        jobNumber: 'CCDXBSE18000045-EXTENDED-REVISION-REFERENCE-0099887766554433221100',
        vesselFlight: 'MSC EXTRAORDINARILY LONG VESSEL NAME WITH SUPPLEMENTARY DESIGNATION',
        voyageNo: 'FA123W',
        hblNo: 'HBLU098777',
        consigneeLines: [
          'GULF CONSIGNEE TRADING LLC WITH EXTENDED NAME THAT MUST WRAP WITHOUT CLIPPING',
          ...Array.from({ length: 12 }, (_, i) => `ADDRESS LINE ${i + 1} OF THE LONG CONSIGNEE BLOCK`),
        ],
        placeOfDelivery: 'JEBEL ALI, UNITED ARAB EMIRATES',
        entityBound: true,
      },
    );
    const { text } = await pdfTextAll(blob!);
    expect(text).toMatch(/CONTAINER MOVEMENT FACILITATION CELL NOTE/);
    expect(text).toMatch(/CONTAINER MOVEMENT FACILITATION CELL NOTE -/);
    expect(text.replace(/\s+/g, '')).toContain(
      'CCDXBSE18000045-EXTENDED-REVISION-REFERENCE-0099887766554433221100',
    );
    expect(text).toMatch(/EXTRAORDINARILY\s+LONG\s+VESSEL/);
    expect(text).toMatch(/WITHOUT\s+CLIPPING/);
    expect(text).toMatch(/ADDRESS LINE 12 OF THE LONG\s+CONSIGNEE BLOCK/);
    expect(text).toMatch(/UNITED\s+ARAB\s+EMIRATES/);
  }, 30_000);
});
