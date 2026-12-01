import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat25Code } from './hblDraftFormat25.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_643 Booking / BL value baselines under the labels. */
const BOOKING_VALUE = { x: 302, y: 729.5, size: 7, maxW: 130 };
const HBL_VALUE = { x: 441, y: 729.5, size: 7, maxW: 130 };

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
  let wy = Math.max(0, y - 1);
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
  slot: { x: number; y: number; size: number; maxW: number },
  text: string,
): void {
  const cleaned = printable(text).slice(0, 40);
  if (!cleaned) return;
  wipe(page, slot.x - 1, slot.y - 1, slot.maxW + 2, slot.size + 3, frame);
  page.drawText(cleaned, {
    x: slot.x,
    y: slot.y,
    size: slot.size,
    font: fonts.latin,
    color: INK,
    maxWidth: slot.maxW,
  });
}

/**
 * FORMAT_25: measured fieldSlots put hblNo / referenceNo on the wrong baselines
 * (label row / EXPORT REFERENCES). Stamp Booking + Bill of Lading at pin anchors
 * when the job is bound and values exist.
 */
export function stampHblDraftFormat25BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat25Code(face.code) || !data.entityBound) return;

  const booking =
    printable(values.referenceNo || data.referenceNo || data.jobNumber || '');
  const hbl = printable(values.hblNo || data.hblNo || '');

  if (booking) put(page, fonts, frame, BOOKING_VALUE, booking);
  if (hbl) put(page, fonts, frame, HBL_VALUE, hbl);
}
