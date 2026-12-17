import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);
const SIZE = 7;
const GAP = 10;
/** Left column ends at the mid divider (~299–300). */
const COL_W = 268;
const LEFT_X = 23;

function printable(text: string): string {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapTextToWidth(
  font: PDFFont,
  text: string,
  size: number,
  maxWidth: number,
  maxLines: number,
): string[] {
  const cleaned = printable(text);
  if (!cleaned) return [];
  if (maxLines < 2 || font.widthOfTextAtSize(cleaned, size) <= maxWidth) {
    let line = cleaned;
    while (line.length > 1 && font.widthOfTextAtSize(line, size) > maxWidth) {
      line = line.slice(0, -1);
    }
    return line ? [line] : [];
  }
  const words = cleaned.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  let i = 0;
  while (i < words.length) {
    const word = words[i]!;
    const next = current ? `${current} ${word}` : word;
    if (current && font.widthOfTextAtSize(next, size) > maxWidth) {
      lines.push(current);
      current = '';
      if (lines.length >= maxLines - 1) {
        let rest = words.slice(i).join(' ');
        while (rest.length > 1 && font.widthOfTextAtSize(rest, size) > maxWidth) {
          rest = rest.slice(0, -1);
        }
        if (rest) lines.push(rest);
        return lines.slice(0, maxLines);
      }
      continue;
    }
    current = next;
    i += 1;
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function wipe(
  page: PDFPage,
  x: number,
  y: number,
  width: number,
  height: number,
  frame?: PageFrame | null,
): void {
  let wx = Math.max(0, x);
  let wy = Math.max(0, y);
  let ww = Math.max(1, width);
  let wh = Math.max(1, height);
  if (frame) {
    wx = Math.max(frame.left, wx);
    wy = Math.max(frame.bottom, wy);
    const right = Math.min(frame.right, wx + ww);
    const top = Math.min(frame.top, wy + wh);
    ww = Math.max(1, right - wx);
    wh = Math.max(1, top - wy);
  }
  page.drawRectangle({
    x: wx,
    y: wy,
    width: ww,
    height: wh,
    color: rgb(1, 1, 1),
    borderWidth: 0,
  });
}

function put(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  x: number,
  y: number,
  text: string | undefined,
  size: number,
  maxWidth: number,
): void {
  const live = printable(text || '');
  if (!live) return;
  wipe(page, Math.max(0, x - 1), y - 1, maxWidth + 2, size + 2, frame);
  let line = live;
  while (line.length > 1 && fonts.latin.widthOfTextAtSize(line, size) > maxWidth) {
    line = line.slice(0, -1);
  }
  page.drawText(line, {
    x,
    y,
    size: Math.max(6, Math.min(size, 14)),
    font: fonts.latin,
    color: INK,
  });
}

function putWrapped(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  x: number,
  startY: number,
  text: string | undefined,
  size: number,
  maxWidth: number,
  maxLines: number,
  lineGap: number,
): void {
  wrapTextToWidth(fonts.latin, text || '', size, maxWidth, maxLines).forEach((line, i) => {
    put(page, fonts, frame, x, startY - i * lineGap, line, size, maxWidth);
  });
}

function withUnit(value: string, unit: string): string {
  const v = String(value || '').trim();
  if (!v) return '';
  return new RegExp(unit, 'i').test(v) ? v : `${v} ${unit}`;
}

function normalizeFreight(raw: string): string {
  const freightRaw = String(raw || '').trim();
  if (!freightRaw) return '';
  return /freight/i.test(freightRaw)
    ? freightRaw.toUpperCase()
    : freightRaw.toUpperCase() === 'COLLECT' || freightRaw.toUpperCase() === 'PREPAID'
      ? freightRaw.toUpperCase()
      : `FREIGHT ${freightRaw.toUpperCase()}`;
}

function containerNumbers(values: Record<string, string>): string[] {
  const raw = printable(values.containerNo || '');
  const withoutSeal = raw.replace(/\s*\/?\s*SEAL\s*NO\.?\s*:?\s*.+$/i, '').trim();
  return [
    ...new Set(
      withoutSeal
        .split(/[,;/|]+/)
        .map((p) => printable(p))
        .filter(Boolean),
    ),
  ];
}

/**
 * HBL_DRAFT_REPORT_FORMAT_23 (Jasper 23) — pin-anchor chrome.
 * Owns parties + MTD No. + routing + cargo + container row + freight footer so
 * mis-extracted 4pt conditions cannot collapse live values.
 */
export function stampHblDraftFormat23BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number] | undefined,
  face: Pick<OfficialMeasuredFace, 'code'>,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!/^HBL_DRAFT_REPORT_FORMAT_23$/i.test(face.code) || !data.entityBound) return;

  const stamp = (x: number, y: number, text: string | undefined, size: number, maxWidth: number) =>
    put(page, fonts, frame, x, y, text, size, maxWidth);

  // Value bands only (left of mid divider). Keep printed labels + right MTD clause.
  wipe(page, 20, 722, 275, 60, frame); // shipper values under Shipper/Consignor
  wipe(page, 20, 640, 275, 65, frame); // consignee values
  wipe(page, 20, 558, 275, 65, frame); // notify values
  wipe(page, 350, 780, 200, 18, frame); // MTD No. value
  wipe(page, 20, 528, 275, 14, frame); // vessel / place of acceptance
  wipe(page, 20, 498, 275, 14, frame); // place of delivery / POD
  wipe(page, 298, 492, 140, 14, frame); // date/period of delivery value
  wipe(page, 430, 496, 100, 14, frame); // freight payable chip
  wipe(page, 20, 410, 170, 60, frame); // marks / containers
  wipe(page, 185, 405, 240, 65, frame); // packages / description
  wipe(page, 420, 420, 150, 55, frame); // weight / measurement / net
  wipe(page, 20, 350, 420, 24, frame); // bottom container detail row
  wipe(page, 20, 100, 540, 16, frame); // freight footer values
  wipe(page, 20, 45, 280, 40, frame); // delivery agent demo

  // MTD No.
  const rawBl = String(values.hblNo || '').trim();
  const docNo =
    rawBl && !/^JB/i.test(rawBl) && !/\bJOB\b/i.test(rawBl) ? rawBl.slice(0, 28) : '';
  if (docNo) stamp(359, 789.4, docNo, 9, 190);

  // Parties — wrapped inside cell floors (H 719.5 / 636.5 / 555.5).
  const shipper = (data.shipperLines || []).map(printable).filter(Boolean).join(' ');
  putWrapped(page, fonts, frame, LEFT_X, 776.5, shipper, SIZE, COL_W, 6, GAP);

  const consignee = (data.consigneeLines || []).map(printable).filter(Boolean).join(' ');
  putWrapped(page, fonts, frame, LEFT_X, 700.5, consignee, SIZE, COL_W, 6, GAP);

  const notify = (data.notifyLines || []).map(printable).filter(Boolean).join(' ');
  putWrapped(page, fonts, frame, LEFT_X, 614.5, notify || consignee, SIZE, COL_W, 5, GAP);

  const vessel = values.flightDate || values.vesselFlight || values.carrier || '';
  const receipt = values.placeOfReceipt || values.departure || '';
  const delivery = values.placeOfDelivery || values.destination || '';
  const discharge = values.portOfDischarge || values.destination || '';
  if (vessel) stamp(22, 533.5, vessel, SIZE, 130);
  if (receipt) stamp(162, 533.5, receipt, SIZE, 130);
  if (delivery) stamp(22, 504.5, delivery, SIZE, 130);
  if (discharge) stamp(162, 504.5, discharge, SIZE, 130);
  if (delivery || discharge) stamp(302, 500.5, delivery || discharge, SIZE, 130);
  if (discharge || delivery) stamp(443, 503.5, discharge || delivery, SIZE, 90);

  // Cargo particulars row
  if (values.marks) stamp(23, 468.5, values.marks, SIZE, 90);
  const numbers = containerNumbers(values);
  if (numbers.length) {
    putWrapped(page, fonts, frame, 119.3, 468.5, numbers.join(', '), SIZE, 75, 3, 9);
  }
  if (values.pieces) {
    const pkgs = /PACKAGES|CTN|PKGS/i.test(values.pieces)
      ? values.pieces
      : `${values.pieces} PACKAGES`;
    stamp(192, 467.5, pkgs, SIZE, 120);
  }
  if (values.grossWeight) stamp(432, 468.5, withUnit(values.grossWeight, 'KGS'), SIZE, 70);
  if (values.measurement || values.chargeableWeight) {
    stamp(
      547.7,
      468.5,
      withUnit(values.measurement || values.chargeableWeight, 'CBM'),
      SIZE,
      40,
    );
  }
  if (values.nature) {
    putWrapped(page, fonts, frame, 192, 439.5, values.nature, SIZE, 220, 2, GAP);
  }
  if (values.netWeight) {
    stamp(432, 430.1, withUnit(values.netWeight, 'KGS'), SIZE, 70);
  }
  const freight = normalizeFreight(values.prepaidMark || '');
  if (freight) stamp(192, 420.8, freight, SIZE, 220);

  // Bottom container identity row
  const type = printable(values.containerType || '');
  const sealMatch = printable(values.containerNo || '').match(/\bSEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const seal = printable(values.sealNo || '') || printable(sealMatch?.[1] || '');
  const first = numbers[0] || '';
  const ctnLine = [first, type].filter(Boolean).join(' - ');
  if (ctnLine) stamp(22, 365.5, ctnLine, 8, 145);
  if (seal) stamp(177, 365.5, seal, 8, 100);
  if (values.pieces) {
    const pkgs = /PACKAGES|CTN|PKGS/i.test(values.pieces)
      ? values.pieces
      : `${values.pieces} PACKAGES`;
    stamp(283.5, 365.5, pkgs, 8, 70);
  }
  if (values.grossWeight) stamp(357.8, 365.5, values.grossWeight, 8, 60);
  if (values.netWeight) stamp(425.1, 365.5, values.netWeight, 8, 60);

  // Freight footer
  if (freight) stamp(23, 107.2, freight, SIZE, 90);
  if (discharge || delivery) stamp(122, 107.2, discharge || delivery, SIZE, 100);
  if (values.numberOfBls) stamp(323, 106.2, values.numberOfBls, SIZE, 90);
  const issue =
    values.executedAt ||
    printable((data.companyAddress || '').split(/[,\n]/)[0] || '') ||
    '';
  if (issue) stamp(433, 106.7, issue, SIZE, 120);

  // Delivery agent = org (never Fresa demo)
  const agent = printable(data.companyName || '');
  if (agent) {
    stamp(22, 78, agent, SIZE, 260);
    const city = printable((data.companyAddress || '').split(/[,\n]/)[0] || '');
    if (city) stamp(22, 68, city, SIZE, 260);
    if (data.companyPhone) stamp(22, 58, `TEL: ${printable(data.companyPhone)}`, SIZE, 260);
  }
}
