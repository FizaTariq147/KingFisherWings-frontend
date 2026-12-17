/**
 * Named commercial quotation faces (not Quotation Report Format-N):
 * - FCL_QUOTATION_REPORT_FORMAT
 * - AIR_QUOTATION_REPORT_FORMAT
 * - AIR_QUOTATION_WITH_AIRLINE_REPORT_FORMAT
 * - QUOTATION_FLOW_1 (Quotation flow layout)
 *
 * Reference-accurate / flow paths squeezed charges into a fixed page and
 * truncated long parties/terms. These PdfFlow faces grow and paginate.
 */
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  ACCENT_BLUE,
  CYAN,
  FILL_GREY,
  INK,
  MUTED,
  NAVY,
  ORANGE,
  PANEL_BLUE,
  PANEL_GREY,
  PdfFlow,
  RULE,
  WHITE,
  cleanLines,
  drawBarFooter,
  drawContinuationHeader,
  drawFieldGrid,
  drawLetterhead,
  drawParagraph,
  drawPartyRow,
  drawTable,
  drawTitleBand,
  formatPrintedDate,
  measure,
  resolveOrgBlock,
  scrubFresa,
  type Align,
  type Fonts,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData, InvoiceFormatPdfLine } from './invoiceFormatToInvoicePdfModel';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 28;
const INSET = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 18;
const FLOOR = FOOTER_Y + FOOTER_H + 10;
const META = 7.5;
const BODY = 8.5;
const HDR = 7.5;
const LINE_H = 10;
const LABEL = 8;

export const FCL_QUOTATION_REPORT_FORMAT_CODE = 'FCL_QUOTATION_REPORT_FORMAT';
export const AIR_QUOTATION_REPORT_FORMAT_CODE = 'AIR_QUOTATION_REPORT_FORMAT';
export const AIR_QUOTATION_WITH_AIRLINE_REPORT_FORMAT_CODE =
  'AIR_QUOTATION_WITH_AIRLINE_REPORT_FORMAT';
export const QUOTATION_FLOW_1_CODE = 'QUOTATION_FLOW_1';

export type NamedCommercialQuotationVariant = 'fcl' | 'air' | 'air_airline' | 'flow';

const CODES: Record<string, NamedCommercialQuotationVariant> = {
  [FCL_QUOTATION_REPORT_FORMAT_CODE]: 'fcl',
  [AIR_QUOTATION_REPORT_FORMAT_CODE]: 'air',
  [AIR_QUOTATION_WITH_AIRLINE_REPORT_FORMAT_CODE]: 'air_airline',
  [QUOTATION_FLOW_1_CODE]: 'flow',
};

export function resolveNamedCommercialQuotationVariant(
  code: string,
): NamedCommercialQuotationVariant | null {
  return CODES[code.trim().toUpperCase()] ?? null;
}

export function isNamedCommercialQuotationFormatCode(code: string): boolean {
  return resolveNamedCommercialQuotationVariant(code) != null;
}

const FCL_TERMS = [
  '1. Rates Based On Prevailing Market Conditions. Any General Rate Increase Implemented By The Carriers At Time Of Shipment Will Be Applicable.',
  '2. Quote is Valid Only For Declared Dimensions And May Change If Actual Dimension Differ.',
  '3. Local Handling Charges Are Based On The Actual / Port / Government / Customs Tariff.',
  '4. Terms Are Applicable As Per Bill Of Lading / Air Way Bill.',
];

const AIR_TERMS = [
  ...FCL_TERMS,
  '5. Exchange rate will be confirmed based on Airlines Invoice.',
];

const FLOW_TERMS = [
  'This quotation is not a tax invoice. Acceptance confirms rates and validity only.',
  'Rates are subject to carrier space, fuel surcharge and currency fluctuation.',
];

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
  variant: NamedCommercialQuotationVariant,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const partyLeft = demo.partyLeft?.lines?.map((l) => scrubFresa(l)).filter(Boolean) as
    | string[]
    | undefined;
  const partyMid = demo.partyMid?.lines?.map((l) => scrubFresa(l)).filter(Boolean) as
    | string[]
    | undefined;
  const field = (k: string) =>
    scrubFresa(demo.fieldGrid?.find((f) => f.k.toLowerCase() === k.toLowerCase())?.v) || undefined;

  const catalogueDemoCharges: InvoiceFormatPdfLine[] = [
    { description: 'FREIGHT CHARGE', qty: '125', rate: '2.00', amount: '18,250.00' },
    { description: 'AIR WAY BILL', qty: '1', rate: '1,500.00', amount: '1,770.00' },
    { description: 'HANDLING CHARGES', qty: '1', rate: '2,500.00', amount: '2,950.00' },
    { description: 'TRANSPORTATION CHARGES', qty: '1', rate: '5,500.00', amount: '6,490.00' },
    { description: 'SECURITY SURCHARGE', qty: '1', rate: '2,500.00', amount: '2,950.00' },
  ];
  const headersLookLikeCharges = (demo.tableHeaders || []).some((h) =>
    /charge|particular|amount|qty|rate/i.test(h),
  );
  const demoLines: InvoiceFormatPdfLine[] | undefined =
    demo.tableRows?.length && headersLookLikeCharges
      ? demo.tableRows.map((row) => {
          if (row.length >= 6) {
            return {
              description: scrubFresa(row[0]) || 'Charge',
              qty: scrubFresa(row[2]) || undefined,
              rate: scrubFresa(row[5]) || scrubFresa(row[3]) || undefined,
              currency: scrubFresa(row[3]) || demo.currency || undefined,
              amount: scrubFresa(row[6]) || scrubFresa(row[row.length - 1]) || undefined,
            };
          }
          return {
            description: scrubFresa(row[0] || row[1]) || 'Charge',
            qty: scrubFresa(row[2]) || undefined,
            rate: scrubFresa(row[3]) || undefined,
            amount: scrubFresa(row[row.length - 1]) || undefined,
          };
        })
      : variant === 'flow'
        ? [
            {
              description: 'Ocean / Air freight estimate',
              qty: '1',
              rate: '980.00',
              amount: '980.00',
            },
          ]
        : catalogueDemoCharges;

  return {
    ...data,
    quotationNumber:
      data.quotationNumber || scrubFresa(demo.invoiceNo) || undefined,
    invoiceNumber: data.invoiceNumber || scrubFresa(demo.invoiceNo) || undefined,
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || undefined,
    validUntil: data.validUntil || field('Quotation Validity') || scrubFresa(demo.dueDate),
    billToName:
      data.billToName ||
      partyLeft?.[0] ||
      scrubFresa(demo.billToName) ||
      undefined,
    billToAddress:
      data.billToAddress ||
      partyLeft?.slice(1).join('\n') ||
      scrubFresa(demo.billToAddress) ||
      undefined,
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : partyMid?.length
        ? partyMid
        : partyLeft,
    shipperLines: data.shipperLines?.length ? data.shipperLines : partyLeft,
    pol: data.pol || field('Origin') || field('Port of Loading') || field('Port of Loding'),
    pod: data.pod || field('Port of Discharge') || field('Final Destination'),
    placeOfDelivery: data.placeOfDelivery || field('Final Destination'),
    loadType: data.loadType || field('Movement Type') || (variant === 'fcl' ? 'FCL' : 'AIR'),
    incoterm: data.incoterm || field('PP/CC') || field('Incoterm'),
    freightTermsNote: data.freightTermsNote || field('PP/CC'),
    commodity: data.commodity || field('Remarks') || field('Layout'),
    pieces: data.pieces || field('No. of Packages'),
    grossWeight: data.grossWeight || field('Gross Weight'),
    measurement: data.measurement || field('Measurement'),
    vesselFlight: data.vesselFlight || field('Vessel / Voyage'),
    carrier: data.carrier || (variant === 'air_airline' ? 'Airline' : undefined),
    currencyCode: data.currencyCode || scrubFresa(demo.currency) || 'USD',
    remarks: data.remarks || scrubFresa(demo.letterBody) || undefined,
    lines: data.lines?.length ? data.lines : demoLines,
    total:
      data.total ||
      scrubFresa(demo.total) ||
      (demoLines && !data.lines?.length && variant !== 'flow' ? '32,410.00' : undefined),
    subtotal: data.subtotal || scrubFresa(demo.subtotal) || undefined,
  };
}

function titleFor(variant: NamedCommercialQuotationVariant, quoteNo: string): string {
  const base =
    variant === 'fcl'
      ? 'FCL QUOTATION'
      : variant === 'air_airline'
        ? 'AIR QUOTATION WITH AIRLINE'
        : variant === 'air'
          ? 'AIR QUOTATION'
          : 'QUOTATION';
  return quoteNo ? `${base} - ${quoteNo}` : base;
}

function defaultLetter(variant: NamedCommercialQuotationVariant): string {
  if (variant === 'flow') {
    return 'Thank you for your enquiry. Please find our quotation / commercial offer below.';
  }
  return 'While thanking you for giving us an opportunity to quote for you requirement. Please find below our commercial proposal for your kind perusal.';
}

/**
 * Named FCL / Air / Air+Airline / Flow quotation — portrait A4, growing cells.
 */
export async function generateNamedCommercialQuotationFormatsPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const variant = resolveNamedCommercialQuotationVariant(code);
  if (!variant) return null;

  const layout =
    variant === 'flow' ? undefined : getOtherReportsFormatUiLayout(code);
  const src = withDemo(data, layout?.demo, variant);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const quoteNo = t(src.quotationNumber || src.invoiceNumber);
  const currency = t(src.currencyCode) || 'USD';
  const toParty =
    [t(src.billToName), t(src.billToAddress)].filter(Boolean).join('\n') ||
    cleanLines(src.consigneeLines).join('\n') ||
    cleanLines(src.shipperLines).join('\n');
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n') || toParty;

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: 40,
    allowProductFallback: true,
  });

  const shortTitle =
    variant === 'fcl'
      ? 'FCL Quotation'
      : variant === 'air_airline'
        ? 'Air Quotation + Airline'
        : variant === 'air'
          ? 'Air Quotation'
          : 'Quotation';

  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, shortTitle, {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) =>
    drawLetterhead(page, logo, org, fonts, {
      pageW: PAGE_W,
      margin: MARGIN,
      top: PAGE_H - INSET - 8,
      logoMaxW: 95,
      logoMaxH: 40,
    }),
  );

  const titleFill = variant === 'fcl' || variant === 'air' ? CYAN : variant === 'air_airline' ? ACCENT_BLUE : NAVY;
  const titleInk = titleFill === CYAN ? INK : WHITE;
  drawTitleBand(flow, {
    x: MARGIN,
    width: CONTENT_W,
    text: titleFor(variant, quoteNo),
    fill: titleFill,
    ink: titleInk,
    size: 11,
    bold,
    gapAfter: 4,
  });

  const labelW = (labels: string[]) =>
    Math.max(...labels.map((l) => measure(bold, `${l} :`, META))) + 2;
  const partyRow = (parties: Array<[string, string]>) =>
    drawPartyRow(
      flow,
      {
        x: MARGIN,
        width: CONTENT_W,
        size: META,
        lineH: LINE_H,
        padY: 3,
        fill: PANEL_BLUE,
        labelW: labelW(parties.map(([k]) => k)),
        parties,
      },
      fonts,
    );

  if (variant === 'air_airline') {
    partyRow([
      ['Shipper', shipper],
      ['Consignee', consignee],
    ]);
    partyRow([['To / Offer', toParty]]);
  } else if (variant === 'flow') {
    partyRow([['Offer to', toParty]]);
  } else {
    partyRow([['To', toParty]]);
  }

  const letter =
    (!data.entityBound && t(src.remarks)) ||
    defaultLetter(variant);
  drawParagraph(flow, `Dear Sir,\n${letter}`, {
    font,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 10,
    color: INK,
    gap: 6,
  });

  // Quote meta strip
  {
    flow.ensure(28);
    const page = flow.page;
    const top = flow.y;
    const boxH = 24;
    page.drawRectangle({
      x: MARGIN,
      y: top - boxH,
      width: CONTENT_W,
      height: boxH,
      color: FILL_GREY,
      borderColor: RULE,
      borderWidth: 0.5,
    });
    page.drawText(`Quotation No :  ${quoteNo || '-'}`, {
      x: MARGIN + 4,
      y: top - 10,
      size: META,
      font: bold,
      color: INK,
    });
    page.drawText(`Date :  ${t(src.invoiceDate) || '-'}`, {
      x: MARGIN + 4,
      y: top - 20,
      size: META,
      font,
      color: MUTED,
    });
    const validity = t(src.validUntil || src.dueDate) || '-';
    page.drawText(`Quotation Validity :  ${validity}`, {
      x: MARGIN + CONTENT_W * 0.48,
      y: top - 15,
      size: META,
      font: bold,
      color: ACCENT_BLUE,
    });
    flow.consume(boxH + 4);
  }

  const metaPairs: Array<[string, string]> = [];
  if (variant === 'fcl') {
    metaPairs.push(
      ['Origin', t(src.pol || src.portOfLoading)],
      ['Port of Loading', t(src.pol || src.portOfLoading)],
      ['Port of Discharge', t(src.pod || src.portOfDischarge)],
      ['Final Destination', t(src.placeOfDelivery || src.pod)],
      ['Movement Type', t(src.loadType) || 'FCL'],
      ['PP/CC', t(src.freightTermsNote || src.incoterm)],
      ['Transit Time', ''],
      ['Frequency', ''],
      ['Remarks', t(src.commodity)],
      ['Currency', currency],
    );
  } else if (variant === 'air' || variant === 'air_airline') {
    metaPairs.push(
      ['Origin', t(src.pol || src.portOfLoading)],
      ['Final Destination', t(src.pod || src.portOfDischarge)],
      ['Movement Type', t(src.loadType) || (variant === 'air_airline' ? 'CLEARANCE' : 'AIR')],
      ['PP/CC', t(src.freightTermsNote || src.incoterm)],
      ['Transit Time', ''],
      ['Frequency', ''],
    );
    if (variant === 'air_airline') {
      metaPairs.push(['Airline / Carrier', t(src.carrier || src.vesselFlight)]);
      metaPairs.push(['Flight / Voyage', t(src.vesselFlight)]);
    }
    metaPairs.push(
      ['Pkgs', t(src.pieces)],
      ['Gross Weight', t(src.grossWeight)],
      ['Volume', t(src.measurement)],
      ['Currency', currency],
    );
  } else {
    metaPairs.push(
      ['POL / Origin', t(src.pol || src.portOfLoading)],
      ['POD / Dest', t(src.pod || src.portOfDischarge)],
      ['Incoterm', t(src.incoterm)],
      ['Currency', currency],
      ['Job Ref.', t(src.jobNumber)],
      ['Carrier', t(src.carrier || src.vesselFlight)],
      ['Commodity', t(src.commodity)],
      ['Container', t(src.containerNo) || t(src.loadType)],
    );
  }

  drawFieldGrid(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      cols: variant === 'air_airline' ? 3 : 2,
      size: META,
      lineH: LINE_H,
      padY: 2.2,
      fill: FILL_GREY,
      labelRight: false,
    },
    metaPairs,
    fonts,
  );
  flow.consume(4);

  // Consignment strip (air variants)
  if (variant === 'air' || variant === 'air_airline') {
    flow.ensure(14);
    flow.page.drawText('Consignment Details', {
      x: MARGIN,
      y: flow.y - BODY,
      size: BODY,
      font: bold,
      color: NAVY,
    });
    flow.consume(12);
    const desc = t(src.commodity) ? `STC: ${t(src.commodity)}` : '';
    drawTable(
      flow,
      {
        x: MARGIN,
        widths: [CONTENT_W * 0.4, CONTENT_W * 0.12, CONTENT_W * 0.16, CONTENT_W * 0.16, CONTENT_W * 0.16],
        headerFill: PANEL_GREY,
        headerInk: INK,
        border: RULE,
        size: BODY,
        hdrSize: HDR,
        lineH: LINE_H,
        hdrLineH: 7.2,
        padX: 2,
        padY: 2.5,
        align: ['l', 'c', 'r', 'r', 'r'] as Align[],
      },
      ['Description', 'Pkgs', 'Volume', 'Net Weight', 'Gross Weight'],
      [
        {
          cells: [
            desc,
            t(src.pieces),
            t(src.measurement),
            t(src.netWeight),
            t(src.grossWeight),
          ],
        },
      ],
      fonts,
    );
    flow.consume(4);
  }

  // Container strip (FCL)
  if (variant === 'fcl') {
    flow.ensure(14);
    flow.page.drawText('Container Details', {
      x: MARGIN,
      y: flow.y - BODY,
      size: BODY,
      font: bold,
      color: NAVY,
    });
    flow.consume(12);
    drawTable(
      flow,
      {
        x: MARGIN,
        widths: [CONTENT_W * 0.28, CONTENT_W * 0.18, CONTENT_W * 0.18, CONTENT_W * 0.18, CONTENT_W * 0.18],
        headerFill: PANEL_GREY,
        headerInk: INK,
        border: RULE,
        size: BODY,
        hdrSize: HDR,
        lineH: LINE_H,
        hdrLineH: 7.2,
        padX: 2,
        padY: 2.5,
        align: ['l', 'c', 'l', 'r', 'r'] as Align[],
      },
      ['Container', 'No. of Containers', 'Type', 'Pkgs', 'Gross Weight'],
      [
        {
          cells: [
            t(src.containerNo),
            t(src.pieces) || '1',
            t(src.containerType) || t(src.loadType) || 'FCL',
            t(src.pieces),
            t(src.grossWeight),
          ],
        },
      ],
      fonts,
    );
    flow.consume(4);
  }

  // Charges
  {
    flow.ensure(14);
    flow.page.drawText('Charges', {
      x: MARGIN,
      y: flow.y - BODY,
      size: BODY,
      font: bold,
      color: NAVY,
    });
    flow.consume(12);

    const lines = src.lines?.length ? src.lines : [];
    let headers: string[];
    let shares: number[];
    let align: Align[];
    let rows: TableRow[];
    const headerFill =
      variant === 'air_airline' ? ORANGE : variant === 'flow' ? NAVY : CYAN;
    const headerInk = headerFill === CYAN || headerFill === ORANGE ? INK : WHITE;

    if (variant === 'flow') {
      headers = ['Description', 'Qty', 'Rate', 'Amount'];
      shares = [0.5, 0.15, 0.17, 0.18];
      align = ['l', 'r', 'r', 'r'];
      rows = lines.length
        ? lines.map((line) => ({
            cells: [
              t(line.description),
              t(line.qty),
              t(line.rate),
              t(line.amount),
            ],
          }))
        : [{ cells: ['', '', '', ''] }];
    } else {
      headers = ['Charge', 'Unit', 'Qty', 'Curr', 'Ex.Rate', 'Amount/Unit', 'Total Amount'];
      shares = [0.28, 0.1, 0.08, 0.08, 0.1, 0.16, 0.2];
      align = ['l', 'l', 'r', 'c', 'r', 'r', 'r'];
      rows = lines.length
        ? lines.map((line) => ({
            cells: [
              t(line.description),
              t(src.containerType) || t(src.loadType) || '',
              t(line.qty),
              t(line.currency) || currency,
              '',
              t(line.rate),
              t(line.amount),
            ],
          }))
        : [{ cells: ['', '', '', '', '', '', ''] }];
    }

    drawTable(
      flow,
      {
        x: MARGIN,
        widths: shares.map((s) => CONTENT_W * s),
        headerFill,
        headerInk,
        border: RULE,
        size: BODY,
        hdrSize: HDR,
        lineH: LINE_H,
        hdrLineH: 7.2,
        padX: 2,
        padY: 2.5,
        align,
      },
      headers,
      rows,
      fonts,
    );
    flow.consume(4);
  }

  // Total
  {
    const total = t(src.total);
    const boxW = 220;
    const boxX = MARGIN + CONTENT_W - boxW;
    const boxH = 22;
    flow.ensure(boxH + 4);
    const page = flow.page;
    const top = flow.y;
    page.drawRectangle({
      x: boxX,
      y: top - boxH,
      width: boxW,
      height: boxH,
      color: FILL_GREY,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    page.drawText('Total :', {
      x: boxX + 6,
      y: top - 14,
      size: BODY,
      font: bold,
      color: INK,
    });
    const display = total || '-';
    const tw = measure(bold, display, BODY);
    page.drawText(display, {
      x: boxX + boxW - 6 - tw,
      y: top - 14,
      size: BODY,
      font: bold,
      color: INK,
    });
    flow.consume(boxH + 6);
  }

  // Bank (flow)
  if (variant === 'flow') {
    drawParagraph(
      flow,
      `Bank settlement: Remit to ${org.company}. Full bank details available on request.`,
      {
        font,
        size: META,
        x: MARGIN,
        width: CONTENT_W,
        lineH: 9,
        color: MUTED,
        gap: 6,
      },
    );
  }

  // Terms
  {
    flow.ensure(14);
    flow.page.drawText('Terms & Conditions', {
      x: MARGIN,
      y: flow.y - BODY,
      size: BODY,
      font: bold,
      color: NAVY,
    });
    flow.consume(12);
    const terms =
      variant === 'air' || variant === 'air_airline'
        ? AIR_TERMS
        : variant === 'fcl'
          ? FCL_TERMS
          : FLOW_TERMS;
    for (const term of terms) {
      drawParagraph(flow, term, {
        font,
        size: META,
        x: MARGIN,
        width: CONTENT_W,
        lineH: 9,
        color: INK,
        gap: 2,
      });
    }
  }

  // Signature
  {
    flow.ensure(48);
    const page = flow.page;
    const top = flow.y;
    if (variant === 'flow') {
      const half = CONTENT_W / 2;
      const boxH = 44;
      page.drawRectangle({
        x: MARGIN,
        y: top - boxH,
        width: half,
        height: boxH,
        borderColor: RULE,
        borderWidth: 0.55,
      });
      page.drawRectangle({
        x: MARGIN + half,
        y: top - boxH,
        width: half,
        height: boxH,
        borderColor: RULE,
        borderWidth: 0.55,
      });
      page.drawText('Sales consultant', {
        x: MARGIN + 4,
        y: top - LABEL - 2,
        size: LABEL,
        font: bold,
        color: NAVY,
      });
      page.drawText('Customer acceptance', {
        x: MARGIN + half + 4,
        y: top - LABEL - 2,
        size: LABEL,
        font: bold,
        color: NAVY,
      });
      flow.consume(boxH + 2);
    } else {
      page.drawText('Thanks & Regards', {
        x: MARGIN,
        y: top - BODY,
        size: BODY,
        font: bold,
        color: INK,
      });
      page.drawText('Sales Team', {
        x: MARGIN,
        y: top - BODY - 12,
        size: BODY,
        font,
        color: MUTED,
      });
      flow.consume(36);
    }
  }

  const total = flow.pages.length;
  flow.pages.forEach((page, i) => {
    drawBarFooter(
      page,
      fonts,
      { x: MARGIN, width: CONTENT_W, y: FOOTER_Y, h: FOOTER_H },
      {
        left: `User : ${printedBy}`,
        mid: `Printed Date : ${printedDate}`,
        right: `Powered by KingFisher Wings   Page ${i + 1} of ${total}`,
      },
    );
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
