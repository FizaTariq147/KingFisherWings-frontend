import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { stampHblRpmRefMarksContainerBand } from '../hblShared/stampHblRpmRefCargoBand';
import { isHblDraftFormat77Code } from './hblDraftFormat77.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1225 mid-right logo above Taken-in-charge (IMG cm). */
export const FORMAT_77_LOGO_BOX = {
  x: 331,
  y: 656,
  width: 236.14,
  height: 114,
};

/** Pin Delivery Agent Details label (bottom LEFT). */
export const FORMAT_77_DELIVERY_AGENT_LABEL = {
  x: 27,
  y: 90.5,
  size: 8,
  maxW: 140,
};

/** Pin (Authorised Signatory) under FOR. */
const AUTHORISED = { x: 464.7, y: 22.4, size: 8, maxW: 110 };

/** MTD No. value — pin label @380,790.4 with empty value; place after label. */
const MTD_VALUE = { x: 430, y: 790.4, size: 8, maxW: 135 };
const MTD_WIPE = { x: 428, y: 787, width: 140, height: 12 };

/** BOOKING NO. value (pin B/EXP… @470.2,776.5). */
const BOOKING_VALUE = { x: 470.2, y: 776.5, size: 8, maxW: 95 };
const BOOKING_WIPE = { x: 468, y: 773, width: 100, height: 12 };

/** Routing value slots — clamp long live strings into pin cells. */
const PLACE_RECEIPT = { x: 22, y: 553.5, size: 8, maxW: 118 };
const POL = { x: 146, y: 553.5, size: 8, maxW: 80 };
const VESSEL = { x: 22, y: 514.5, size: 7, maxW: 118 };
const POD = { x: 146, y: 514.5, size: 7, maxW: 80 };
const PLACE_DELIVERY = { x: 232, y: 513.5, size: 8, maxW: 90 };
const MOVE = { x: 331, y: 504.4, size: 8, maxW: 85 };

/** Cargo band (pin rpm_ref_1225). */
const CONTAINER = { x: 20, y: 455.4, size: 8, maxW: 100 };
const MARKS = { x: 123, y: 455.4, size: 8, maxW: 88 };
const STC = { x: 216, y: 455.4, size: 8, maxW: 220 };
const GROSS_TOP = { x: 466.7, y: 457.4, size: 8, maxW: 70 };
const CBM_TOP = { x: 544.1, y: 457.4, size: 8, maxW: 45 };
const SEAL = { x: 20, y: 444.7, size: 8, maxW: 100 };
const PACKAGES = { x: 20, y: 434, size: 8, maxW: 100 };
const FREIGHT_TERMS_1 = { x: 216, y: 434, size: 8, maxW: 220 };
const GROSS_LEFT = { x: 20, y: 423.3, size: 8, maxW: 100 };
const FREIGHT_TERMS_2 = { x: 216, y: 423.3, size: 8, maxW: 220 };
const CBM_LEFT = { x: 20, y: 412.6, size: 8, maxW: 100 };
const FREIGHT_TERMS_3 = { x: 216, y: 412.6, size: 8, maxW: 220 };
const FREIGHT_PREPAID = { x: 25, y: 105.5, size: 8, maxW: 100 };

const printable = hblPrintable;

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
  bold = false,
): void {
  const cleaned = printable(text);
  if (!cleaned) return;
  let size = slot.size;
  let line = hblFitWholeWords(fonts.latin, cleaned, size, slot.maxW);
  while (size > 5.5 && fonts.latin.widthOfTextAtSize(line, size) > slot.maxW) {
    size -= 0.25;
    line = hblFitWholeWords(fonts.latin, cleaned, size, slot.maxW);
  }
  if (!line) return;
  wipe(page, slot.x - 1, slot.y - 1, slot.maxW + 2, slot.size + 3, frame);
  page.drawText(line, {
    x: slot.x,
    y: slot.y,
    size: Math.max(5.5, size),
    font: bold && fonts.latinBold ? fonts.latinBold : fonts.latin,
    color: INK,
  });
}



/**
 * FORMAT_77: Delivery Agent Details + Authorised unbound;
 * MTD/BOOKING + routing + cargo when bound (logo painted via brandingSlots).
 */
export function stampHblDraftFormat77BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat77Code(face.code)) return;

  put(page, fonts, frame, FORMAT_77_DELIVERY_AGENT_LABEL, 'Delivery Agent Details', false);
  put(page, fonts, frame, AUTHORISED, '(Authorised Signatory)', false);
  wipe(page, MTD_WIPE.x, MTD_WIPE.y, MTD_WIPE.width, MTD_WIPE.height, frame);
  wipe(page, BOOKING_WIPE.x, BOOKING_WIPE.y, BOOKING_WIPE.width, BOOKING_WIPE.height, frame);

  if (!data.entityBound) return;

  const mtd = printable(values.hblNo || data.hblNo || '');
  if (mtd) put(page, fonts, frame, MTD_VALUE, mtd, true);

  const booking = printable(
    values.referenceNo || data.referenceNo || values.jobNumber || data.jobNumber || '',
  );
  if (booking) put(page, fonts, frame, BOOKING_VALUE, booking, false);

  const pol = printable(
    data.portOfLoading || values.portOfLoading || data.departure || values.departure || '',
  );
  if (pol) {
    put(page, fonts, frame, PLACE_RECEIPT, pol, false);
    put(page, fonts, frame, POL, pol, false);
  }

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      '',
  );
  if (pod) {
    put(page, fonts, frame, POD, pod, false);
    put(page, fonts, frame, PLACE_DELIVERY, pod, false);
  }

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      '',
  );
  if (vesselRaw) put(page, fonts, frame, VESSEL, vesselRaw, false);

  const move = printable(values.containerType || data.containerType || '');
  if (move) put(page, fonts, frame, MOVE, move, false);

  stampHblRpmRefMarksContainerBand(page, fonts, data, values, {
    marks: MARKS,
    packages: PACKAGES,
    stc: STC,
    grossWt: GROSS_TOP,
    cbm: CBM_TOP,
    container: CONTAINER,
    seal: SEAL,
    freightTerms1: FREIGHT_TERMS_1,
    freightTerms2: FREIGHT_TERMS_2,
    freightTerms3: FREIGHT_TERMS_3,
    freightPrepaid: FREIGHT_PREPAID,
    containerFloorY: 420,
  }, frame);
}
