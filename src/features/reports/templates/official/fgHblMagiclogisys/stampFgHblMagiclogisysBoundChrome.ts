import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import {
  hblPackagesLine,
  hblPrintable,
  hblPutLine,
  hblPutWrapped,
  hblRealMarksOnly,
  hblWithUnit,
  hblWipe,
} from '../hblShared/hblBoundText';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);
const VALUE_SIZE = 8;
const PARTY_SIZE = 8;
const PARTY_GAP = 11;

/** Pin measured section grid (FG_HBL_FORMAT_10 / MAGICLOGISYS share the face). */
const PAGE_LEFT = 20;
const PAGE_RIGHT = 575;
const COL_DIVIDER_X = 299.5;
const SECTION_TH = 0.55;

/**
 * Restore party / routing / cargo / particulars rules after branding + value
 * wipes nick them (same pattern as strokeFgHblHkgSectionGrid).
 */
export function strokeFgHblMagiclogisysSectionGrid(page: PDFPage): void {
  const color = INK;
  const th = SECTION_TH;
  const h = (y: number, x1: number, x2: number) =>
    page.drawLine({
      start: { x: x1, y },
      end: { x: x2, y },
      thickness: th,
      color,
    });
  const v = (x: number, y1: number, y2: number) =>
    page.drawLine({
      start: { x, y: Math.min(y1, y2) },
      end: { x, y: Math.max(y1, y2) },
      thickness: th,
      color,
    });

  // Internal section rules only — do not invent a second full-page outer box
  // (pin outer already lives in face.lines; restroking it doubles the page frame).

  // Party | issuer divider (through cargo header top).
  v(COL_DIVIDER_X, 480, 822);

  // Left party stack.
  h(797.5, PAGE_LEFT, 299);
  h(713.5, PAGE_LEFT, 300);
  h(640.5, PAGE_LEFT, 300);
  h(566.5, PAGE_LEFT, 300);
  h(536.5, PAGE_LEFT, 300);

  // Right issuer / legal floors.
  h(662, COL_DIVIDER_X, PAGE_RIGHT);
  h(594, COL_DIVIDER_X, PAGE_RIGHT);

  // Routing / cargo bands (full width).
  h(507.5, PAGE_LEFT, PAGE_RIGHT);
  h(480.5, PAGE_LEFT, PAGE_RIGHT);
  h(457.5, PAGE_LEFT, PAGE_RIGHT);

  // Particulars footer band.
  h(153, PAGE_LEFT, PAGE_RIGHT);
  h(125.5, PAGE_LEFT, PAGE_RIGHT);
  v(156.5, 126, 153);
  v(295.5, 126, 153);
  v(434.5, 126, 153);
}

function withUnit(value: string, unit: string): string {
  return hblWithUnit(value, unit);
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
  const raw = hblPrintable(values.containerNo || '');
  const type = hblPrintable(values.containerType || '');
  const sealFromValues = hblPrintable(values.sealNo || '');
  const sealMatch = raw.match(/\bSEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const seal = sealFromValues || (sealMatch ? hblPrintable(sealMatch[1] || '') : '');
  const withoutSeal = raw.replace(/\s*\/?\s*SEAL\s*NO\.?\s*:?\s*.+$/i, '').trim();
  const withoutType = type
    ? withoutSeal.replace(new RegExp(`\\s*\\/?\\s*${type.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'ig'), '')
    : withoutSeal;

  const numbers = withoutType
    .split(/[,;/|]+/)
    .map((part) => hblPrintable(part))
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
 * FG_HBL_MAGICLOGISYS / FG_HBL_FORMAT_10 (Jasper 10) Multimodal Transport Document —
 * pin-anchor stamps. FORMAT_10 measured face shares the Magic MTD pin grid.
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
  if (!/^(FG_HBL_MAGICLOGISYS|FG_HBL_FORMAT_10)$/i.test(face.code) || !data.entityBound) return;

  const stamp = (x: number, y: number, text: string | undefined, size: number, maxWidth: number) =>
    hblPutLine(page, fonts, frame, x, y, text, size, maxWidth);

  // Value-only wipes (inset) — keep printed labels; section grid restored at end.
  hblWipe(page, 22, 748, 270, 34, frame); // consignor values
  hblWipe(page, 22, 648, 270, 52, frame); // consignee values
  // Issuer: company + address under logo — stay clear of logo bottom (~743) and H 662.
  hblWipe(page, 330, 712, 230, 28, frame);
  hblWipe(page, 380, 805, 180, 16, frame); // B/L value
  hblWipe(page, 22, 540, 275, 14, frame); // acceptance / loading
  hblWipe(page, 22, 508, 275, 14, frame); // discharge / delivery
  hblWipe(page, 22, 482, 140, 14, frame); // vessel
  hblWipe(page, 22, 380, 145, 72, frame); // container / marks body
  hblWipe(page, 168, 370, 245, 82, frame); // packages / goods
  hblWipe(page, 418, 420, 145, 38, frame); // weight / measurement
  hblWipe(page, 22, 125, 118, 16, frame);
  hblWipe(page, 152, 125, 98, 16, frame);
  hblWipe(page, 292, 125, 98, 16, frame);
  hblWipe(page, 422, 125, 98, 16, frame);

  const rawBl = String(values.hblNo || '').trim();
  const docNo =
    rawBl && !/^JB/i.test(rawBl) && !/\bJOB\b/i.test(rawBl) ? rawBl : '';
  if (docNo) stamp(385, 810.8, docNo, 10, 180);

  const shipperJoined = (data.shipperLines || []).map(hblPrintable).filter(Boolean).join(' ');
  hblPutWrapped(page, fonts, frame, 23, 777.3, shipperJoined, PARTY_SIZE, 268, 5, PARTY_GAP, {
    wipeCeiling: 786,
    floorY: 718,
  });

  const consigneeJoined = (data.consigneeLines || []).map(hblPrintable).filter(Boolean).join(' ');
  hblPutWrapped(page, fonts, frame, 23, 695.3, consigneeJoined, PARTY_SIZE, 268, 5, PARTY_GAP, {
    wipeCeiling: 704,
    floorY: 645,
  });

  // Issuer under logo (pin: name @380,736.3; street @329.8,727.3; city @420,718.2).
  // Stay above legal "Taken in charge…" @655.8 / H 662. Full address wrap — never
  // hub-only / first-comma clip.
  // Address wipe must stay BELOW the company baseline; stamp the name LAST so a
  // tall address band cannot erase "KingFisher Wings Logistics" (looked truncated).
  const issuer = hblPrintable(data.companyName || '');
  const companyAddress = hblPrintable(data.companyAddress || '');
  if (companyAddress) {
    hblPutWrapped(page, fonts, frame, 330, 727.3, companyAddress, VALUE_SIZE, 230, 6, 9.5, {
      wipeCeiling: 734.5,
      floorY: 668,
    });
  }
  if (issuer) {
    hblPutWrapped(page, fonts, frame, 330, 736.3, issuer, VALUE_SIZE, 230, 2, 9.5, {
      wipeCeiling: 746,
      floorY: 720,
    });
  }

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

  const containerLines = containerDisplayLines(values);
  containerLines.forEach((line, i) => {
    const y = 448 - i * 11;
    if (y < 390) return;
    stamp(23, y, line, VALUE_SIZE, 148);
  });

  // Never echo marksFromJob container fallback beside the container stack.
  const marksLive = hblRealMarksOnly(values.marks || '', values.containerNo || '');
  if (marksLive) {
    hblPutWrapped(page, fonts, frame, 176.8, 448, marksLive, VALUE_SIZE, 58, 3, 11, {
      wipeCeiling: 456,
      floorY: 410,
    });
  }

  if (values.pieces) {
    stamp(170.7, 444.3, hblPackagesLine(values.pieces), VALUE_SIZE, 95);
  }
  if (values.packagesLine) stamp(235, 418.3, values.packagesLine, VALUE_SIZE, 170);
  const goods = hblPrintable(values.nature || values.commodity || values.cargo || '');
  if (goods) {
    hblPutWrapped(page, fonts, frame, 233, 397.3, goods, VALUE_SIZE, 175, 4, 11, {
      wipeCeiling: 416,
      floorY: 360,
    });
  }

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
  const issuePlace =
    values.executedAt ||
    hblPrintable((data.companyAddress || '').split(/[,\n]/).map((p) => p.trim()).filter(Boolean).pop() || '');
  if (issuePlace) stamp(436, 132.3, issuePlace, VALUE_SIZE, 100);

  strokeFgHblMagiclogisysSectionGrid(page);
}
