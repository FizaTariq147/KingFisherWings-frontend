import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getArrivalNoticeFormatUiLayout } from '../data/arrivalNoticeFormatUiLayouts';
import {
  CYAN,
  FILL_GREY,
  INK,
  MUTED,
  NAVY,
  NAVY_DEEP,
  PANEL_BLUE,
  PdfFlow,
  WHITE,
  cleanLines,
  drawBarFooter,
  drawFieldGrid,
  drawLetterhead,
  drawParagraph,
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
  type OrgBlock,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const ARRIVAL_CONFIRMATION_FORMAT_1_CODE = 'ARRIVAL_CONFIRMATION_FORMAT_1';
export const ARRIVAL_CONFIRMATION_CODE = 'ARRIVAL_CONFIRMATION';
export const ARRIVAL_INFORMATION_CODE = 'ARRIVAL_INFORMATION';

export type ArrivalConfirmationFamilyVariant = 'format1' | 'report' | 'information';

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

const LAYOUT_SOURCE: Record<ArrivalConfirmationFamilyVariant, string> = {
  format1: ARRIVAL_CONFIRMATION_FORMAT_1_CODE,
  report: ARRIVAL_CONFIRMATION_CODE,
  information: ARRIVAL_INFORMATION_CODE,
};

/**
 * Matches only the three catalogue codes (and their catalogue-hidden RPM pin
 * aliases). `FG_ARRIVAL_INFORMATION*` and other arrival notices are NOT matched.
 */
export function resolveArrivalConfirmationFamilyVariant(
  code: string,
): ArrivalConfirmationFamilyVariant | null {
  const needle = code.trim().toUpperCase();
  if (!needle) return null;
  if (
    needle === ARRIVAL_CONFIRMATION_FORMAT_1_CODE ||
    needle === 'ARRIVAL_CONFIRMATION_FORMAT1' ||
    needle === 'ARRIVAL_CONFIRMATION_RPM_REF_152'
  ) {
    return 'format1';
  }
  if (needle === ARRIVAL_CONFIRMATION_CODE || needle === 'ARRIVAL_CONFIRMATION_FORMAT1_RPM_REF_732') {
    return 'report';
  }
  if (needle === ARRIVAL_INFORMATION_CODE || needle === 'ARRIVAL_INFORMATION_RPM_REF_839') {
    return 'information';
  }
  return null;
}

export function isArrivalConfirmationFamilyCode(code: string): boolean {
  return resolveArrivalConfirmationFamilyVariant(code) !== null;
}

type DemoGrid = Array<{ k: string; v: string }>;

function demoValue(demoGrid: DemoGrid | undefined, nk: string): string {
  for (const row of demoGrid || []) {
    if (normKey(row.k) === nk) return scrubFresa(row.v);
  }
  return '';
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

function liveFieldValue(nk: string, data: InvoiceFormatPdfData, containers: string[][]): string {
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const pol = t(data.pol || data.portOfLoading);
  const pod = t(data.pod || data.portOfDischarge);
  const first = containers[0];
  const typeList = Array.from(new Set(containers.map((r) => t(r[1])).filter(Boolean)));
  switch (nk) {
    case 'mblno':
      return t(data.mawbNo);
    case 'hblno':
      return t(data.hblNo || data.hawbNo);
    case 'etd':
      return t(data.etd);
    case 'eta':
      return t(data.eta);
    case 'container':
      return [t(first?.[0] || data.containerNo), t(first?.[1] || data.containerType)]
        .filter(Boolean)
        .join(' ');
    case 'no&sizeofcontainers': {
      const n = containers.length || (t(data.containerNo) ? 1 : 0);
      const type = typeList.join(', ') || t(data.containerType);
      return n && type ? `${n} x ${type}` : '';
    }
    case 'vessel/voyage':
      return vesselVoyage(data);
    case 'shipmentno':
      return t(data.shipmentNumber);
    case 'jobno':
      return t(data.jobNumber);
    case 'placeofreceipt':
      return t(data.placeOfReceipt);
    case 'portofreceipt':
      return pol;
    case 'portofloading':
      return pol;
    case 'portofdischarge':
      return pod;
    case 'portoffinaldestination':
      return pod || t(data.placeOfDelivery);
    case 'placeofdelivery':
      return t(data.placeOfDelivery) || pod;
    case 'carrier':
      return t(data.carrier);
    case 'movementtype':
      return t(data.loadType);
    case 'pp/cc':
      return ppcc(data);
    case 'incoterms':
      return t(data.incoterm);
    case 'igmno/date':
      return t(data.igmNo);
    default:
      return '';
  }
}

function padRow(cells: string[], n: number): string[] {
  const out = cells.slice(0, n).map((c) => safePdfText(c || '', '').trim());
  while (out.length < n) out.push('');
  return out;
}

function buildCargoRows(
  variant: ArrivalConfirmationFamilyVariant,
  data: InvoiceFormatPdfData,
  demoRows: string[][] | undefined,
): string[][] {
  const n = 8;
  if (data.tableRows?.length) return data.tableRows.map((r) => padRow(r, n));
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const container = t(data.containerNo);
  const type = t(data.containerType);
  const desc = t(data.commodity);
  const pcs = t(data.pieces);
  const gross = t(data.grossWeight);
  const vol = t(data.measurement);
  const net = t(data.netWeight);
  const any = container || type || desc || pcs || gross || vol || net;
  if (any) {
    return variant === 'information'
      ? [[container, type, pcs, desc, vol, net, gross, vol]]
      : [[container, type, '', desc, pcs, gross, vol, '']];
  }
  if (!data.entityBound && demoRows?.length) {
    return demoRows.map((r) => padRow(r.map((c) => scrubFresa(c)), n));
  }
  return [padRow([], n)];
}

function partyText(
  live: string[] | undefined,
  demoLines: string[] | undefined,
  entityBound: boolean | undefined,
): string {
  const l = cleanLines(live);
  if (l.length) return l.join('\n');
  if (entityBound) return '';
  return cleanLines(demoLines)
    .filter((line) => !/fresa/i.test(line))
    .join('\n');
}

function agentText(org: OrgBlock, demoLines: string[] | undefined, entityBound?: boolean): string {
  const lines = [
    org.company,
    org.address,
    org.phone ? `PHONE: ${org.phone}` : '',
    org.email ? `EMAIL: ${org.email}` : '',
  ].filter(Boolean);
  if (lines.length) return lines.join('\n');
  if (entityBound) return '';
  return cleanLines(demoLines).filter((l) => !/fresa/i.test(l)).join('\n');
}

function bankText(data: InvoiceFormatPdfData, demoLines: string[] | undefined): string[] {
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const live = [
    data.bankAccountName ? `ACCOUNT NAME: ${t(data.bankAccountName)}` : '',
    data.bankName ? `BANK NAME - ${t(data.bankName)}` : '',
    data.bankAccountNumber ? `A/C NO - ${t(data.bankAccountNumber)}` : '',
    data.bankAddress ? `BRANCH - ${t(data.bankAddress)}` : '',
    data.bankSwift ? `SWIFT CODE - ${t(data.bankSwift)}` : '',
    data.bankIban ? `IBAN: ${t(data.bankIban)}` : '',
  ].filter(Boolean);
  if (live.length) return live;
  if (data.entityBound) return [];
  return cleanLines(demoLines).filter((l) => !/fresa/i.test(l));
}

function letterText(data: InvoiceFormatPdfData, demoBody: string | undefined, dest: string): string {
  if (data.entityBound || dest) {
    return [
      'Dear Sir,',
      `We are pleased to announce the arrival of your shipment${dest ? ` in ${dest}` : ''} on transit clearance formalities, surrender progress and we will revert with dispatch details soon.`,
    ].join('\n');
  }
  return scrubFresa(demoBody) ? String(demoBody) : '';
}

/**
 * Arrival Confirmation family (Format-1 letter, Report Format with parties +
 * 8-col cargo, Arrival Information with 2×2 parties + terms/bank). Org
 * letterhead, growing wrap cells, whole-row page breaks, KingFisher footer.
 */
export async function generateArrivalConfirmationFamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const variant = resolveArrivalConfirmationFamilyVariant(code);
  if (!variant) return null;

  const layout = getArrivalNoticeFormatUiLayout(LAYOUT_SOURCE[variant]);
  const demo = layout?.demo;
  const demoGrid = demo?.fieldGrid as DemoGrid | undefined;
  const entityBound = Boolean(data.entityBound);

  const org = await resolveOrgBlock(data, options);
  const printedBy = safePdfText(data.printedBy || '', '');
  const printedDate = formatPrintedDate(data);

  const cargoRows = variant === 'format1' ? [] : buildCargoRows(variant, data, demo?.tableRows);
  const containerRows = cargoRows.filter((r) => r[0]);

  const gridKeys = (demoGrid || []).map((r) => r.k);
  const pairs: Array<[string, string]> = gridKeys.map((k) => {
    const nk = normKey(k);
    const live = liveFieldValue(nk, data, containerRows);
    const value = live || (entityBound ? '' : demoValue(demoGrid, nk));
    return [k, value];
  });
  const lookup = (nk: string) => pairs.find(([k]) => normKey(k) === nk)?.[1] || '';

  const hblFull = lookup('hblno');
  const hblTitleNo = hblFull.split('/')[0]?.trim() || '';
  const title =
    variant === 'information'
      ? 'ARRIVAL INFORMATION'
      : `ARRIVAL CONFIRMATION${hblTitleNo ? ` / BL NO - ${hblTitleNo}` : ''}`;

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts = { font, bold };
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
      const cont = `${title} (continued)`;
      const contLines = wrapLines(bold, cont, 8, CONTENT_W * 0.5);
      contLines.forEach((line, i) => {
        page.drawText(line, {
          x: PAGE_W - MARGIN - measure(bold, line, 8),
          y: top - 9 - i * 10,
          size: 8,
          font: bold,
          color: INK,
        });
      });
      const bottom = top - 9 - Math.max(1, contLines.length) * 10 - 4;
      page.drawLine({
        start: { x: MARGIN, y: bottom },
        end: { x: PAGE_W - MARGIN, y: bottom },
        thickness: 0.7,
        color: CYAN,
      });
      return bottom - 8;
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

  const solid = variant === 'information';
  const titleBand = () =>
    drawTitleBand(flow, {
      x: MARGIN,
      width: CONTENT_W,
      text: title,
      fill: solid ? NAVY_DEEP : CYAN,
      ink: solid ? WHITE : INK,
      border: solid ? undefined : INK,
      size: 11,
      bold,
    });

  const shipper = partyText(data.shipperLines, demo?.partyLeft?.lines, entityBound);
  const consignee = partyText(data.consigneeLines, demo?.partyMid?.lines, entityBound);
  const notify = partyText(data.notifyLines, demo?.partyNotify?.lines, entityBound);

  const partyLabelW = (labels: string[]) =>
    Math.max(...labels.map((l) => measure(bold, `${l} :`, META))) + 2;

  if (variant === 'report') {
    drawPartyRow(
      flow,
      {
        x: MARGIN,
        width: CONTENT_W,
        size: META,
        lineH: 9.5,
        padY: 3,
        labelW: partyLabelW(['Shipper', 'Consignee']),
        parties: [
          ['Shipper', shipper],
          ['Consignee', consignee],
        ],
      },
      fonts,
    );
    flow.consume(4);
  }

  titleBand();

  if (variant === 'information') {
    const labelW = partyLabelW(['Shipper', 'Consignee', 'Notify Party', 'Agent']);
    drawPartyRow(
      flow,
      {
        x: MARGIN,
        width: CONTENT_W,
        size: META,
        lineH: 9.5,
        padY: 3,
        labelW,
        parties: [
          ['Shipper', shipper],
          ['Consignee', consignee],
        ],
      },
      fonts,
    );
    drawPartyRow(
      flow,
      {
        x: MARGIN,
        width: CONTENT_W,
        size: META,
        lineH: 9.5,
        padY: 3,
        labelW,
        parties: [
          ['Notify Party', notify],
          ['Agent', agentText(org, demo?.partyThird?.lines, entityBound)],
        ],
      },
      fonts,
    );
    flow.consume(4);
  }

  drawFieldGrid(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      cols: 2,
      size: META,
      lineH: 9.6,
      padY: 2.2,
      fill: solid ? undefined : PANEL_BLUE,
      labelRight: true,
    },
    pairs,
    fonts,
  );
  flow.consume(8);

  if (variant === 'format1') {
    const dest = lookup('placeofdelivery') || lookup('portofdischarge');
    const letter = letterText(data, demo?.letterBody, dest);
    for (const para of letter.split('\n')) {
      drawParagraph(flow, para, { font, size: 8, x: MARGIN + 2, width: CONTENT_W - 4, lineH: 11, gap: 3 });
    }
  } else {
    const headers =
      (demo?.tableHeaders as string[] | undefined)?.length === 8
        ? (demo!.tableHeaders as string[])
        : variant === 'information'
          ? [
              'Container',
              'Type',
              'No. of Pkgs',
              'Goods Description',
              'Chargeable Unit',
              'Net Weight',
              'Gross Weight',
              'Volume',
            ]
          : ['Container', 'Type', 'CFS Point', 'Description', 'No of Pcs', 'Gross Weight', 'Volume', 'Remarks'];
    const shares =
      variant === 'information'
        ? [0.13, 0.07, 0.12, 0.3, 0.09, 0.1, 0.1, 0.09]
        : [0.14, 0.07, 0.08, 0.31, 0.08, 0.11, 0.09, 0.12];
    const widths = shares.map((s) => CONTENT_W * s);
    const align: Align[] =
      variant === 'information'
        ? ['l', 'l', 'l', 'l', 'r', 'r', 'r', 'r']
        : ['l', 'l', 'l', 'l', 'r', 'r', 'r', 'l'];
    const border = solid ? NAVY_DEEP : NAVY;
    const rows: TableRow[] = cargoRows.map((cells) => ({ cells }));
    drawTable(
      flow,
      {
        x: MARGIN,
        widths,
        headerFill: solid ? NAVY_DEEP : FILL_GREY,
        headerInk: solid ? WHITE : INK,
        border,
        size: BODY,
        hdrSize: 6.8,
        lineH: 8.8,
        hdrLineH: 8,
        padX: 3,
        padY: 3,
        align,
      },
      headers,
      rows,
      fonts,
    );
    flow.consume(6);

    if (variant === 'information') {
      const count = containerRows.length || (data.containerNo ? 1 : 0);
      const types = Array.from(
        new Set(containerRows.map((r) => r[1]).filter(Boolean)),
      ).join(', ') || safePdfText(data.containerType || '', '');
      if (count || types || !entityBound) {
        drawTable(
          flow,
          {
            x: MARGIN,
            widths: [90, 130],
            headerFill: undefined,
            headerInk: INK,
            border,
            size: BODY,
            hdrSize: 6.8,
            lineH: 8.8,
            hdrLineH: 8,
            padX: 3,
            padY: 2.5,
            align: ['l', 'l'],
          },
          ['No. of Container', 'Type'],
          [{ cells: [count ? String(count) : '', types] }],
          fonts,
        );
        flow.consume(6);
      }
    }

    const remarks = safePdfText(data.remarks || '', '').trim();
    if (remarks || !entityBound) {
      flow.ensure(14);
      flow.page.drawText('Remarks :', { x: MARGIN, y: flow.y - META, size: META, font: bold, color: INK });
      const rx = MARGIN + measure(bold, 'Remarks :', META) + 4;
      const lines = wrapLines(font, remarks, META, CONTENT_W - (rx - MARGIN));
      if (!lines.length) flow.consume(12);
      lines.forEach((line, i) => {
        if (i > 0) flow.ensure(11);
        flow.page.drawText(line, { x: rx, y: flow.y - META, size: META, font, color: INK });
        flow.consume(11);
      });
      flow.consume(4);
    }

    if (variant === 'information') {
      const terms = entityBound
        ? []
        : cleanLines(demo?.termsLines as string[] | undefined).filter((l) => !/fresa/i.test(l));
      const bank = bankText(data, demo?.bankLines as string[] | undefined);
      if (terms.length) {
        flow.ensure(30);
        flow.page.drawText('Terms & Conditions', { x: MARGIN, y: flow.y - 8, size: 8, font: bold, color: INK });
        flow.consume(14);
        for (const term of terms) {
          drawParagraph(flow, term, { font, size: BODY, x: MARGIN, width: CONTENT_W, lineH: 9, color: INK, gap: 3 });
        }
        flow.consume(4);
      }
      if (bank.length) {
        flow.ensure(Math.min(60, bank.length * 9 + 12));
        for (const line of bank) {
          drawParagraph(flow, line, { font: bold, size: BODY, x: MARGIN, width: CONTENT_W, lineH: 9, color: INK });
        }
        if (org.company) {
          flow.consume(4);
          drawParagraph(flow, `For ${org.company.toUpperCase()}`, {
            font: bold,
            size: BODY,
            x: MARGIN,
            width: CONTENT_W,
            lineH: 10,
            color: MUTED,
          });
        }
      }
    }
  }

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
