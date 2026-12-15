import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getArrivalNoticeFormatUiLayout } from '../data/arrivalNoticeFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  CYAN,
  INK,
  NAVY,
  NAVY_DEEP,
  PdfFlow,
  WHITE,
  cleanLines,
  drawBarFooter,
  drawFieldGrid,
  drawLetterhead,
  drawPartyRow,
  drawTable,
  drawTitleBand,
  formatPrintedDate,
  measure,
  normKey,
  resolveOrgBlock,
  scrubFresa,
  wrapLines,
  type Align,
  type Fonts,
  type OrgBlock,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const FG_ARRIVAL_INFORMATION_CODE = 'FG_ARRIVAL_INFORMATION';
export const FG_ARRIVAL_INFORMATION_RPM_REF_871_CODE = 'FG_ARRIVAL_INFORMATION_RPM_REF_871';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 28;
const INSET = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 18;
const FLOOR = FOOTER_Y + FOOTER_H + 10;
const BODY = 7;
const META = 7.5;
const LINE_H = 9.5;

const DEFAULT_HEADERS = [
  'Container',
  'Size',
  'No. of Pkgs',
  'Description of Goods',
  'Chargeable Unit',
  'Net Weight',
  'Gross Weight',
  'Volume',
] as const;

const COL_SHARES = [0.12, 0.08, 0.12, 0.28, 0.1, 0.1, 0.11, 0.09] as const;

export function isFgArrivalInformationCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  return (
    needle === FG_ARRIVAL_INFORMATION_CODE || needle === FG_ARRIVAL_INFORMATION_RPM_REF_871_CODE
  );
}

type DemoGrid = Array<{ k: string; v: string }>;

function demoValue(grid: DemoGrid | undefined, nk: string): string {
  for (const row of grid || []) if (normKey(row.k) === nk) return scrubFresa(row.v);
  return '';
}

function partyText(
  live: string[] | undefined,
  demoLines: string[] | undefined,
  entityBound: boolean,
): string {
  if (live?.length) return cleanLines(live).join('\n');
  if (entityBound) return '';
  return cleanLines(demoLines).filter((l) => !/fresa/i.test(l)).join('\n');
}

function agentText(org: OrgBlock, demoLines: string[] | undefined, entityBound: boolean): string {
  const fromOrg = cleanLines([
    org.company,
    ...org.address.split(/\r?\n/),
    org.phone ? `PHONE: ${org.phone}` : '',
    org.email ? `EMAIL: ${org.email}` : '',
  ]).join('\n');
  if (fromOrg) return fromOrg;
  if (entityBound) return '';
  return cleanLines(demoLines).filter((l) => !/fresa/i.test(l)).join('\n');
}

function vesselVoyage(data: InvoiceFormatPdfData): string {
  const vessel = safePdfText(data.vesselFlight || '', '').trim();
  const voyage = safePdfText(data.voyageNo || '', '').trim();
  if (vessel && voyage && !vessel.includes(voyage)) return `${vessel} / ${voyage}`;
  return vessel || voyage;
}

function ppcc(data: InvoiceFormatPdfData): string {
  const note = safePdfText(data.freightTermsNote || '', '').trim();
  if (/prepaid/i.test(note)) return 'PREPAID';
  if (/collect/i.test(note)) return 'COLLECT';
  return note;
}

function liveValue(nk: string, data: InvoiceFormatPdfData): string {
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const pol = t(data.pol || data.portOfLoading);
  const pod = t(data.pod || data.portOfDischarge);
  switch (nk) {
    case 'jobno':
    case 'jobno.':
      return t(data.jobNumber);
    case 'bookingno':
    case 'bookingno.':
    case 'shipmentno':
    case 'shipmentno.':
      return t(data.bookingNo || data.shipmentNumber);
    case 'hblno':
    case 'hblno.':
      return t(data.hblNo || data.hawbNo);
    case 'mblno':
    case 'mblno.':
      return t(data.mawbNo);
    case 'placeofreceipt':
      return t(data.placeOfReceipt);
    case 'placeofdelivery':
      return t(data.placeOfDelivery) || pod;
    case 'portofloading':
      return pol;
    case 'portofdischarge':
      return pod;
    case 'etd':
      return t(data.etd);
    case 'eta':
      return t(data.eta);
    case 'vessel/voyage':
      return vesselVoyage(data);
    case 'movementtype':
      return t(data.loadType);
    case 'pp/cc':
    case 'ppcc':
      return ppcc(data);
    default:
      return '';
  }
}

function padRow(cells: string[], n: number): string[] {
  const out = cells.slice(0, n).map((c) => safePdfText(c || '', '').trim());
  while (out.length < n) out.push('');
  return out;
}

function buildCargoRows(data: InvoiceFormatPdfData, demo: InvoiceFormatUiDemo | undefined): string[][] {
  if (data.tableRows?.length) return data.tableRows.map((r) => padRow(r, 8));
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const container = t(data.containerNo);
  const type = t(data.containerType);
  const pcs = t(data.pieces);
  const desc = t(data.commodity);
  const vol = t(data.measurement);
  const net = t(data.netWeight);
  const gross = t(data.grossWeight);
  if (container || type || pcs || desc || vol || net || gross) {
    return [[container, type, pcs, desc, vol, net, gross, vol]];
  }
  if (!data.entityBound && demo?.tableRows?.length) {
    return demo.tableRows.map((r) => padRow(r.map((c) => scrubFresa(String(c))), 8));
  }
  return [padRow([], 8)];
}

function buildPairs(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): Array<[string, string]> {
  const grid = (demo?.fieldGrid as DemoGrid | undefined) || [];
  const labels =
    grid.length > 0
      ? grid.map((r) => r.k)
      : [
          'Job No.',
          'Booking No.',
          'HBL No.',
          'MBL No.',
          'Place of Receipt',
          'Place of Delivery',
          'Port of Loading',
          'Port of Discharge',
          'ETD',
          'ETA',
          'Vessel / Voyage',
          'Movement Type',
          'PP / CC',
        ];
  return labels.map((k) => {
    const nk = normKey(k);
    const live = liveValue(nk, data);
    if (live) return [k, live];
    if (data.entityBound) return [k, ''];
    return [k, demoValue(grid, nk)];
  });
}

/**
 * FG Arrival Information — portrait A4 matching rpm_ref_871 / FG JSON:
 * org letterhead, solid navy `ARRIVAL INFORMATION` band, Shipper|Consignee /
 * Notify Party|Agent (growing), 2-col meta (Job/Booking/HBL/MBL/ports…),
 * 8-col cargo table with wrapping Description of Goods, KingFisher footer.
 * Catalogue-hidden RPM 871 alias also matches.
 */
export async function generateFgArrivalInformationPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFgArrivalInformationCode(code)) return null;

  const layout = getArrivalNoticeFormatUiLayout(FG_ARRIVAL_INFORMATION_CODE);
  const demo = layout?.demo;
  const entityBound = Boolean(data.entityBound);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const pairs = buildPairs(data, demo);
  const cargoRows = buildCargoRows(data, demo);
  const headers =
    (demo?.tableHeaders as string[] | undefined)?.length === 8
      ? (demo!.tableHeaders as string[])
      : [...DEFAULT_HEADERS];

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: 42,
    allowProductFallback: true,
  });

  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page: PDFPage) => {
      const top = PAGE_H - INSET - 12;
      if (org.company) {
        const name = wrapLines(bold, org.company.toUpperCase(), 9, CONTENT_W * 0.5)[0] || '';
        page.drawText(name, { x: MARGIN, y: top - 9, size: 9, font: bold, color: NAVY });
      }
      const cont = 'ARRIVAL INFORMATION (continued)';
      page.drawText(cont, {
        x: PAGE_W - MARGIN - measure(bold, cont, 8),
        y: top - 9,
        size: 8,
        font: bold,
        color: INK,
      });
      page.drawLine({
        start: { x: MARGIN, y: top - 16 },
        end: { x: PAGE_W - MARGIN, y: top - 16 },
        thickness: 0.7,
        color: CYAN,
      });
      return top - 24;
    },
  });

  flow.begin((page) =>
    drawLetterhead(page, logo, org, fonts, {
      pageW: PAGE_W,
      margin: MARGIN,
      top: PAGE_H - INSET - 10,
      logoMaxW: 100,
      logoMaxH: 42,
    }),
  );

  drawTitleBand(flow, {
    x: MARGIN,
    width: CONTENT_W,
    text: 'ARRIVAL INFORMATION',
    fill: NAVY_DEEP,
    ink: WHITE,
    size: 11,
    bold,
    gapAfter: 4,
  });

  const shipper = partyText(data.shipperLines, demo?.partyLeft?.lines, entityBound);
  const consignee = partyText(data.consigneeLines, demo?.partyMid?.lines, entityBound);
  const notify = partyText(data.notifyLines, demo?.partyNotify?.lines, entityBound);
  const agent = agentText(org, demo?.partyThird?.lines, entityBound);
  const labelW =
    Math.max(
      ...['Shipper', 'Consignee', 'Notify Party', 'Agent'].map((l) => measure(bold, `${l} :`, META)),
    ) + 2;

  const partyRow = (parties: Array<[string, string]>) =>
    drawPartyRow(
      flow,
      {
        x: MARGIN,
        width: CONTENT_W,
        size: META,
        lineH: LINE_H,
        padY: 3,
        labelW,
        parties,
      },
      fonts,
    );

  partyRow([
    ['Shipper', shipper],
    ['Consignee', consignee],
  ]);
  partyRow([
    ['Notify Party', notify],
    ['Agent', agent],
  ]);
  flow.consume(4);

  drawFieldGrid(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      cols: 2,
      size: META,
      lineH: LINE_H,
      padY: 2.2,
      labelRight: true,
    },
    pairs,
    fonts,
  );
  flow.consume(8);

  const widths = COL_SHARES.map((s) => CONTENT_W * s);
  const rows: TableRow[] = cargoRows.map((cells) => ({ cells }));
  drawTable(
    flow,
    {
      x: MARGIN,
      widths,
      headerFill: NAVY_DEEP,
      headerInk: WHITE,
      border: NAVY_DEEP,
      size: BODY,
      hdrSize: 6.5,
      lineH: 8.8,
      hdrLineH: 8,
      padX: 2.5,
      padY: 3,
      align: ['l', 'l', 'l', 'l', 'r', 'r', 'r', 'r'] as Align[],
    },
    headers,
    rows,
    fonts,
  );

  const total = flow.pages.length;
  flow.pages.forEach((page, i) => {
    drawBarFooter(
      page,
      fonts,
      { x: MARGIN, width: CONTENT_W, y: FOOTER_Y, h: FOOTER_H },
      {
        left: `Printed By : ${printedBy}`,
        mid: `Printed Date : ${printedDate}`,
        right: `Powered by KingFisher Wings   Page ${i + 1} of ${total}`,
      },
    );
  });

  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
