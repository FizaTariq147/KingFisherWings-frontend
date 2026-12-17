import fs from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { describe, expect, it } from 'vitest';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import {
  ACTIVITY_COMPLETED_JOBS_HEADERS,
  generateActivityCompletedJobsWorkbook,
} from './activityCompletedJobsWorkbook';
import { generateReferenceAccuratePdf, REFERENCE_ACCURATE_STATUS } from './index';

async function textOf(bytes: Uint8Array): Promise<string> {
  const doc = await getDocument({ data: bytes }).promise;
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  const box = page.getViewport({ scale: 1 });
  const text = content.items.map((item) => ('str' in item ? item.str : '')).join(' ');
  return `${box.width.toFixed(1)}x${box.height.toFixed(1)} ${text}`;
}

const live = {
  entityBound: true,
  companyName: 'KingFisher Wings Logistics',
  shipperLines: ['ACME EXPORTERS'],
  consigneeLines: ['BETA IMPORTS LLC'],
  notifyLines: ['BETA IMPORTS LLC'],
  jobNumber: 'JOB-260014',
  invoiceNumber: 'INV-100',
  quotationNumber: 'Q-100',
  hblNo: 'HBL-100',
  mawbNo: 'MAWB-100',
  hawbNo: 'HAWB-100',
  pol: 'CHENNAI',
  pod: 'JEBEL ALI',
  currencyCode: 'INR',
  commodity: 'PAPER CUPS',
  loadType: 'FCL/FCL',
  placeOfReceipt: 'DUBAI',
  lines: [{ description: 'FREIGHT', qty: '1', rate: '100', amount: '100' }],
  total: '100',
};

describe('reference-accurate templates', () => {
  it('keeps separate codes and does not mark visual validation accepted', () => {
    expect(REFERENCE_ACCURATE_STATUS).toHaveLength(12);
    const codes = new Set(REFERENCE_ACCURATE_STATUS.map((row) => row.code));
    expect(codes.size).toBe(12);
    for (const row of REFERENCE_ACCURATE_STATUS) {
      expect(row.visualValidation).not.toBe('accepted');
    }
  });

  it('draws the India tax invoice from live fields and omits the Fresa sample', async () => {
    const { blob } = await generateReferenceAccuratePdf(
      'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
      live,
    );
    const text = await textOf(new Uint8Array(await blob.arrayBuffer()));
    expect(text.startsWith('594.0x841.9')).toBe(true);
    expect(text).toContain('TAX INVOICE');
    expect(text).toContain('Bill To');
    expect(text).toContain('KingFisher Wings Logistics');
    expect(text).toContain('ACME EXPORTERS');
    expect(text).toContain('INV-100');
    expect(text).not.toMatch(/fresa/i);
    expect(text).not.toContain('4G LOGISTICS');
    expect(text).not.toContain('MAAINV1900717');
  });

  it(
    'draws the HBL, quotation and arrival notice as separate pages',
    async () => {
    const hbl = await generateReferenceAccuratePdf('HBL_DRAFT_REPORT_FORMAT_JASPER', live);
    const quote = await generateReferenceAccuratePdf('FCL_QUOTATION_REPORT_FORMAT', live);
    const arrival = await generateReferenceAccuratePdf(
      'ARRIVAL_NOTICE_REPORT_FORMAT_1_CARGO_ARRIVAL_NOTICE_JASPER',
      live,
    );
    const hblText = await textOf(new Uint8Array(await hbl.blob.arrayBuffer()));
    const quoteText = await textOf(new Uint8Array(await quote.blob.arrayBuffer()));
    const arrivalText = await textOf(new Uint8Array(await arrival.blob.arrayBuffer()));
    expect(hblText.startsWith('595.0x842.0')).toBe(true);
    expect(hblText).toContain('BILL OF LADING');
    expect(hblText).toContain('HBL-100');
    expect(hblText).toContain('appearent good order');
    expect(hblText).toContain('quantity, condition,');
    expect(hblText).toContain('delivery order.');
    expect(quoteText).toContain('FCL QUOTATION');
    expect(quoteText).not.toMatch(/<h3>/i);
    expect(quoteText).toContain('Q-100');
    expect(quoteText).toMatch(/While thanking you for giving us an opportunity/);
    expect(quoteText).toMatch(/commercial proposal/);
    expect(quoteText).toContain('Powered by KingFisher Wings');
    expect(quoteText).toMatch(/User\s*:/);
    expect(arrivalText).toContain('ARRIVAL NOTICE');
    expect(arrivalText).toContain('MAWB-100');
    expect(arrivalText).toContain('Shipper');
    expect(arrivalText).toContain('ACME EXPORTERS');
    expect(arrivalText).toContain('FREIGHT');
    expect(hblText + quoteText + arrivalText).not.toMatch(/fresa/i);

    const arrival2 = await generateReferenceAccuratePdf(
      'ARRIVAL_NOTICE_REPORT_FORMAT_2_CARGO_ARRIVAL_NOTICE_JASPER',
      live,
    );
    const arrival2Text = await textOf(new Uint8Array(await arrival2.blob.arrayBuffer()));
    expect(arrival2Text).toContain('CARGO ARRIVAL NOTICE');
    expect(arrival2Text).toContain('Shipper');
    expect(arrival2Text).toContain('ACME EXPORTERS');
    expect(arrival2Text).toContain('Service Type');
    expect(arrival2Text).toContain('CFS');
    expect(arrival2Text).not.toMatch(/fresa/i);

    const arrival3 = await generateReferenceAccuratePdf(
      'ARRIVAL_NOTICE_REPORT_FORMAT_3_ARRIVAL_NOTICE_USA',
      live,
    );
    const arrival3Text = await textOf(new Uint8Array(await arrival3.blob.arrayBuffer()));
    expect(arrival3Text).toContain('ARRIVAL NOTICE / FREIGHT BILL');
    expect(arrival3Text).toContain('BROKER');
    expect(arrival3Text).toContain('HOUSE B/L NO.');
    expect(arrival3Text).toContain('ACME EXPORTERS');
    expect(arrival3Text).toContain('FCL/FCL');
    expect(arrival3Text).toContain('1. Kindly contact our Imports Department');
    expect(arrival3Text).toContain('4. Partial Payments are not acceptable.');
    expect(arrival3Text).toContain('6. After Free days storage charges applicable');
    expect(arrival3Text).toContain('Printed Date :');
    expect(arrival3Text).toContain('Powered By : KingFisher Wings');
    expect(arrival3Text).not.toMatch(/fresa/i);

    const arrival4 = await generateReferenceAccuratePdf(
      'ARRIVAL_NOTICE_REPORT_FORMAT_4_ARRIVAL_NOTICE_USA',
      live,
    );
    const arrival4Text = await textOf(new Uint8Array(await arrival4.blob.arrayBuffer()));
    expect(arrival4Text).toContain('ARRIVAL NOTICE & INVOICE');
    expect(arrival4Text).toContain('To (or Consignee)');
    expect(arrival4Text).toContain('Shipper (s)');
    expect(arrival4Text).toContain('ACME EXPORTERS');
    expect(arrival4Text).toContain('Particulars/Charges');
    expect(arrival4Text).toContain('1. Kindly contact our Imports Department');
    expect(arrival4Text).toContain('Printed Date :');
    expect(arrival4Text).toContain('Powered By : KingFisher Wings');
    expect(arrival4Text).not.toMatch(/fresa/i);

    const arrival5 = await generateReferenceAccuratePdf(
      'ARRIVAL_NOTICE_REPORT_FORMAT_5_CARGO_ARRIVAL_NOTICE_SEA',
      live,
    );
    const arrival5Text = await textOf(new Uint8Array(await arrival5.blob.arrayBuffer()));
    expect(arrival5Text).toContain('CARGO ARRIVAL NOTICE');
    expect(arrival5Text).toContain('HBL-100');
    expect(arrival5Text).toContain('Client');
    expect(arrival5Text).toContain('Shipper');
    expect(arrival5Text).toContain('Forwarder');
    expect(arrival5Text).toContain('ACME EXPORTERS');
    expect(arrival5Text).toContain('BETA IMPORTS LLC');
    expect(arrival5Text).toContain('KingFisher Wings Logistics');
    expect(arrival5Text).toContain('1. Kindly contact our Imports Department');
    expect(arrival5Text).toContain('Cheque in favor of');
    expect(arrival5Text).toContain('4. Partial Payments are not acceptable.');
    expect(arrival5Text).toContain('6. After Free days storage charges applicable');
    expect(arrival5Text).toContain('Powered by KingFisher Wings');
    expect(arrival5Text).toMatch(/User\s*:/);
    expect(arrival5Text).not.toMatch(/fresa/i);
    expect(arrival5Text).not.toContain('PLJEAMAA00001');
    expect(arrival5Text).not.toContain('4G LOGISTICS');
  },
    30_000,
  );

  it('routes catalogue generate for the invoice code to the independent template', async () => {
    const generated = await generateCatalogLayoutPdf(
      'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
      live,
      { purpose: 'generate', workflow: 'freightnest_generate' },
    );
    expect(generated).toBeTruthy();
    const text = await textOf(new Uint8Array(await generated!.blob.arrayBuffer()));
    expect(text).toContain('ACME EXPORTERS');
    expect(text).not.toContain('MAAINV1900717');
  });

  it('keeps Tax Invoice letterhead / charges / bank address from overlapping', async () => {
    const longCharge =
      'Opening balance (AR) for shipment KGFSAD000057754 terminal handling and documentation';
    const { blob } = await generateReferenceAccuratePdf(
      'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
      {
        ...live,
        companyName: 'KingFisher Wings Group',
        companyAddress: 'ART TOWER, Business Bay, Dubai, United Arab Emirates',
        companyPhone: '+971541266616',
        companyEmail: 'ops@kingfisher.example',
        bankName: 'Emirates NBD',
        bankAccountName: 'KingFisher Wings Group',
        bankAccountNumber: '1234567890',
        bankIban: 'AE070331234567890123456',
        bankSwift: 'EBILAEAD',
        bankAddress: 'ART TOWER',
        lines: [
          {
            description: longCharge,
            qty: '1',
            rate: '100',
            amount: '100',
            sac: '9965',
          },
        ],
      },
    );
    const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
    const page = await doc.getPage(1);
    const content = await page.getTextContent();
    const items = content.items.filter((i) => 'str' in i && String(i.str).trim()) as Array<{
      str: string;
      transform: number[];
      width?: number;
    }>;
    const text = items.map((i) => i.str).join(' ');
    expect(text).toContain('KingFisher Wings Group');
    expect(text).toContain('ART TOWER');
    expect(text).toContain('Emirates NBD');
    expect(text).toContain('Opening balance');
    // Letterhead: company above hub, not sharing one baseline.
    const company = items.find(
      (i) => /KingFisher Wings Group/i.test(i.str) && (i.transform[5] || 0) > 805,
    );
    const hub = items.find(
      (i) => /^ART TOWER$/i.test(i.str.trim()) && (i.transform[5] || 0) > 790,
    );
    expect(company).toBeTruthy();
    expect(hub).toBeTruthy();
    expect((company!.transform[5] || 0) - (hub!.transform[5] || 0)).toBeGreaterThan(8);
    // Charge description stays left of SAC column (~89).
    const chargeRuns = items.filter(
      (i) => /Opening balance|KGFSAD000057754|terminal handling/i.test(i.str),
    );
    expect(chargeRuns.length).toBeGreaterThan(0);
    for (const run of chargeRuns) {
      const x = run.transform[4] || 0;
      const w = run.width || run.str.length * 4;
      expect(x + w, `charge "${run.str}" spills into SAC`).toBeLessThan(92);
    }
    await doc.destroy();
  });

  it('routes catalogue FCL Quotation through dedicated dynamic face (not measured leftovers)', async () => {
    const generated = await generateCatalogLayoutPdf('FCL_QUOTATION_REPORT_FORMAT', live, {
      purpose: 'generate',
      workflow: 'freightnest_generate',
    });
    expect(generated).toBeTruthy();
    const text = await textOf(new Uint8Array(await generated!.blob.arrayBuffer()));
    expect(text).toContain('FCL QUOTATION');
    expect(text).toContain('Q-100');
    expect(text).toMatch(/KingFisher Wings Logistics/i);
    expect(text).toContain('Powered by KingFisher Wings');
    expect(text).toMatch(/While thanking you for giving us an opportunity/);
    expect(text).not.toMatch(/<h3>/i);
    expect(text).not.toMatch(/fresa/i);
    expect(text).not.toContain('QMAASFE190039');
  });

  it('embeds a dynamic header logo on Air Quotation', async () => {
    const logoUrl = `data:image/png;base64,${fs
      .readFileSync('public/kingfisher-logo.png')
      .toString('base64')}`;
    const { blob } = await generateReferenceAccuratePdf('AIR_QUOTATION_REPORT_FORMAT', {
      ...live,
      quotationNumber: 'Q-AIR-LOGO',
      logoUrl,
    });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(1);
    const raw = new TextDecoder('latin1').decode(bytes);
    expect(raw).toMatch(/\/Subtype\s*\/Image/);
  });

  it('draws Air Quotation with full title, right letterhead, and white footer', async () => {
    const airLive = {
      ...live,
      companyName: 'KingFisher Wings Group International Logistics LLC',
      companyAddress: 'Office 1204, Business Bay Tower, Dubai, United Arab Emirates',
      companyWeb: 'www.kingfisherwingsgroup.com',
      companyEmail: 'inquiry@kingfishertec.com',
      printedBy: 'inquiry@kingfishertec.com',
      printedDate: '05-Dec-26 12:00',
      quotationNumber: 'Q-AIR-100',
      lines: [
        { description: 'FREIGHT CHARGE', qty: '125', rate: '2.00', amount: '18250.00' },
        { description: 'AIR WAY BILL', qty: '1', rate: '1500.00', amount: '1770.00' },
        { description: 'HANDLING CHARGES', qty: '1', rate: '2500.00', amount: '2950.00' },
        { description: 'TRANSPORTATION', qty: '1', rate: '5500.00', amount: '6490.00' },
        { description: 'SECURITY SURCHARGE', qty: '1', rate: '2500.00', amount: '2950.00' },
      ],
      total: '32410.00',
    };
    const generated = await generateCatalogLayoutPdf('AIR_QUOTATION_REPORT_FORMAT', airLive, {
      purpose: 'generate',
      workflow: 'freightnest_generate',
    });
    expect(generated).toBeTruthy();
    const text = await textOf(new Uint8Array(await generated!.blob.arrayBuffer()));
    expect(text).toContain('AIR QUOTATION - Q-AIR-100');
    expect(text).toMatch(/KingFisher Wings Group International\s+Logistics LLC/i);
    expect(text).toContain('Business Bay Tower');
    expect(text).toContain('WEB : www.kingfisherwingsgroup.com');
    expect(text).toContain('FREIGHT CHARGE');
    expect(text).toContain('SECURITY SURCHARGE');
    expect(text).toContain('32410.00');
    expect(text).toContain('User : inquiry@kingfishertec.com');
    expect(text).toContain('Powered by KingFisher Wings');
    expect(text).not.toMatch(/fresa/i);
    expect(text).not.toContain('QMAAAE190049');
  });

  it('catalogue Air Quotation browse seeds dynamic demo charges when unbound', async () => {
    const browse = await generateCatalogLayoutPdf(
      'AIR_QUOTATION_REPORT_FORMAT',
      {
        companyName: 'KingFisher Wings Logistics',
        companyAddress: 'Dubai, United Arab Emirates',
        companyWeb: 'www.kingfisherwingsgroup.com',
      },
      { purpose: 'generate', workflow: 'freightnest_generate' },
    );
    expect(browse).toBeTruthy();
    const text = await textOf(new Uint8Array(await browse!.blob.arrayBuffer()));
    expect(text).toContain('AIR QUOTATION');
    expect(text).toContain('FREIGHT CHARGE');
    expect(text).toContain('SECURITY SURCHARGE');
    expect(text).toContain('32,410.00');
    expect(text).toContain('Powered by KingFisher Wings');
  });

  it('keeps a long FCL letterhead company name and white footer chrome', async () => {
    const longOrg = {
      ...live,
      companyName: 'KingFisher Wings Group International Logistics LLC',
      companyAddress: 'Office 1204, Business Bay Tower, Dubai, United Arab Emirates',
      companyWeb: 'www.kingfisherwingsgroup.com',
      companyEmail: 'inquiry@kingfishertec.com',
      printedBy: 'inquiry@kingfishertec.com',
      printedDate: '05-Dec-26 12:00',
    };
    const { blob } = await generateReferenceAccuratePdf('FCL_QUOTATION_REPORT_FORMAT', longOrg);
    const text = await textOf(new Uint8Array(await blob.arrayBuffer()));
    expect(text).toContain('KingFisher Wings Group International Logistics LLC');
    expect(text).toContain('Business Bay Tower');
    expect(text).toContain('WEB : www.kingfisherwingsgroup.com');
    expect(text).toContain('FCL QUOTATION');
    expect(text).toContain('User : inquiry@kingfishertec.com');
    expect(text).toContain('05-Dec-26 12:00');
    expect(text).toContain('Powered by KingFisher Wings');
  });

  it('builds the activity workbook with the reference header order and caller rows only', () => {
    const { bytes } = generateActivityCompletedJobsWorkbook([
      { jobNumber: 'JOB-260014', department: 'AIR', por: 'MAA', pod: 'DXB' },
    ]);
    const xml = new TextDecoder().decode(bytes);
    expect(ACTIVITY_COMPLETED_JOBS_HEADERS.join(',')).toBe(
      'Job No.,Department,POR,POD,No Of Pcs,G.Weight,Volume',
    );
    expect(xml).toContain('Job No.');
    expect(xml).toContain('JOB-260014');
    expect(xml).toContain('Activity Completed Jobs List_LI');
    expect(xml).toContain('autoFilter');
    expect(xml).toContain('state="frozen"');
    expect(xml).toContain('orientation="landscape"');
    expect(xml).not.toContain('CAE180038');
    expect(xml).not.toMatch(/fresa/i);
  });
});
