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
  return /freight/i.test(freightRaw)
    ? freightRaw.toUpperCase()
    : freightRaw.toUpperCase() === 'COLLECT' || freightRaw.toUpperCase() === 'PREPAID'
      ? freightRaw.toUpperCase()
      : `FREIGHT ${freightRaw.toUpperCase()}`;
}

/**
 * FG_HBL_MAGICLOGISYS Multimodal Transport Document — pin-anchor stamps.
 * Pin CDN size matches local (~8KB); complete 1-page vector face.
 */
export function stampFgHblMagiclogisysBoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number] | undefined,
  face: Pick<OfficialMeasuredFace, 'code'>,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!/^FG_HBL_MAGICLOGISYS$/i.test(face.code) || !data.entityBound) return;

  const stamp = (
    x: number,
    y: number,
    text: string | undefined,
    size: number,
    maxWidth: number,
    wipeH = size + 3,
  ) => put(page, fonts, frame, x, y, text, size, maxWidth, wipeH);

  // Wipe Fresa demo issuer / parties / routing / cargo samples before live ink.
  wipe(page, 20, 770, 250, 40, frame);
  wipe(page, 20, 680, 270, 45, frame);
  wipe(page, 375, 710, 200, 40, frame);
  wipe(page, 380, 805, 180, 16, frame);
  wipe(page, 20, 540, 280, 20, frame);
  wipe(page, 20, 508, 280, 20, frame);
  wipe(page, 165, 430, 280, 55, frame);
  wipe(page, 420, 428, 100, 16, frame);
  wipe(page, 20, 125, 120, 16, frame);
  wipe(page, 150, 125, 100, 16, frame);
  wipe(page, 290, 125, 100, 16, frame);
  wipe(page, 420, 125, 100, 16, frame);

  const rawBl = String(values.hblNo || '').trim();
  const docNo =
    rawBl && !/^JB/i.test(rawBl) && !/\bJOB\b/i.test(rawBl) ? rawBl.slice(0, 28) : '';
  if (docNo) stamp(385, 810.8, docNo, 10, 180);

  const shipper = (data.shipperLines || []).map(printable).filter(Boolean);
  shipper.slice(0, 3).forEach((line, i) => stamp(23, 777.3 - i * 10, line, 8, 250));

  const consignee = (data.consigneeLines || []).map(printable).filter(Boolean);
  consignee.slice(0, 4).forEach((line, i) => stamp(23, 695.3 - i * 10, line, 8, 270));

  const issuer = printable(data.companyName || '');
  if (issuer) stamp(380, 736.3, issuer.slice(0, 36), 8, 190);
  const city = printable((data.companyAddress || '').split(/[,\n]/)[0] || '');
  if (city) stamp(420, 718.2, city.slice(0, 24), 8, 140);

  const receipt = values.placeOfReceipt || values.departure || '';
  const loading = values.portOfLoading || values.departure || '';
  const discharge = values.portOfDischarge || values.destination || '';
  const delivery = values.placeOfDelivery || values.destination || '';
  if (receipt) stamp(24, 545.3, receipt.slice(0, 36), 8, 140);
  if (loading) stamp(170, 545.3, loading.slice(0, 36), 8, 120);
  if (discharge) stamp(24, 514.3, discharge.slice(0, 36), 8, 140);
  if (delivery) stamp(170, 514.3, delivery.slice(0, 36), 8, 120);

  if (values.pieces) {
    const pkgs = /PACKAGES|CTN|PKGS/i.test(values.pieces)
      ? values.pieces
      : `${values.pieces} PACKAGES`;
    stamp(170.7, 444.3, pkgs.slice(0, 20), 8, 60);
  }
  if (values.nature) stamp(233, 397.3, values.nature.slice(0, 40), 8, 180);
  if (values.grossWeight) {
    stamp(428.1, 435.3, withUnit(values.grossWeight, 'KGS').slice(0, 18), 8, 90);
  }
  if (values.packagesLine) stamp(235, 418.3, values.packagesLine.slice(0, 28), 8, 160);

  const freight = normalizeFreight(values.prepaidMark || '');
  if (freight) {
    stamp(233, 379.2, freight.slice(0, 24), 8, 160);
    stamp(24, 132.3, freight.slice(0, 20), 8, 120);
  }
  const payable = discharge || delivery;
  if (payable) stamp(158, 132.3, payable.slice(0, 20), 8, 100);
  if (values.numberOfBls) stamp(297, 132.3, values.numberOfBls.slice(0, 16), 8, 100);
  const issuePlace = values.executedAt || city;
  if (issuePlace) stamp(436, 132.3, issuePlace.slice(0, 20), 8, 100);
}
