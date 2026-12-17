import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);
const VALUE_SIZE = 8;
const PARTY_SIZE = 8;
const PARTY_GAP = 11;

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
  wipeH = size + 2,
): void {
  const live = printable(text || '');
  if (!live) return;
  wipe(page, Math.max(0, x - 1), y - 1, maxWidth + 2, wipeH, frame);
  let line = live;
  while (line.length > 1 && fonts.latin.widthOfTextAtSize(line, size) > maxWidth) {
    line = line.slice(0, -1);
  }
  page.drawText(line, {
    x,
    y,
    size: Math.max(6, Math.min(size, 18)),
    font: fonts.latin,
    color: INK,
  });
}

function putLines(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  x: number,
  startY: number,
  lines: string[],
  size: number,
  maxWidth: number,
  lineGap: number,
): void {
  lines.forEach((line, i) => {
    put(page, fonts, frame, x, startY - i * lineGap, line, size, maxWidth, size + 2);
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
  putLines(
    page,
    fonts,
    frame,
    x,
    startY,
    wrapTextToWidth(fonts.latin, text || '', size, maxWidth, maxLines),
    size,
    maxWidth,
    lineGap,
  );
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

/** Split joined container string into deduped display lines (number / type / seal). */
function containerDisplayLines(values: Record<string, string>): string[] {
  const raw = printable(values.containerNo || '');
  const type = printable(values.containerType || '');
  const sealFromValues = printable(values.sealNo || '');
  const sealMatch = raw.match(/\bSEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const seal = sealFromValues || (sealMatch ? printable(sealMatch[1] || '') : '');
  const withoutSeal = raw.replace(/\s*\/?\s*SEAL\s*NO\.?\s*:?\s*.+$/i, '').trim();
  const withoutType = type
    ? withoutSeal.replace(new RegExp(`\\s*\\/?\\s*${type.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'ig'), '')
    : withoutSeal;

  const numbers = withoutType
    .split(/[,;/|]+/)
    .map((part) => printable(part))
    .filter(Boolean)
    .filter((part, index, all) => all.findIndex((x) => x.toUpperCase() === part.toUpperCase()) === index);

  const lines: string[] = [];
  if (numbers.length) {
    for (const num of numbers) {
      lines.push(type && numbers.length === 1 ? `${num} / ${type}` : num);
    }
    if (type && numbers.length > 1) lines.push(type);
  } else if (type) {
    lines.push(type);
  }
  if (seal) lines.push(`SEAL NO. : ${seal}`);
  return lines.slice(0, 8);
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
  // FORMAT_10 measured face shares the Magic MTD pin grid (same value anchors).
  if (!/^(FG_HBL_MAGICLOGISYS|FG_HBL_FORMAT_10)$/i.test(face.code) || !data.entityBound) return;

  const stamp = (
    x: number,
    y: number,
    text: string | undefined,
    size: number,
    maxWidth: number,
    wipeH = size + 2,
  ) => put(page, fonts, frame, x, y, text, size, maxWidth, wipeH);

  // Wipe demo values only — keep printed labels (Consignor / Consignee / routing headers).
  wipe(page, 20, 748, 275, 36, frame); // consignor values
  wipe(page, 20, 648, 275, 55, frame); // consignee values
  wipe(page, 375, 710, 200, 40, frame); // issuer
  wipe(page, 380, 805, 180, 16, frame); // B/L value
  wipe(page, 20, 540, 280, 14, frame); // acceptance / loading values
  wipe(page, 20, 508, 280, 14, frame); // discharge / delivery values
  wipe(page, 20, 482, 145, 14, frame); // vessel "/" demo
  // Cargo body: container | packages/desc | weight | measurement (clear pin samples + unit glyphs).
  wipe(page, 20, 380, 150, 75, frame);
  wipe(page, 165, 370, 250, 85, frame);
  wipe(page, 415, 420, 160, 40, frame);
  wipe(page, 20, 125, 120, 16, frame);
  wipe(page, 150, 125, 100, 16, frame);
  wipe(page, 290, 125, 100, 16, frame);
  wipe(page, 420, 125, 100, 16, frame);

  const rawBl = String(values.hblNo || '').trim();
  const docNo =
    rawBl && !/^JB/i.test(rawBl) && !/\bJOB\b/i.test(rawBl) ? rawBl.slice(0, 28) : '';
  if (docNo) stamp(385, 810.8, docNo, 10, 180);

  const shipperJoined = (data.shipperLines || []).map(printable).filter(Boolean).join(' ');
  putWrapped(page, fonts, frame, 23, 777.3, shipperJoined, PARTY_SIZE, 268, 5, PARTY_GAP);

  const consigneeJoined = (data.consigneeLines || []).map(printable).filter(Boolean).join(' ');
  putWrapped(page, fonts, frame, 23, 695.3, consigneeJoined, PARTY_SIZE, 268, 5, PARTY_GAP);

  const issuer = printable(data.companyName || '');
  if (issuer) stamp(380, 736.3, issuer, VALUE_SIZE, 190);
  const city = printable((data.companyAddress || '').split(/[,\n]/)[0] || '');
  if (city) stamp(420, 718.2, city, VALUE_SIZE, 140);

  const receipt = values.placeOfReceipt || values.departure || '';
  const loading = values.portOfLoading || values.departure || '';
  const discharge = values.portOfDischarge || values.destination || '';
  const delivery = values.placeOfDelivery || values.destination || '';
  const vessel = values.flightDate || values.vesselFlight || values.carrier || '';
  if (receipt) stamp(24, 545.3, receipt, VALUE_SIZE, 140);
  if (loading) stamp(170, 545.3, loading, VALUE_SIZE, 120);
  if (discharge) stamp(24, 514.3, discharge, VALUE_SIZE, 140);
  if (delivery) stamp(170, 514.3, delivery, VALUE_SIZE, 120);
  if (vessel) stamp(24, 487.3, vessel, VALUE_SIZE, 140);

  // Container column (left of Marks) — one identity per line under the header rule @457.5.
  const containerLines = containerDisplayLines(values);
  if (containerLines.length) {
    putLines(page, fonts, frame, 23, 448, containerLines, VALUE_SIZE, 148, 11);
  }

  // Packages / description column — pin rhythm: pkgs @444.3, packages-only @418.3, nature @397.3.
  if (values.pieces) {
    const pkgs = /PACKAGES|CTN|PKGS/i.test(values.pieces)
      ? values.pieces
      : `${values.pieces} PACKAGES`;
    stamp(170.7, 444.3, pkgs, VALUE_SIZE, 95);
  }
  if (values.packagesLine) stamp(235, 418.3, values.packagesLine, VALUE_SIZE, 170);
  if (values.nature) {
    putWrapped(page, fonts, frame, 233, 397.3, values.nature, VALUE_SIZE, 175, 2, 11);
  }

  // Weight / measurement — clear of header rule; single baseline (no pin "Gross Weight" / CB M ghosts).
  if (values.grossWeight) {
    stamp(428, 440, withUnit(values.grossWeight, 'KGS'), VALUE_SIZE, 88);
  }
  if (values.measurement || values.chargeableWeight) {
    stamp(
      520,
      440,
      withUnit(values.measurement || values.chargeableWeight, 'CBM'),
      VALUE_SIZE,
      50,
    );
  }

  const freight = normalizeFreight(values.prepaidMark || '');
  if (freight) {
    stamp(233, 379.2, freight, VALUE_SIZE, 170);
    stamp(24, 132.3, freight, VALUE_SIZE, 120);
  }
  const payable = discharge || delivery;
  if (payable) stamp(158, 132.3, payable, VALUE_SIZE, 100);
  if (values.numberOfBls) stamp(297, 132.3, values.numberOfBls, VALUE_SIZE, 100);
  const issuePlace = values.executedAt || city;
  if (issuePlace) stamp(436, 132.3, issuePlace, VALUE_SIZE, 100);
}
