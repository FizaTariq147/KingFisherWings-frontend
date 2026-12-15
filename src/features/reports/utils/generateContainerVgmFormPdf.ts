import { PDFDocument, StandardFonts } from 'pdf-lib';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  FILL_GREY,
  INK,
  WHITE,
  PdfFlow,
  cleanLines,
  drawTable,
  drawTitleBand,
  formatNum,
  normKey,
  parseNum,
  scrubFresa,
  wrapLines,
  type Fonts,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const CONTAINER_VGM_FORM_CODE = 'CONTAINER_VGM_FORM_REPORT_FORMAT';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 36;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FLOOR = 48;
const TITLE = 'INFORMATION ABOUT VERIFIED GROSS MASS OF CONTAINER';

const HEADERS = ['Sr.No', 'Details of Information', 'Particulars'];
const SHARES = [0.08, 0.5, 0.42];

/** Rows 1*–16, labels copied from the Fresa pin text. */
const ROW_LABELS: Array<[string, string]> = [
  ['1*', 'Booking No'],
  ['2*', 'Name of the Shipper'],
  ['3*', 'Shipper Registration / License No (IEC No / CIN No)'],
  ['4*', 'Name & Designation of the Official of the Shipper authorized to Sign document'],
  ['5*', '24 x 7 Contact details of Authorized official of Shipper'],
  ['6*', 'Container No'],
  ['7*', 'Container Size (TEU/FUE/Others)'],
  ['8*', 'Maximum permissible weight of container as per the CSC Plate'],
  ['9*', 'Weighbridge registration no & address of weighbridge'],
  ['10*', 'Weighing Method (Method-1 /Method-2)'],
  ['11*', 'Verified Gross Mass of the Container'],
  ['12*', 'Unit Of Measure (KG / MT / LBS)'],
  ['13*', 'Date & Time of Weighing'],
  ['14*', 'Weighing Slip No.'],
  ['15', 'Type (Normal / Reefer / Hazardous / Others)'],
  ['16', 'If Hazardous, UN No, IMDG Class'],
];

export function isContainerVgmFormCode(code: string): boolean {
  return code.trim().toUpperCase() === CONTAINER_VGM_FORM_CODE;
}

type DemoGrid = Array<{ k: string; v: string }>;

function demoValue(grid: DemoGrid | undefined, nk: string): string {
  for (const row of grid || []) if (normKey(row.k) === nk) return scrubFresa(row.v);
  return '';
}

function withDemo(data: InvoiceFormatPdfData, demo: InvoiceFormatUiDemo | undefined): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const grid = demo.fieldGrid as DemoGrid | undefined;
  const row = demo.tableRows?.[0] || [];
  const hasContainer = Boolean(data.tableRows?.length || data.containerNo);
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  return {
    ...data,
    shipperLines: data.shipperLines?.length ? data.shipperLines : demoLines(demo.partyLeft?.lines),
    bookingNo: data.bookingNo || data.shipmentNumber || demoValue(grid, 'job/shipment'),
    containerNo: data.containerNo || (hasContainer ? '' : scrubFresa(row[0])),
    containerType: data.containerType || (hasContainer ? '' : scrubFresa(row[1])),
    grossWeight: data.grossWeight || demoValue(grid, 'grossweight'),
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate),
  };
}

type VgmContainer = { container: string; type: string; weight: string };

function containerList(src: InvoiceFormatPdfData): VgmContainer[] {
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const headers = (src.tableHeaders || []).map((h) => String(h || ''));
  const idx = (re: RegExp) => headers.findIndex((h) => re.test(h));
  const iCtr = idx(/container/i);
  if (src.tableRows && src.tableRows.length > 0 && iCtr >= 0) {
    const iType = idx(/type|size/i);
    const iWt = idx(/weight|wt/i);
    const list = src.tableRows
      .map((r) => ({
        container: t(r[iCtr]),
        type: iType >= 0 ? t(r[iType]) : '',
        weight: iWt >= 0 ? t(r[iWt]) : '',
      }))
      .filter((c) => c.container || c.type || c.weight);
    if (list.length) return list;
  }
  return [{ container: t(src.containerNo), type: t(src.containerType), weight: '' }];
}

function weightUnit(raw: string): string {
  if (/\bmt\b|\btons?\b/i.test(raw)) return 'MT';
  if (/\blbs?\b/i.test(raw)) return 'LBS';
  if (/\bkgs?\b|\bk\b/i.test(raw)) return 'KGS';
  return '';
}

/**
 * Container VGM Form — portrait A4, no company branding (a regulatory form):
 * boxed title, Sr.No | Details | Particulars table rows 1*–16 (rows grow, VGM
 * breakdown wraps in its cell), mandatory note, signature & seal block.
 * One form is produced per container.
 */
export async function generateContainerVgmFormPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
): Promise<Blob | null> {
  if (!isContainerVgmFormCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(CONTAINER_VGM_FORM_CODE);
  const src = withDemo(data, layout?.demo);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const demoMode = !data.entityBound;

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };

  let newForm = false;
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: 0,
    floor: FLOOR,
    continuationHeader: (page) => {
      const top = PAGE_H - 40;
      if (newForm) return top;
      const lines = wrapLines(bold, `${TITLE} (continued)`, 8, CONTENT_W);
      lines.forEach((line, li) => {
        page.drawText(line, { x: MARGIN, y: top - 8 - li * 10, size: 8, font: bold, color: INK });
      });
      return top - lines.length * 10 - 8;
    },
  });
  flow.begin(() => PAGE_H - 40);

  const containers = containerList(src);
  const bookingNo = t(src.bookingNo || src.shipmentNumber);
  const shipper = cleanLines(src.shipperLines).join('\n');
  const signDate = t(src.invoiceDate);

  containers.forEach((entry, ci) => {
    if (ci > 0) {
      newForm = true;
      flow.breakPage();
      newForm = false;
    }

    const weightRaw = entry.weight || t(src.grossWeight || src.netWeight);
    const cargoWt = parseNum(weightRaw) ? formatNum(parseNum(weightRaw), 3) : weightRaw;
    const unit = weightUnit(weightRaw);
    const vgmLines = [`CARGO WT: ${cargoWt}`.trimEnd(), 'CONTAINER TARE WT:', 'VGM WEIGHT:'].join('\n');

    const particulars: string[] = [
      bookingNo,
      shipper,
      '',
      '',
      '',
      entry.container,
      entry.type,
      '',
      '',
      '',
      vgmLines,
      unit,
      '',
      '',
      demoMode ? 'NORMAL' : '',
      demoMode ? 'NO' : '',
    ];

    drawTitleBand(flow, {
      x: MARGIN,
      width: CONTENT_W,
      text: TITLE,
      fill: WHITE,
      ink: INK,
      border: INK,
      size: 11,
      bold,
      gapAfter: 0,
    });

    const rows: TableRow[] = ROW_LABELS.map(([sr, label], i) => ({
      cells: [sr, label, particulars[i] ?? ''],
    }));
    drawTable(
      flow,
      {
        x: MARGIN,
        widths: SHARES.map((s) => CONTENT_W * s),
        headerFill: FILL_GREY,
        headerInk: INK,
        border: INK,
        size: 7.5,
        hdrSize: 8,
        lineH: 10,
        hdrLineH: 10,
        padX: 4,
        padY: 4.5,
        align: ['c', 'l', 'l'],
      },
      HEADERS,
      rows,
      fonts,
    );

    flow.consume(4);
    flow.ensure(120);
    flow.page.drawText('*Mandatory Fields', { x: MARGIN, y: flow.y - 7, size: 7, font, color: INK });
    flow.consume(26);

    // Signature & seal block (right half). Lines wrap inside the block.
    const blockW = 270;
    const blockX = PAGE_W - MARGIN - blockW;
    for (const line of wrapLines(font, 'Signature & Seal of Authorised person of shipper', 8, blockW)) {
      flow.page.drawText(line, { x: blockX, y: flow.y - 8, size: 8, font, color: INK });
      flow.consume(11);
    }
    flow.consume(46);
    flow.ensure(30);
    flow.page.drawText('AUTH. SIGNATORY', { x: blockX, y: flow.y - 8, size: 8, font: bold, color: INK });
    flow.consume(12);
    if (signDate) {
      flow.page.drawText(signDate, { x: blockX, y: flow.y - 8, size: 8, font, color: INK });
      flow.consume(12);
    }
  });

  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
