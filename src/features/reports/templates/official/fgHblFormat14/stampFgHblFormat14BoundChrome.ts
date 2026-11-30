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
  wipeH = size + 3,
): void {
  const live = printable(text || '');
  if (!live) return;
  wipe(page, Math.max(0, x - 1), y - 1, maxWidth, wipeH, frame);
  let line = live.slice(0, 90);
  while (line.length > 1 && fonts.latin.widthOfTextAtSize(line, size) > maxWidth) {
    line = line.slice(0, -1);
  }
  page.drawText(line, {
    x,
    y,
    size: Math.max(4, Math.min(size, 18)),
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
  if (/freight/i.test(freightRaw)) return freightRaw.toUpperCase();
  return `FREIGHT ${freightRaw.toUpperCase()}`;
}

/**
 * FG_HBL_FORMAT_14 MTD — separate grid (MTD Number, Pre-Carriage, Ocean Vessel,
 * Shipment Reference). Never shares Magiclogisys module.
 */
export function stampFgHblFormat14BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number] | undefined,
  face: Pick<OfficialMeasuredFace, 'code'>,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!/^FG_HBL_FORMAT_14$/i.test(face.code) || !data.entityBound) return;

  const stamp = (
    x: number,
    y: number,
    text: string | undefined,
    size: number,
    maxWidth: number,
    wipeH = size + 3,
  ) => put(page, fonts, frame, x, y, text, size, maxWidth, wipeH);

  // Clear pin demo values.
  wipe(page, 20, 770, 250, 40, frame);
  wipe(page, 20, 690, 280, 50, frame);
  wipe(page, 450, 785, 130, 16, frame);
  wipe(page, 450, 770, 130, 16, frame);
  wipe(page, 400, 700, 160, 30, frame);
  wipe(page, 20, 548, 280, 40, frame);
  wipe(page, 20, 520, 280, 20, frame);
  wipe(page, 20, 490, 280, 20, frame);
  wipe(page, 18, 440, 200, 30, frame);
  wipe(page, 210, 438, 200, 20, frame);
  wipe(page, 450, 450, 100, 16, frame);
  wipe(page, 40, 108, 160, 16, frame);
  wipe(page, 200, 108, 100, 16, frame);
  wipe(page, 340, 108, 100, 16, frame);
  wipe(page, 430, 90, 150, 16, frame);

  const rawBl = String(values.hblNo || '').trim();
  const docNo =
    rawBl && !/^JB/i.test(rawBl) && !/\bJOB\b/i.test(rawBl) ? rawBl.slice(0, 28) : '';
  if (docNo) stamp(457.3, 791.5, docNo, 8, 120);

  const shipmentRef = String(values.referenceNo || values.jobNumber || '').trim();
  if (shipmentRef) stamp(454.4, 776.5, shipmentRef.slice(0, 28), 8, 120);

  const shipper = (data.shipperLines || []).map(printable).filter(Boolean);
  shipper.slice(0, 3).forEach((line, i) => stamp(23, 780.5 - i * 10, line, 8, 250));

  const consignee = (data.consigneeLines || []).map(printable).filter(Boolean);
  consignee.slice(0, 4).forEach((line, i) => stamp(23, 705.5 - i * 10, line, 8, 270));

  const issuer = printable(data.companyName || '');
  if (issuer) {
    stamp(412.9, 713.5, issuer.slice(0, 28), 7, 160);
    stamp(439.5, 97.5, `FOR ${issuer}`.slice(0, 36), 8, 140);
  }

  const receipt = values.placeOfReceipt || values.departure || '';
  const loading = values.portOfLoading || values.departure || '';
  const vessel = values.flightDate || values.carrier || '';
  const discharge = values.portOfDischarge || values.destination || '';
  const delivery = values.placeOfDelivery || values.destination || '';
  const preCarriage = values.preCarriage || '';

  if (preCarriage) stamp(22, 553.5, preCarriage.slice(0, 28), 8, 130);
  if (receipt) stamp(164, 553.5, receipt.slice(0, 36), 8, 130);
  if (vessel) stamp(22, 526.5, vessel.slice(0, 28), 7, 140);
  if (loading) stamp(164, 524.5, loading.slice(0, 36), 8, 130);
  if (discharge) stamp(22, 497.5, discharge.slice(0, 36), 8, 130);
  if (delivery) stamp(164, 497.5, delivery.slice(0, 36), 8, 130);

  if (values.containerNo) stamp(20, 458.5, values.containerNo.slice(0, 36), 8, 180);
  if (values.pieces) {
    const pkgs = /PACKAGES|CTN|PKGS/i.test(values.pieces)
      ? values.pieces
      : `${values.pieces} PACKAGES`;
    stamp(20, 447.7, pkgs.slice(0, 20), 8, 100);
  }
  if (values.nature) stamp(222, 444.5, values.nature.slice(0, 40), 8, 180);
  if (values.grossWeight) {
    stamp(466.7, 458.5, withUnit(values.grossWeight, 'KGS').slice(0, 16), 8, 80);
  }

  const freight = normalizeFreight(values.prepaidMark || '');
  if (freight) stamp(52.4, 115.5, freight.slice(0, 24), 8, 140);
  if (discharge || delivery) {
    stamp(212.5, 115.5, (discharge || delivery).slice(0, 20), 8, 90);
  }
  if (values.numberOfBls) stamp(348, 115.5, values.numberOfBls.slice(0, 16), 8, 90);
}
