import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type TextRun = OfficialMeasuredFace['pages'][number]['texts'][number];

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Formats that already stamp routing + cargo at fixed pin anchors.
 * Shared label-relative stamps must not double-paint these.
 */
const OWNS_ROUTING_CARGO =
  /^(HBL_DRAFT_REPORT_FORMAT_(6|23|25|26|29|1(?:1[4689]|2[027-9]|3\d|4\d))|FG_HBL_(MAGICLOGISYS|FORMAT_1|FORMAT_10|FORMAT_14|FORMAT_16|FORMAT_20|HKG))$/i;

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
  let wx = x;
  let wy = y;
  let ww = width;
  let wh = height;
  if (frame) {
    const inset = 1.25;
    wx = Math.max(wx, frame.left + inset);
    wy = Math.max(wy, frame.bottom + inset);
    ww = Math.min(ww, Math.max(2, frame.right - inset - wx));
    wh = Math.min(wh, Math.max(2, frame.top - inset - wy));
  }
  page.drawRectangle({
    x: wx,
    y: wy,
    width: Math.max(2, ww),
    height: Math.max(2, wh),
    color: rgb(1, 1, 1),
  });
}

function put(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  x: number,
  y: number,
  text: string,
  size: number,
  maxWidth: number,
): void {
  const value = printable(text);
  if (!value) return;
  const words = value.split(/\s+/).filter(Boolean);
  let line = value;
  if (fonts.latin.widthOfTextAtSize(value, size) > maxWidth && words.length > 1) {
    line = '';
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (line && fonts.latin.widthOfTextAtSize(next, size) > maxWidth) break;
      line = next;
    }
  } else {
    while (line.length > 1 && fonts.latin.widthOfTextAtSize(line, size) > maxWidth) {
      const breakAt = Math.max(line.lastIndexOf('-'), line.lastIndexOf('/'), line.lastIndexOf('_'));
      line = breakAt > 4 ? line.slice(0, breakAt) : line.slice(0, -1);
    }
  }
  if (!line) return;
  wipe(page, x - 1, y - 1, maxWidth + 2, size + 3, frame);
  page.drawText(line, {
    x,
    y,
    size,
    font: fonts.latin,
    color: INK,
  });
}

function findLabel(facePage: OfficialMeasuredFace['pages'][number], re: RegExp): TextRun | undefined {
  return facePage.texts
    .filter((run) => re.test(String(run[0] || '').trim()))
    .sort((a, b) => (b[2] || 0) - (a[2] || 0) || (a[1] || 0) - (b[1] || 0))[0];
}

function withUnit(value: string, unit: string): string {
  const v = printable(value);
  if (!v) return '';
  return new RegExp(unit, 'i').test(v) ? v : `${v} ${unit}`;
}

function packagesLine(raw: string): string {
  const v = printable(raw);
  if (!v) return '';
  return /PACKAGES|CTN|PKGS|PCS|CARTONS/i.test(v) ? v : `${v} PACKAGES`;
}

/**
 * Label-relative routing + cargo for sparse HBL / FG_HBL measured faces.
 * Skips formats that already own full pin-anchor chrome.
 */
export function stampHblLabeledRoutingCargo(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number] | undefined,
  face: Pick<OfficialMeasuredFace, 'code' | 'widthPt'>,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!data.entityBound || !facePage) return;
  if (!/^(HBL_|FG_HBL_)/i.test(face.code)) return;
  if (OWNS_ROUTING_CARGO.test(face.code)) return;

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
  const marks = printable(values.marks || data.marks || values.containerNo || '');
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
  const booking = printable(values.bookingNo || data.bookingNo || '');
  const masterRef = printable(values.referenceNo || data.referenceNo || values.mawbNo || '');
  const move = printable(values.loadType || data.loadType || '');

  const stampBelow = (labelRe: RegExp, text: string, maxWidth = 130) => {
    if (!text) return;
    const label = findLabel(facePage, labelRe);
    if (!label) return;
    const lx = label[1] || 0;
    const ly = label[2] || 0;
    const size = (label[3] as number | undefined) || 7.5;
    // Prefer value row under the label (HBL routing pins).
    put(page, fonts, frame, lx, ly - (size + 1), text, size, maxWidth);
  };

  stampBelow(/^Place of Receipt\b/i, receipt, 140);
  // Place of acceptance = receipt (not delivery) — Format 26 pin has both cells.
  stampBelow(/^(?:Date\s*&\s*)?Place of [Aa]cceptance\b/i, receipt, 140);
  stampBelow(/^Port of Loading\b/i, loading, 140);
  stampBelow(/^Port of Discharge\b/i, discharge, 140);
  stampBelow(/^(?:Final\s+place of delivery|Place of Delivery)\b/i, delivery, 140);
  stampBelow(/^(?:Vessel(?:\s*Name)?(?:\s*\/\s*Voy(?:age|age No\.?)?)?|Ocean Vessel)\b/i, vessel, 140);
  stampBelow(/^Type of Move\b/i, move, 100);
  stampBelow(/^(?:Carrier Reference|Export References?|Booking\s*No)\b/i, booking || masterRef, 120);
  stampBelow(/^Marks(?:\s+and\s+Numbers)?/i, marks, 120);
  stampBelow(/^(?:Number and(?:\s+kind of)?\s*Packages|No\.?\s*of\s*(?:Packages|Pkgs))\b/i, packagesLine(pieces), 120);
  stampBelow(/^(?:Description of Goods|Particulars|Nature and Quantity)\b/i, goods, 200);
  stampBelow(/^Gross Weight\b/i, withUnit(gross, 'KGS'), 90);
  stampBelow(/^Measurement\b/i, withUnit(meas, 'CBM'), 70);
  stampBelow(/^Net Weight\b/i, withUnit(net, 'KGS'), 90);
  stampBelow(/^Freight Payable at\b/i, freightAt, 120);
  stampBelow(/^(?:Shipped on board date|Onboard Date)\b/i, onboard, 120);
  stampBelow(/^No of originals\b/i, originals, 40);
  // Freight terms often sit under Description of Goods on ocean BL pins.
  if (freight) {
    const desc = findLabel(facePage, /^Description of Goods\b/i);
    if (desc) {
      const size = (desc[3] as number | undefined) || 7.5;
      put(
        page,
        fonts,
        frame,
        desc[1] || 0,
        (desc[2] || 0) - (size + 1) * 3,
        freight,
        size,
        200,
      );
    }
  }
}

export function hblOwnsRoutingCargoChrome(code: string): boolean {
  return OWNS_ROUTING_CARGO.test(code);
}
