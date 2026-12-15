import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  CARGO_MANIFEST_REPORT_FORMAT_BASE_CODE,
  generateCargoManifestReportFormatPdf,
  isCargoManifestReportFormatBaseCode,
} from './generateCargoManifestReportFormatPdf';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';

type Box = { x: number; y: number; w: number; h: number; str: string };

async function readPdf(
  blob: Blob,
): Promise<{ pages: number; widths: number[]; text: string[]; boxes: Box[][] }> {
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const text: string[] = [];
  const boxes: Box[][] = [];
  const widths: number[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    widths.push(page.getViewport({ scale: 1 }).width);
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
  return { pages: doc.numPages, widths, text, boxes };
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

describe('generateCargoManifestReportFormatPdf', () => {
  it('matches only the base code (Format-2…21 and Import manifest excluded)', () => {
    expect(isCargoManifestReportFormatBaseCode(CARGO_MANIFEST_REPORT_FORMAT_BASE_CODE)).toBe(true);
    expect(isCargoManifestReportFormatBaseCode('cargo_manifest_report_format')).toBe(true);
    expect(isCargoManifestReportFormatBaseCode('CARGO_MANIFEST_REPORT_FORMAT_2')).toBe(false);
    expect(isCargoManifestReportFormatBaseCode('CARGO_MANIFEST_REPORT_FORMAT_21')).toBe(false);
    expect(isCargoManifestReportFormatBaseCode('IMPORT_CARGO_MANIFEST_REPORT_FORMAT')).toBe(false);
    expect(isCargoManifestReportFormatBaseCode('CARGO_MANIFEST_AIR_HOUSE_REPORT_FORMAT')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(CARGO_MANIFEST_REPORT_FORMAT_BASE_CODE)).toBe(true);
    expect(prefersDedicatedClientPdfOverPack('CARGO_MANIFEST_REPORT_FORMAT_2')).toBe(false);
  });

  it('returns null for other codes', async () => {
    expect(await generateCargoManifestReportFormatPdf('CARGO_MANIFEST_REPORT_FORMAT_2')).toBeNull();
  });

  it('draws a landscape manifest with org letterhead, meta, wrapped parties and totals', async () => {
    const blob = await generateCargoManifestReportFormatPdf(CARGO_MANIFEST_REPORT_FORMAT_BASE_CODE, {
      ...org,
      entityBound: true,
      mawbNo: 'MBLNO12347890',
      vesselFlight: 'MSC MARINA',
      voyageNo: '987W',
      etd: '15-FEB-19',
      eta: '25-FEB-19',
      carrier: 'SAFMARINE',
      jobNumber: 'CEXP190152',
      freightTermsNote: 'PREPAID',
      placeOfReceipt: 'CHENNAI (EX MADRAS), INDIA',
      pol: 'CHENNAI (EX MADRAS), INDIA',
      pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
      containerNo: 'TCNU9876577',
      containerType: "20' DC",
      sealNo: 'SL345566',
      hblNo: 'PLMAAJEA00044',
      shipperLines: [
        '4G LOGISTICS INDIA PVT LTD',
        '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM CHENNAI TAMILNADU 600084 INDIA',
        'EMAIL: ops@4g.example',
      ],
      consigneeLines: [
        'AL NASER TRADING COMPANY LLC',
        '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE ROUND ABOUT AL NABHA SHARJAH SHARJAH UNITED ARAB EMIRATES',
      ],
      notifyLines: ['AL NASER TRADING COMPANY LLC', '30 AL MAKTHOOM BUILDING'],
      commodity: 'VALVE MATERIALS 4G CARGO',
      marks: 'NO MARKS',
      pieces: '15',
      grossWeight: '2,400.000',
      measurement: '3.500',
    });
    expect(blob).toBeInstanceOf(Blob);
    const { pages, widths, text, boxes } = await readPdf(blob!);
    expect(pages).toBe(1);
    expect(widths[0]).toBeGreaterThan(800); // landscape A4
    const t = text[0]!;
    expect(t).toMatch(/ZOYAN LOGISTICS/);
    expect(t).toContain('CARGO MANIFEST');
    expect(t).toContain('Delivery Agent');
    for (const label of ['MBL No. :', 'Vessel / Voyage :', 'ETD :', 'ETA :', 'Carrier :', 'Job No. :', 'PP/CC :', 'POR :', 'POL :', 'POD :', 'POF :', 'Container No. :', 'Seal No. :']) {
      expect(t).toContain(label);
    }
    expect(t).toContain('MSC MARINA / 987W');
    expect(t).toContain('PREPAID');
    expect(t).toContain("TCNU9876577 / 20' DC");
    for (const h of ['BL No.', 'Origin', 'Dest.', 'Shipper & Address', 'Consignee & Address', 'Commodity Description', 'Marks & No.', 'No. of Pcs', 'G.Weight', 'Volume', 'Remarks']) {
      expect(t).toContain(h);
    }
    expect(t).toContain('(SH) 4G LOGISTICS INDIA PVT LTD');
    expect(t).toContain('(NT) AL NASER TRADING COMPANY LLC');
    for (const w of 'AL NABHA SHARJAH SHARJAH UNITED ARAB EMIRATES'.split(' ')) expect(t).toContain(w);
    expect(t).toContain('STC: VALVE MATERIALS 4G CARGO');
    expect(t).toContain('Total :');
    expect(t).toMatch(/Printed By : ops@zoyan\.example/);
    expect(t).toMatch(/Powered by KingFisher Wings/);
    expect(t).toMatch(/Page 1 of 1/);
    expect(t).not.toMatch(/fresa/i);
    expectNoTextOverlap(boxes[0]!);
  }, 45_000);

  it('paginates with repeating header + meta; tall rows slice instead of truncating', async () => {
    const tall = Array.from({ length: 700 }, (_, i) => `CMDTY${String(i + 1).padStart(4, '0')}`).join(' ');
    const rows = [
      ...Array.from({ length: 30 }, (_, i) => [
        `BL-${String(i + 1).padStart(4, '0')}`,
        'INMAA',
        'AEJEA',
        `(SH) SHIPPER ${i + 1}\nLong shipper address that must wrap inside the cell without clipping`,
        `CONSIGNEE ${i + 1}\nLong consignee address that must wrap inside the cell without clipping`,
        `STC: GOODS ${i + 1}\nFREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT`,
        '',
        String(10 + i),
        '1,000.000',
        '2.000',
        i % 3 === 0 ? 'NON STACKABLE CARGO' : '',
      ]),
      ['BL-TALL', 'INMAA', 'AEJEA', '(SH) X', 'Y', tall, '', '1', '1.000', '1.000', ''],
    ];
    const blob = await generateCargoManifestReportFormatPdf(CARGO_MANIFEST_REPORT_FORMAT_BASE_CODE, {
      ...org,
      entityBound: true,
      jobNumber: 'JOB-MANY',
      tableRows: rows,
    });
    const { pages, text, boxes } = await readPdf(blob!);
    expect(pages).toBeGreaterThan(2);
    for (const page of text) {
      expect(page).toContain('CARGO MANIFEST');
      expect(page).toContain('Delivery Agent');
      expect(page).toContain('JOB-MANY');
      expect(page).toContain('BL No.');
      expect(page).toContain('Page');
    }
    const all = text.join(' ');
    expect(all).toContain('BL-0001');
    expect(all).toContain('BL-0030');
    expect(all).toContain('CMDTY0001');
    expect(all).toContain('CMDTY0700');
    expect(text[pages - 1]).toContain('Total :');
    for (const b of boxes) expectNoTextOverlap(b);
  }, 90_000);

  it('entity-bound has no demo leak; catalogue browse shows demo without Fresa', async () => {
    const bound = await generateCargoManifestReportFormatPdf(CARGO_MANIFEST_REPORT_FORMAT_BASE_CODE, {
      ...org,
      entityBound: true,
      jobNumber: 'JOB-ONLY',
    });
    const bt = (await readPdf(bound!)).text.join(' ');
    expect(bt).toContain('JOB-ONLY');
    expect(bt).not.toMatch(/AL NASER|4G LOGISTICS|ABCU9877666|VALVE/);
    const browse = await generateCargoManifestReportFormatPdf(CARGO_MANIFEST_REPORT_FORMAT_BASE_CODE, {
      companyName: 'Zoyan Logistics',
    });
    const t = (await readPdf(browse!)).text.join(' ');
    expect(t).toMatch(/ABCU9877666|AL NASER/);
    expect(t).not.toMatch(/fresa/i);
  }, 45_000);
});
