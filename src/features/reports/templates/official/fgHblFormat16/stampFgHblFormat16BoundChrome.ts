import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

function printable(text: string): string {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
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

function containerLines(values: Record<string, string>): string[] {
  const raw = printable(values.containerNo || '');
  const type = printable(values.containerType || '');
  const seal = printable(values.sealNo || '');
  const withoutSeal = raw.replace(/\s*\/?\s*SEAL\s*NO\.?\s*:?\s*.+$/i, '').trim();
  const numbers = withoutSeal
    .split(/[,;/|]+/)
    .map((p) => printable(p))
    .filter(Boolean)
    .filter((p, i, all) => all.findIndex((x) => x.toUpperCase() === p.toUpperCase()) === i);
  const lines: string[] = [];
  for (const num of numbers) {
    lines.push(type && numbers.length === 1 ? `${num} - ${type}` : num);
  }
  if (type && numbers.length > 1) lines.push(type);
  if (seal) lines.push(`Actual Seal : ${seal}`);
  return lines.slice(0, 6);
}

/**
 * FG_HBL_FORMAT_16 — live routing / container / cargo at pin anchors.
 * Does not restamp parties (generic Consignor band) or change label colors.
 */
export function stampFgHblFormat16BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number] | undefined,
  face: Pick<OfficialMeasuredFace, 'code'>,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!/^FG_HBL_FORMAT_16$/i.test(face.code) || !data.entityBound) return;

  const stamp = (x: number, y: number, text: string | undefined, size: number, maxWidth: number) =>
    put(page, fonts, frame, x, y, text, size, maxWidth);

  // Clear pin demo routing / cargo values only (labels stay).
  wipe(page, 20, 530, 280, 16, frame);
  wipe(page, 20, 500, 280, 16, frame);
  wipe(page, 20, 474, 200, 14, frame);
  wipe(page, 20, 390, 200, 60, frame);
  wipe(page, 210, 380, 220, 70, frame);
  wipe(page, 440, 415, 130, 40, frame);

  const receipt = values.placeOfReceipt || values.departure || '';
  const loading = values.portOfLoading || values.departure || '';
  const discharge = values.portOfDischarge || values.destination || '';
  const delivery = values.placeOfDelivery || values.destination || '';
  const vessel = values.flightDate || values.vesselFlight || values.carrier || '';

  if (receipt) stamp(22, 537.5, receipt, 8, 135);
  if (loading) stamp(164, 537.5, loading, 8, 130);
  if (discharge) stamp(22, 508.5, discharge, 8, 135);
  if (delivery) stamp(164, 508.5, delivery, 8, 130);
  if (vessel) stamp(22, 480.5, vessel, 8, 200);

  const ctn = containerLines(values);
  ctn.forEach((line, i) => stamp(23, 442.5 - i * 11, line, 8, 95));

  if (values.marks) stamp(123, 442.5, values.marks, 8, 90);
  if (values.pieces) {
    const pkgs = /PACKAGES|CTN|PKGS/i.test(values.pieces)
      ? values.pieces
      : `${values.pieces} PACKAGES`;
    stamp(216, 442.5, pkgs, 8, 100);
  }
  if (values.packagesLine) stamp(216, 428.5, values.packagesLine, 8, 160);
  if (values.nature) stamp(216, 414, values.nature, 8, 180);
  if (values.grossWeight) stamp(448.9, 442.5, withUnit(values.grossWeight, 'KGS'), 8, 80);
  if (values.measurement || values.chargeableWeight) {
    stamp(528.6, 442.5, withUnit(values.measurement || values.chargeableWeight, 'CBM'), 8, 50);
  }
  const freight = normalizeFreight(values.prepaidMark || '');
  if (freight) stamp(216, 407, freight, 8, 160);
}
