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

function firstContainer(values: Record<string, string>): {
  number: string;
  type: string;
  seal: string;
} {
  const raw = printable(values.containerNo || '');
  const type = printable(values.containerType || '');
  const sealFromJoined = raw.match(/\bSEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const seal = printable(values.sealNo || '') || printable(sealFromJoined?.[1] || '');
  const withoutSeal = raw.replace(/\s*\/?\s*SEAL\s*NO\.?\s*:?\s*.+$/i, '').trim();
  const number =
    withoutSeal
      .split(/[,;/|]+/)
      .map((p) => printable(p))
      .filter(Boolean)[0] || '';
  return { number, type, seal };
}

/**
 * FG_HBL_FORMAT_20 — live routing / container / cargo at pin anchors.
 * Parties stay on the generic Shipper band; label colors untouched.
 */
export function stampFgHblFormat20BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number] | undefined,
  face: Pick<OfficialMeasuredFace, 'code'>,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!/^FG_HBL_FORMAT_20$/i.test(face.code) || !data.entityBound) return;

  const stamp = (x: number, y: number, text: string | undefined, size: number, maxWidth: number) =>
    put(page, fonts, frame, x, y, text, size, maxWidth);

  wipe(page, 20, 512, 280, 16, frame);
  wipe(page, 20, 484, 280, 16, frame);
  wipe(page, 20, 456, 280, 16, frame);
  wipe(page, 20, 340, 520, 90, frame);

  const receipt = values.placeOfReceipt || values.departure || '';
  const loading = values.portOfLoading || values.departure || '';
  const vessel = values.flightDate || values.vesselFlight || values.carrier || '';
  const discharge = values.portOfDischarge || values.destination || '';
  const delivery = values.placeOfDelivery || values.destination || '';
  const preCarriage = values.preCarriage || '';

  if (preCarriage) stamp(24, 520.5, preCarriage, 8, 130);
  if (receipt) stamp(164, 520.5, receipt, 8, 130);
  if (vessel) stamp(24, 492.5, vessel, 8, 130);
  if (loading) stamp(164, 492.5, loading, 8, 130);
  if (discharge) stamp(24, 464.5, discharge, 8, 130);
  if (delivery) stamp(162, 464.5, delivery, 8, 130);

  if (values.marks) stamp(23, 418.5, values.marks, 8, 70);
  if (values.pieces) stamp(192, 418.5, values.pieces, 8, 50);
  if (values.nature) stamp(252, 418.5, values.nature, 8, 200);
  if (values.grossWeight) {
    stamp(512.9, 418.5, withUnit(values.grossWeight, 'KGS'), 8, 70);
  }
  const freight = normalizeFreight(values.prepaidMark || '');
  if (freight) stamp(252, 397, freight, 8, 200);

  const { number, type, seal } = firstContainer(values);
  if (number) stamp(23, 351.5, number, 8, 95);
  if (type) stamp(127, 351.5, type, 8, 90);
  if (seal) stamp(231, 351.5, seal, 8, 90);
  if (values.pieces) {
    const pkgs = /PACKAGES|CTN|PKGS/i.test(values.pieces)
      ? values.pieces
      : `${values.pieces} PACKAGES`;
    stamp(342, 351.5, pkgs, 8, 120);
  }
  if (values.grossWeight) stamp(476, 351.5, values.grossWeight, 8, 80);
}
