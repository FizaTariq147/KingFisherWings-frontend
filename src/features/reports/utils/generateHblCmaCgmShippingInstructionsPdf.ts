import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import {
  cleanLines,
  formatPrintedDate,
  measure,
  resolveOrgBlock,
  wrapLines,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

/** HBL section — Shipping Instructions / Bill of Lading face. */
export const HBL_CMA_CGM_SHIPPING_INSTRUCTIONS_CODE = 'HBL_CMA_CGM_SHIPPING_INSTRUCTIONS';

export function isHblCmaCgmShippingInstructionsCode(code: string | null | undefined): boolean {
  return /^HBL_CMA_CGM_SHIPPING_INSTRUCTIONS$/i.test(String(code || '').trim());
}

const PAGE_W = 595.2;
const PAGE_H = 841.8;
const M = 18;
const INK = rgb(0.05, 0.05, 0.08);
const RULE = rgb(0.15, 0.18, 0.28);
const HEADER_FILL = rgb(0.82, 0.86, 0.9);
const LABEL = 6.2;
const BODY = 7.2;
const TITLE = 14;
const TH = 0.7;

type Fonts = { font: PDFFont; bold: PDFFont };

function t(v: string | undefined | null): string {
  return safePdfText(String(v || ''), '').trim();
}

function normalizeFreight(raw: string): string {
  const freightRaw = t(raw);
  if (!freightRaw) return '';
  return /freight/i.test(freightRaw)
    ? freightRaw.toUpperCase()
    : freightRaw.toUpperCase() === 'COLLECT' || freightRaw.toUpperCase() === 'PREPAID'
      ? freightRaw.toUpperCase()
      : freightRaw.toUpperCase();
}

function strokeBox(
  page: PDFPage,
  x: number,
  y: number,
  w: number,
  h: number,
  fill?: ReturnType<typeof rgb>,
): void {
  page.drawRectangle({
    x,
    y: y - h,
    width: w,
    height: h,
    borderColor: RULE,
    borderWidth: TH,
    color: fill,
  });
}

function labelBand(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  text: string,
  bandH = 12,
): number {
  // Wrap long headers (e.g. NUMBER OF ORIGINAL BILLS OF LADING (OBL)) — never clip.
  const lines = wrapLines(fonts.bold, text, LABEL, Math.max(24, w - 6)).slice(0, 3);
  const useH = Math.max(bandH, lines.length * (LABEL + 1.2) + 4);
  strokeBox(page, x, top, w, useH, HEADER_FILL);
  lines.forEach((line, i) => {
    page.drawText(line, {
      x: x + 3,
      y: top - (LABEL + 2) - i * (LABEL + 1.2),
      size: LABEL,
      font: fonts.bold,
      color: INK,
    });
  });
  return top - useH;
}

function putWrapped(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  text: string,
  size: number,
  maxLines: number,
  bold = false,
): number {
  const font = bold ? fonts.bold : fonts.font;
  const lines = wrapLines(font, text, size, Math.max(20, w - 6)).slice(0, maxLines);
  let y = top - size - 2;
  for (const line of lines) {
    page.drawText(line, { x: x + 3, y, size, font, color: INK });
    y -= size + 2;
  }
  return y;
}

function partyCell(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  h: number,
  title: string,
  body: string,
): void {
  strokeBox(page, x, top, w, h);
  const after = labelBand(page, fonts, x, top, w, title, 11);
  // Re-stroke outer after label band so left/right edges stay closed.
  strokeBox(page, x, top, w, h);
  putWrapped(page, fonts, x, after - 1, w, body, BODY, Math.max(2, Math.floor((h - 16) / 9)));
}

function splitContainers(data: InvoiceFormatPdfData): Array<{ number: string; seal: string }> {
  const type = t(data.containerType);
  const sealGlobal = t(data.sealNo);
  const raw = t(data.containerNo).replace(/\s*\/?\s*SEAL\s*NO\.?\s*:?\s*.+$/i, '').trim();
  const fromJoined = raw
    .split(/[,;/|]+/)
    .map((p) => t(p))
    .filter(Boolean)
    .filter((p, i, all) => all.findIndex((x) => x.toUpperCase() === p.toUpperCase()) === i);
  if (fromJoined.length) {
    return fromJoined.map((number, i) => ({
      number: type && fromJoined.length === 1 ? `${number} / ${type}` : number,
      seal: i === 0 ? sealGlobal : '',
    }));
  }
  const rows = data.containerRows || [];
  return rows
    .map((row) => {
      const marks = t(row.marks);
      const number = marks.split(/[,;/|]+/).map((p) => t(p)).filter(Boolean)[0] || '';
      return { number, seal: '' };
    })
    .filter((r) => r.number)
    .filter(
      (r, i, all) =>
        all.findIndex((x) => x.number.toUpperCase() === r.number.toUpperCase()) === i,
    )
    .map((r, i) => ({ ...r, seal: i === 0 ? sealGlobal : r.seal }));
}

/**
 * Shipping Instructions / Bill of Lading — dedicated A4 face.
 * Layout follows the pinned modèle; Generate fills org + job data only
 * (never invents a carrier as issuer, never invents originals/freight when missing).
 */
export async function generateHblCmaCgmShippingInstructionsPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isHblCmaCgmShippingInstructionsCode(code)) return null;

  const org = await resolveOrgBlock(data, options);
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const page = pdf.addPage([PAGE_W, PAGE_H]);
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl || options.logoUrl || data.logoUrl, {
    maxHeight: 42,
    allowProductFallback: true,
  });

  const shipper = cleanLines(data.shipperLines).join('\n');
  const consignee = cleanLines(data.consigneeLines).join('\n');
  const notify = cleanLines(data.notifyLines).join('\n');
  const voyage = t(data.voyageNo) || t(data.vesselFlight).split(/[/\s]+/).filter(Boolean).pop() || '';
  const blNo = t(data.hblNo || data.hawbNo);
  const booking = t(data.bookingNo || data.referenceNo);
  const vessel = t(data.vesselFlight || data.carrier);
  const receipt = t(data.placeOfReceipt || data.pol);
  const loading = t(data.portOfLoading || data.pol);
  const discharge = t(data.portOfDischarge || data.pod);
  const delivery = t(data.placeOfDelivery || data.pod);
  const preCarriage = t(data.preCarriage);
  const freightPaidAt = t(data.freightPayableAt) || discharge || delivery;
  const originals = t(data.numberOfBls);
  const freight = normalizeFreight(data.freightTermsNote || data.incoterm || '');
  const pieces = t(data.pieces);
  const gross = t(data.grossWeight);
  const measurement = t(data.measurement || data.chargeableWeight);
  const commodity = t(data.commodity || data.nature || data.handling);
  const marksRaw = t(data.marks);
  const issuePlace = t(data.executedAt);
  const issueDate = t(data.executedOn || data.invoiceDate) || (data.entityBound ? '' : formatPrintedDate(data));
  const containers = splitContainers(data);
  // marksFromJob often falls back to joined container nos — never echo those
  // again above the CONTAINER NUMBER 1…N stack.
  const containerNos = containers.map((c) => c.number.replace(/\s*\/\s*.+$/, '').trim());
  const marksTokens = marksRaw
    .split(/[,;/|]+/)
    .map((p) => t(p))
    .filter(Boolean);
  const marksOnlyContainers =
    marksTokens.length > 0 &&
    marksTokens.every((tok) =>
      containerNos.some((n) => n.toUpperCase() === tok.toUpperCase()),
    );
  const marks = marksRaw && !marksOnlyContainers ? marksRaw : '';
  const exportRefs = cleanLines([
    data.jobNumber ? `JOB: ${data.jobNumber}` : '',
    data.referenceNo && data.referenceNo !== booking ? `REF: ${data.referenceNo}` : '',
    org.company,
  ]).join('\n');

  const contentW = PAGE_W - M * 2;
  const leftW = contentW * 0.42;
  const midW = contentW * 0.28;
  const rightW = contentW - leftW - midW;
  let y = PAGE_H - M;

  // —— Top party | title | voyage/BL ——
  const partyH = 78;
  const stackH = partyH * 3;
  partyCell(page, fonts, M, y, leftW, partyH, 'SHIPPER', shipper);
  partyCell(page, fonts, M, y - partyH, leftW, partyH, 'CONSIGNEE', consignee);
  partyCell(page, fonts, M, y - partyH * 2, leftW, partyH, 'NOTIFY PARTY', notify);

  // Title + booking + export references (center)
  strokeBox(page, M + leftW, y, midW, stackH);
  page.drawText('BILL OF LADING', {
    x: M + leftW + (midW - measure(bold, 'BILL OF LADING', TITLE)) / 2,
    y: y - 22,
    size: TITLE,
    font: bold,
    color: INK,
  });
  page.drawText(`BOOKING N: ${booking}`, {
    x: M + leftW + 6,
    y: y - 38,
    size: BODY,
    font: fonts.font,
    color: INK,
  });
  const afterExport = labelBand(page, fonts, M + leftW, y - 48, midW, 'EXPORT REFERENCES', 11);
  putWrapped(page, fonts, M + leftW, afterExport - 2, midW, exportRefs, BODY, 8);

  // Voyage + BL chips (right)
  const chipH = stackH / 2;
  strokeBox(page, M + leftW + midW, y, rightW, chipH);
  labelBand(page, fonts, M + leftW + midW, y, rightW, 'VOYAGE NUMBER', 11);
  putWrapped(page, fonts, M + leftW + midW, y - 14, rightW, voyage, BODY, 3, true);
  strokeBox(page, M + leftW + midW, y - chipH, rightW, chipH);
  labelBand(page, fonts, M + leftW + midW, y - chipH, rightW, 'BILL OF LADING (BL) NUMBER', 11);
  putWrapped(page, fonts, M + leftW + midW, y - chipH - 14, rightW, blNo, BODY, 3, true);

  // Org logo under title band (replaces CMA mark — never invent carrier identity).
  if (logo?.image) {
    const lw = Math.min(logo.width, 90);
    const lh = Math.min(logo.height, 36);
    page.drawImage(logo.image, {
      x: M + leftW + (midW - lw) / 2,
      y: y - stackH + 8,
      width: lw,
      height: lh,
    });
  }

  y -= stackH + 2;

  // —— Routing row 1 ——
  // Tall enough for wrapped OBL header (NUMBER OF ORIGINAL BILLS OF LADING).
  const r1H = 48;
  const c4 = contentW / 4;
  const r1 = [
    { title: 'PRE CARRIAGE BY', value: preCarriage },
    { title: 'PLACE OF RECEIPT', value: receipt },
    { title: 'FREIGHT TO BE PAID AT', value: freightPaidAt },
    { title: 'NUMBER OF ORIGINAL BILLS OF LADING (OBL)', value: originals },
  ];
  r1.forEach((cell, i) => {
    const x = M + i * c4;
    strokeBox(page, x, y, c4, r1H);
    const afterLabel = labelBand(page, fonts, x, y, c4, cell.title, 10);
    putWrapped(page, fonts, x, afterLabel - 1, c4, cell.value, BODY, 2);
  });
  y -= r1H;

  // —— Routing row 2 ——
  const r2H = 36;
  const r2 = [
    { title: 'OCEAN VESSEL', value: vessel },
    { title: 'PORT OF LOADING', value: loading },
    { title: 'PORT OF DISCHARGE', value: discharge },
    { title: 'FINAL PLACE OF DELIVERY', value: delivery },
  ];
  r2.forEach((cell, i) => {
    const x = M + i * c4;
    strokeBox(page, x, y, c4, r2H);
    labelBand(page, fonts, x, y, c4, cell.title, 10);
    putWrapped(page, fonts, x, y - 12, c4, cell.value, BODY, 2);
  });
  y -= r2H + 2;

  // —— Cargo table (grows with every container: NUMBER 1, 2, 3, …) ——
  const colMarks = contentW * 0.2;
  const colPkgs = contentW * 0.12;
  const colDesc = contentW * 0.38;
  const colGross = contentW * 0.12;
  const colTare = contentW * 0.08;
  const colMeas = contentW - colMarks - colPkgs - colDesc - colGross - colTare;
  const hdrH = 28;
  const perContainer = 28;
  const marksBlockH = marks ? 28 : 0;
  const containerCount = Math.max(containers.length, 0);
  const cargoBodyNeed = marksBlockH + Math.max(containerCount, 1) * perContainer + 22;
  const floorReserve = 110; // additional clauses + place/date/signed
  const maxCargoH = Math.max(160, y - M - floorReserve);
  const cargoH = Math.min(maxCargoH, Math.max(180, hdrH + cargoBodyNeed));
  strokeBox(page, M, y, contentW, cargoH);
  strokeBox(page, M, y, contentW, hdrH, HEADER_FILL);
  const headers: Array<{ x: number; w: number; lines: string[] }> = [
    { x: M, w: colMarks, lines: ['MARKS & NOS', 'CONTAINER & SEALS'] },
    { x: M + colMarks, w: colPkgs, lines: ['NO AND KIND OF', 'PACKAGES'] },
    {
      x: M + colMarks + colPkgs,
      w: colDesc,
      lines: ['DESCRIPTION OF PACKAGES AND GOODS', 'AS STATED BY THE SHIPPER'],
    },
    { x: M + colMarks + colPkgs + colDesc, w: colGross, lines: ['GROSS WEIGHT', 'CARGO (KGM)'] },
    {
      x: M + colMarks + colPkgs + colDesc + colGross,
      w: colTare,
      lines: ['TARE', '(KGM)'],
    },
    {
      x: M + colMarks + colPkgs + colDesc + colGross + colTare,
      w: colMeas,
      lines: ['MEASUREMENT', '(CBM)'],
    },
  ];
  headers.forEach((h) => {
    page.drawLine({
      start: { x: h.x, y: y - cargoH },
      end: { x: h.x, y },
      thickness: TH,
      color: RULE,
    });
    h.lines.forEach((line, i) => {
      page.drawText(line, {
        x: h.x + 2,
        y: y - 10 - i * 8,
        size: 5.5,
        font: bold,
        color: INK,
      });
    });
  });
  page.drawLine({
    start: { x: M, y: y - hdrH },
    end: { x: M + contentW, y: y - hdrH },
    thickness: TH,
    color: RULE,
  });

  // Marks / containers — every identity on the job (CONTAINER NUMBER 1…N).
  const cargoFloor = y - cargoH + 16;
  let cy = y - hdrH - 4;
  if (marks) {
    cy = putWrapped(page, fonts, M, cy, colMarks, marks, BODY, 3);
    cy -= 4;
  }
  containers.forEach((row, i) => {
    if (cy - perContainer < cargoFloor) return;
    page.drawText(`CONTAINER NUMBER ${i + 1}`, {
      x: M + 3,
      y: cy - LABEL,
      size: LABEL,
      font: bold,
      color: INK,
    });
    cy -= LABEL + 1;
    page.drawText(row.number.slice(0, 28), {
      x: M + 3,
      y: cy - BODY,
      size: BODY,
      font,
      color: INK,
    });
    cy -= BODY + 2;
    if (row.seal) {
      page.drawText(`SEAL ${row.seal}`.slice(0, 28), {
        x: M + 3,
        y: cy - BODY,
        size: BODY,
        font,
        color: INK,
      });
      cy -= BODY + 4;
    } else {
      page.drawText('SEAL', {
        x: M + 3,
        y: cy - LABEL,
        size: LABEL,
        font: bold,
        color: INK,
      });
      cy -= LABEL + 6;
    }
  });

  // Packages
  if (pieces) {
    putWrapped(page, fonts, M + colMarks, y - hdrH - 2, colPkgs, pieces, BODY, 4);
  }

  // Description
  const descParts = [
    'SHIPPER LOAD STOW AND COUNT',
    commodity,
    freight ? `FREIGHT ${freight}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  putWrapped(
    page,
    fonts,
    M + colMarks + colPkgs,
    y - hdrH - 2,
    colDesc,
    descParts,
    BODY,
    12,
  );

  // Weights / measurement
  if (gross) {
    putWrapped(
      page,
      fonts,
      M + colMarks + colPkgs + colDesc,
      y - hdrH - 2,
      colGross,
      gross,
      BODY,
      3,
    );
  }
  if (measurement) {
    putWrapped(
      page,
      fonts,
      M + colMarks + colPkgs + colDesc + colGross + colTare,
      y - hdrH - 2,
      colMeas,
      measurement,
      BODY,
      3,
    );
  }

  // Total line at bottom of cargo box
  const totalLine = [
    'TOTAL N° OF CONTAINERS OR PACKAGES :',
    containers.length ? String(containers.length) : '',
    pieces,
  ]
    .filter(Boolean)
    .join(' ');
  page.drawText(totalLine.slice(0, 90), {
    x: M + 4,
    y: y - cargoH + 6,
    size: BODY,
    font: bold,
    color: INK,
  });

  y -= cargoH + 2;

  // —— Additional clauses ——
  const clauseH = 48;
  strokeBox(page, M, y, contentW, clauseH);
  labelBand(page, fonts, M, y, contentW, 'ADDITIONAL CLAUSES', 11);
  putWrapped(
    page,
    fonts,
    M,
    y - 14,
    contentW,
    t(data.remarks),
    BODY,
    3,
  );
  y -= clauseH + 2;

  // —— Place/date of issue + signed ——
  const footH = 52;
  const footLeft = contentW * 0.45;
  strokeBox(page, M, y, footLeft, footH);
  labelBand(page, fonts, M, y, footLeft, 'PLACE AND DATE OF ISSUE', 11);
  putWrapped(
    page,
    fonts,
    M,
    y - 14,
    footLeft,
    [issuePlace, issueDate].filter(Boolean).join('\n'),
    BODY,
    3,
  );

  strokeBox(page, M + footLeft, y, contentW - footLeft, footH);
  labelBand(page, fonts, M + footLeft, y, contentW - footLeft, 'SIGNED FOR THE SHIPPER', 11);
  putWrapped(
    page,
    fonts,
    M + footLeft,
    y - 14,
    contentW - footLeft,
    org.company,
    BODY,
    2,
    true,
  );

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
