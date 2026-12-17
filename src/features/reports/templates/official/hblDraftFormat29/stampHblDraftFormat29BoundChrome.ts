import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import {
  hblFitWholeWords,
  hblPackagesLine,
  hblPrintable,
  hblPutWrapped,
  hblWithUnit,
  hblWipe,
} from '../hblShared/hblBoundText';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const CODE = 'HBL_DRAFT_REPORT_FORMAT_29';
const INK = rgb(0.05, 0.05, 0.08);

/** Pin value under "MTD / B/L.No:" (sample PLMAAJEA00081). */
const BL_SLOT = { x: 299.3, y: 768.5, size: 7.6, width: 200 };
/**
 * Pin label sits at y≈779.3 but that is flush under the cell top rule (~787) so
 * ascenders look sliced. Redraw slightly lower with room above the value.
 */
const BL_LABEL = { x: 299.3, y: 777.2, size: 7.6, text: 'MTD / B/L.No:' };
/** Under-BL horizontal (top of logo cell). */
const BL_CELL_FLOOR_Y = 764.8;
/** Pin value under "Job No:" (sample CEXP190150) — not the label row at y=664.7. */
const JOB_SLOT = { x: 299.3, y: 656.2, size: 7.6, width: 130 };
const JOB_LABEL = { x: 299.3, y: 664.7, size: 7.6, text: 'Job No:' };
const BOOKING_SLOT = { x: 441.1, y: 656.2, size: 7.6, width: 130 };
const BOOKING_LABEL = { x: 441.1, y: 664.7, size: 7.6, text: 'Booking No:' };
/** Logo / issuer cell floor (right of Consignee) — must survive branding + job wipes. */
const LOGO_CELL_FLOOR_Y = 671.8;
const JOB_ROW_FLOOR_Y = 649.6;
const COL_DIVIDER_X = 299.3;
const PAGE_RIGHT = 583;

const printable = hblPrintable;
const wipe = hblWipe;

function stamp(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  x: number,
  y: number,
  text: string,
  size: number,
  maxWidth: number,
  /** Keep wipe below this y so cell rules are not erased. */
  wipeCeiling?: number,
): void {
  const line = hblFitWholeWords(fonts.latin, text, size, maxWidth);
  if (!line) return;
  const wipeY = y - 1;
  let wipeH = size + 3;
  if (wipeCeiling != null && wipeY + wipeH > wipeCeiling - 0.5) {
    wipeH = Math.max(size + 1, wipeCeiling - 0.5 - wipeY);
  }
  wipe(page, x - 1, wipeY, maxWidth + 2, wipeH, frame);
  page.drawText(line, {
    x,
    y,
    size,
    font: fonts.latin,
    color: INK,
  });
}

function countryHint(raw: string): string {
  const v = printable(raw);
  if (!v) return '';
  const parts = v.split(',').map((p) => p.trim()).filter(Boolean);
  return parts[parts.length - 1] || v;
}

/** Pin top of Consignor / MTD row (title band floor). */
const CONSIGNOR_TOP_Y = 787;
const PAGE_LEFT = 15.5;
/** Pin Consignee top / Consignor floor (left column). */
const CONSIGNEE_TOP_Y = 718.3;

/** Restore logo-cell / Job-row / BL-cell / Consignor-top rules after org + party wipes. */
export function strokeHblDraftFormat29IssuerGrid(page: PDFPage): void {
  const color = INK;
  const th = 0.55;
  // Consignor cell top — party wipe from mis-anchored title-band slot nicks this.
  page.drawLine({
    start: { x: PAGE_LEFT, y: CONSIGNOR_TOP_Y },
    end: { x: COL_DIVIDER_X, y: CONSIGNOR_TOP_Y },
    thickness: th,
    color,
  });
  page.drawLine({
    start: { x: COL_DIVIDER_X, y: CONSIGNOR_TOP_Y },
    end: { x: PAGE_RIGHT, y: CONSIGNOR_TOP_Y },
    thickness: th,
    color,
  });
  // Consignee top / Consignor floor (left).
  page.drawLine({
    start: { x: PAGE_LEFT, y: CONSIGNEE_TOP_Y },
    end: { x: COL_DIVIDER_X, y: CONSIGNEE_TOP_Y },
    thickness: th,
    color,
  });
  page.drawLine({
    start: { x: COL_DIVIDER_X, y: BL_CELL_FLOOR_Y },
    end: { x: PAGE_RIGHT, y: BL_CELL_FLOOR_Y },
    thickness: th,
    color,
  });
  page.drawLine({
    start: { x: COL_DIVIDER_X, y: LOGO_CELL_FLOOR_Y },
    end: { x: PAGE_RIGHT, y: LOGO_CELL_FLOOR_Y },
    thickness: th,
    color,
  });
  page.drawLine({
    start: { x: COL_DIVIDER_X, y: JOB_ROW_FLOOR_Y },
    end: { x: PAGE_RIGHT, y: JOB_ROW_FLOOR_Y },
    thickness: th,
    color,
  });
  page.drawLine({
    start: { x: COL_DIVIDER_X, y: JOB_ROW_FLOOR_Y },
    end: { x: COL_DIVIDER_X, y: CONSIGNOR_TOP_Y },
    thickness: th,
    color,
  });
}

/** Pin Place and Date / Pages boxes (signature wipe often erases y≈83.2 + x≈447). */
const PLACE_DATE_TOP_Y = 107.1;
const PLACE_DATE_FLOOR_Y = 83.2;
const PLACE_DATE_LEFT_X = 299.3;
const PAGES_DIVIDER_X = 447.1;

export function strokeHblDraftFormat29PlaceDatePagesGrid(page: PDFPage): void {
  const color = INK;
  const th = 0.55;
  // Top of Place and Date + Pages row.
  page.drawLine({
    start: { x: PLACE_DATE_LEFT_X, y: PLACE_DATE_TOP_Y },
    end: { x: PAGE_RIGHT, y: PLACE_DATE_TOP_Y },
    thickness: th,
    color,
  });
  // Floor under labels (above FOR {org} signature band).
  page.drawLine({
    start: { x: PLACE_DATE_LEFT_X, y: PLACE_DATE_FLOOR_Y },
    end: { x: PAGE_RIGHT, y: PLACE_DATE_FLOOR_Y },
    thickness: th,
    color,
  });
  // Left of Place and Date.
  page.drawLine({
    start: { x: PLACE_DATE_LEFT_X, y: PLACE_DATE_FLOOR_Y },
    end: { x: PLACE_DATE_LEFT_X, y: PLACE_DATE_TOP_Y },
    thickness: th,
    color,
  });
  // Place and Date | Pages divider.
  page.drawLine({
    start: { x: PAGES_DIVIDER_X, y: PLACE_DATE_FLOOR_Y },
    end: { x: PAGES_DIVIDER_X, y: PLACE_DATE_TOP_Y },
    thickness: th,
    color,
  });
  // Right edge of Pages (meets outer frame).
  page.drawLine({
    start: { x: PAGE_RIGHT, y: PLACE_DATE_FLOOR_Y },
    end: { x: PAGE_RIGHT, y: PLACE_DATE_TOP_Y },
    thickness: th,
    color,
  });
}

/** Restore routing + footer particulars cell rules after cargo/routing wipes. */
export function strokeHblDraftFormat29RoutingGrid(page: PDFPage): void {
  const color = INK;
  const th = 0.55;
  const h = (y: number, x1: number, x2: number) =>
    page.drawLine({ start: { x: x1, y }, end: { x: x2, y }, thickness: th, color });
  const v = (x: number, y1: number, y2: number) =>
    page.drawLine({
      start: { x, y: Math.min(y1, y2) },
      end: { x, y: Math.max(y1, y2) },
      thickness: th,
      color,
    });
  const left = PAGE_LEFT;
  const mid = COL_DIVIDER_X;
  const right = PAGE_RIGHT;
  // Place of Receipt / POL / Country / Carrier Ref row.
  h(581, left, mid);
  h(581, mid, right);
  h(552, left, 158.5);
  h(552, 158.5, mid);
  h(552, mid, 428.7);
  h(552, 428.7, right);
  // Vessel / POD / Delivery / Type of Move row.
  h(523.1, left, 158.5);
  h(523.1, 158.5, mid);
  h(523.1, mid, 428.7);
  h(523.1, 428.7, right);
  v(158.2, 522.8, 580.7);
  v(mid, 522.8, 580.7);
  v(428.4, 522.8, 580.7);
  // Packages received / SOB / Freight payable / Originals.
  h(201.9, left, 158.5);
  h(201.9, 158.5, mid);
  h(193.3, mid, right);
  h(164.4, left, mid);
  h(164.4, mid, right);
  v(158.2, 164.7, 202.1);
  v(mid, 164.7, 202.1);
  v(428.4, 164.7, 193.1);
}

/**
 * Format-29 pin: BL under MTD/B/L.No; Job + Booking; routing + cargo value bands.
 * Measured fieldSlots only cover consignee/job/notify/reference — never routing.
 */
export function stampHblDraftFormat29BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number] | undefined,
  face: Pick<OfficialMeasuredFace, 'code'>,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (face.code.toUpperCase() !== CODE || !data.entityBound) return;

  const rawBl = String(values.hblNo || '').trim();
  // Reject job-number lookalikes (JB… / JOB/…) — not every string that contains "JOB".
  const looksLikeJobNo = /^(JB|JOB[/-\s])/i.test(rawBl);
  const docNo = rawBl && !looksLikeJobNo ? rawBl : '';
  // Clear pin sample BL + pinched label band, stamp value, then redraw label last
  // so value wipe cannot slice "MTD / B/L.No:" again.
  wipe(page, BL_LABEL.x - 1, BL_SLOT.y - 1, 220, BL_LABEL.y - BL_SLOT.y + BL_LABEL.size + 2, frame);
  if (docNo) {
    stamp(
      page,
      fonts,
      frame,
      BL_SLOT.x,
      BL_SLOT.y,
      docNo,
      BL_SLOT.size,
      BL_SLOT.width,
      BL_LABEL.y,
    );
  }
  page.drawText(BL_LABEL.text, {
    x: BL_LABEL.x,
    y: BL_LABEL.y,
    size: BL_LABEL.size,
    font: fonts.latin,
    color: INK,
  });

  const job = String(values.jobNumber || '').trim();
  if (job) {
    // Value cell only — never wipe up through logo-cell floor @ 671.8.
    stamp(
      page,
      fonts,
      frame,
      JOB_SLOT.x,
      JOB_SLOT.y,
      job,
      JOB_SLOT.size,
      JOB_SLOT.width,
      LOGO_CELL_FLOOR_Y,
    );
    // Ocean-HBL glyph skip can drop "Job No:" — restore the pin label.
    page.drawText(JOB_LABEL.text, {
      x: JOB_LABEL.x,
      y: JOB_LABEL.y,
      size: JOB_LABEL.size,
      font: fonts.latin,
      color: INK,
    });
  }

  const booking = printable(values.bookingNo || data.bookingNo || '');
  if (booking) {
    stamp(
      page,
      fonts,
      frame,
      BOOKING_SLOT.x,
      BOOKING_SLOT.y,
      booking,
      BOOKING_SLOT.size,
      BOOKING_SLOT.width,
      LOGO_CELL_FLOOR_Y,
    );
    page.drawText(BOOKING_LABEL.text, {
      x: BOOKING_LABEL.x,
      y: BOOKING_LABEL.y,
      size: BOOKING_LABEL.size,
      font: fonts.latin,
      color: INK,
    });
  }

  // Value-row wipes only — never erase label baselines (573.9 / 544.9 / 516 / 511).
  // Row 1 values sit under Place of Receipt labels; floor is H 552.
  wipe(page, 15.5, 553, 140, 14, frame);
  wipe(page, 158.3, 553, 138, 14, frame);
  wipe(page, 299.3, 553, 126, 14, frame);
  wipe(page, 428.4, 553, 150, 14, frame);
  // Row 2 values under Vessel / POD / Delivery / Type; floor H 523.1.
  wipe(page, 15.5, 524, 140, 14, frame);
  wipe(page, 158.3, 524, 138, 14, frame);
  wipe(page, 299.3, 524, 126, 14, frame);
  wipe(page, 428.4, 524, 150, 14, frame);
  // Cargo value body (below Marks / Description headers @516/511).
  wipe(page, 15.5, 430, 138, 62, frame);
  wipe(page, 157.4, 430, 82, 62, frame);
  wipe(page, 242.5, 430, 195, 62, frame);
  wipe(page, 441.1, 430, 135, 62, frame);
  // Footer value row under packages / SOB / freight payable / originals.
  wipe(page, 15.5, 170, 140, 12, frame);
  wipe(page, 158.3, 170, 138, 12, frame);
  wipe(page, 299.3, 170, 126, 12, frame);
  wipe(page, 428.4, 170, 150, 12, frame);

  const receipt = printable(
    values.placeOfReceipt || data.placeOfReceipt || values.pol || data.pol || '',
  );
  const loading = printable(
    values.portOfLoading || data.portOfLoading || values.pol || data.pol || '',
  );
  const discharge = printable(
    values.portOfDischarge || data.portOfDischarge || values.pod || data.pod || '',
  );
  const delivery = printable(
    values.placeOfDelivery || data.placeOfDelivery || values.pod || data.pod || '',
  );
  const vessel = printable(
    values.vesselFlight ||
      data.vesselFlight ||
      values.flightDate ||
      values.carrier ||
      data.carrier ||
      '',
  );
  const originCountry = countryHint(loading || receipt);
  const masterRef = printable(
    values.referenceNo || data.referenceNo || values.mawbNo || data.mawbNo || '',
  );
  const move = printable(values.loadType || data.loadType || '');
  const marks = printable(values.marks || data.marks || '');
  const containers = printable(values.containerNo || data.containerNo || '')
    .replace(/\s*\/?\s*SEAL\s*NO\.?\s*:?\s*.+$/i, '')
    .split(/[,;/|]+/)
    .map((p) => printable(p))
    .filter(Boolean);
  const pieces = printable(values.pieces || data.pieces || '');
  const goods = printable(
    values.commodity ||
      data.commodity ||
      values.nature ||
      data.nature ||
      values.cargo ||
      '',
  );
  const gross = printable(values.grossWeight || data.grossWeight || '');
  const meas = printable(values.measurement || data.chargeableWeight || '');
  const net = printable(values.netWeight || data.netWeight || '');
  const freight = printable(
    values.freightTermsNote ||
      data.freightTermsNote ||
      values.prepaidMark ||
      data.prepaidMark ||
      '',
  );
  const freightAt = printable(values.freightPayableAt || data.freightPayableAt || '');
  const onboard = printable(values.shippedOnBoardDate || data.shippedOnBoardDate || '');
  const originals = printable(values.numberOfBls || data.numberOfBls || '');
  const SIZE = 7.6;

  // Routing cells are ~13pt tall (label → floor) — single-line whole-word fit only.
  // Ceiling keeps wipe under the label baseline so labels stay readable.
  const R1_LABEL_Y = 573.9;
  const R1_VALUE_Y = 565.4;
  const R2_LABEL_Y = 544.9;
  const R2_VALUE_Y = 536.4;

  if (receipt) {
    stamp(page, fonts, frame, 15.5, R1_VALUE_Y, receipt, SIZE, 138, R1_LABEL_Y);
  }
  if (loading) {
    stamp(page, fonts, frame, 158.3, R1_VALUE_Y, loading, SIZE, 135, R1_LABEL_Y);
  }
  if (originCountry) {
    stamp(page, fonts, frame, 299.3, R1_VALUE_Y, originCountry, SIZE, 120, R1_LABEL_Y);
  }
  if (masterRef) {
    stamp(page, fonts, frame, 428.4, R1_VALUE_Y, masterRef, SIZE, 145, R1_LABEL_Y);
  }

  if (vessel) {
    stamp(page, fonts, frame, 15.5, R2_VALUE_Y, vessel, SIZE, 138, R2_LABEL_Y);
  }
  if (discharge) {
    stamp(page, fonts, frame, 158.3, R2_VALUE_Y, discharge, SIZE, 135, R2_LABEL_Y);
  }
  if (delivery) {
    stamp(page, fonts, frame, 299.3, R2_VALUE_Y, delivery, SIZE, 120, R2_LABEL_Y);
  }
  if (move) {
    stamp(page, fonts, frame, 428.4, R2_VALUE_Y, move, SIZE, 145, R2_LABEL_Y);
  }

  // Restore routing labels if any value wipe nicked them.
  const restoreLabel = (x: number, y: number, text: string) => {
    page.drawText(text, { x, y, size: SIZE, font: fonts.latin, color: INK });
  };
  restoreLabel(15.5, R1_LABEL_Y, 'Place of Receipt:');
  restoreLabel(158.3, R1_LABEL_Y, 'Port of Loading:');
  restoreLabel(299.3, R1_LABEL_Y, 'Country of Origin:');
  restoreLabel(428.4, R1_LABEL_Y, 'Carrier Reference No:');
  restoreLabel(15.5, R2_LABEL_Y, 'Vessel Name / Voy:');
  restoreLabel(158.3, R2_LABEL_Y, 'Port of Discharge:');
  restoreLabel(299.3, R2_LABEL_Y, 'Final place of delivery:');
  restoreLabel(428.4, R2_LABEL_Y, 'Type of Move:');

  // Cargo: one Marks/Container column (no overlapping container stack on marks wrap).
  const marksBlock = [marks, ...containers].filter(Boolean).join('\n') || containers.join('\n');
  if (marksBlock) {
    hblPutWrapped(page, fonts, frame, 15.5, 490.4, marksBlock.replace(/\n/g, ' '), SIZE, 135, 5, 9, {
      wipeCeiling: 507,
      floorY: 435,
    });
  }
  if (pieces) stamp(page, fonts, frame, 157.4, 490.4, hblPackagesLine(pieces), SIZE, 80, 507);
  if (goods) {
    hblPutWrapped(page, fonts, frame, 242.5, 490.4, goods, SIZE, 190, 4, 9, {
      wipeCeiling: 507,
      floorY: 455,
    });
  }
  if (freight) stamp(page, fonts, frame, 242.5, 448, freight, SIZE, 190, 455);
  if (gross) stamp(page, fonts, frame, 441.1, 490.4, hblWithUnit(gross, 'KGS'), SIZE, 65, 507);
  if (meas) stamp(page, fonts, frame, 512.1, 490.4, hblWithUnit(meas, 'CBM'), SIZE, 55, 507);
  if (net) stamp(page, fonts, frame, 441.1, 439.4, hblWithUnit(net, 'KGS'), SIZE, 65, 464);

  // Restore cargo column headers.
  restoreLabel(15.5, 516.0, 'Marks and Numbers/');
  restoreLabel(15.5, 507.5, 'Container Nos:');
  restoreLabel(157.4, 516.0, 'Number and');
  restoreLabel(157.4, 507.5, 'kind of Packages:');
  restoreLabel(242.5, 511.4, 'Description of Goods');
  restoreLabel(441.1, 511.4, 'Gross Weight:');
  restoreLabel(512.1, 511.4, 'Measurement');
  restoreLabel(441.1, 464.9, 'Net Weight');

  // Footer particulars row.
  if (pieces) stamp(page, fonts, frame, 15.5, 177.7, hblPackagesLine(pieces), SIZE, 130, 186);
  if (onboard) stamp(page, fonts, frame, 158.3, 177.7, onboard, SIZE, 130, 186);
  if (freightAt) stamp(page, fonts, frame, 299.3, 177.7, freightAt, SIZE, 120, 186);
  if (originals) stamp(page, fonts, frame, 428.4, 177.7, originals, SIZE, 100, 186);

  strokeHblDraftFormat29IssuerGrid(page);
  strokeHblDraftFormat29RoutingGrid(page);
}
