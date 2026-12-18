import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { stampHblRpmRefMarksContainerBand } from '../hblShared/stampHblRpmRefCargoBand';
import { isHblDraftFormat83Code } from './hblDraftFormat83.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_1001 has NO logo image — keep null in brandingSlots.
 * Exported constant documents the intentional empty slot for tests.
 */
export const FORMAT_83_LOGO_BOX = null;

/** Pin DRAFT watermark beside Particulars / above freight (rpm_ref_1001). */
const DRAFT_MARK = { x: 534.4, y: 156.1, size: 11, maxW: 55 };

/** Pin Delivery Agent label — restamp if agent wipes nick it. */
export const FORMAT_83_DELIVERY_AGENT_LABEL = {
  x: 304,
  y: 566.5,
  size: 8,
  maxW: 120,
};

/** Pin Authorised Signatory under For line. */
const AUTHORISED = { x: 466.4, y: 34.5, size: 8, maxW: 110 };

/** MTD Number value (pin PLMAAJEA… @465.5,791.5). */
const MTD_VALUE = { x: 465.5, y: 791.5, size: 8, maxW: 100 };
const MTD_WIPE = { x: 464, y: 788, width: 105, height: 12 };

/** Shipment Reference value row under chip (pin blank; stamp live when bound). */
const REF_VALUE = { x: 465.5, y: 780.5, size: 8, maxW: 100 };
const REF_WIPE = { x: 464, y: 777, width: 105, height: 12 };

/** Routing value clamps (pin rpm_ref_1001). */
const VESSEL = { x: 22, y: 519.5, size: 7, maxW: 85 };
const VOYAGE = { x: 112, y: 519.5, size: 7, maxW: 44 };
const POL = { x: 164, y: 518.5, size: 8, maxW: 130 };
const POD = { x: 22, y: 481.4, size: 8, maxW: 130 };
const PLACE_DELIVERY = { x: 164, y: 481.4, size: 8, maxW: 130 };

/** Cargo band (pin rpm_ref_1001). */
const CONTAINER = { x: 23, y: 432.4, size: 8, maxW: 95 };
const MARKS = { x: 123, y: 432.4, size: 8, maxW: 85 };
const STC = { x: 216, y: 432.4, size: 8, maxW: 210 };
const GROSS_TOP = { x: 451.1, y: 432.4, size: 8, maxW: 70 };
const CBM_TOP = { x: 544.1, y: 432.4, size: 8, maxW: 45 };
const SEAL = { x: 23, y: 421.7, size: 8, maxW: 95 };
const FREIGHT_TERMS_1 = { x: 216, y: 411, size: 8, maxW: 210 };
const PACKAGES = { x: 23, y: 389.6, size: 8, maxW: 95 };
const FREIGHT_TERMS_2 = { x: 216, y: 400.3, size: 8, maxW: 210 };
const FREIGHT_TERMS_3 = { x: 216, y: 389.6, size: 8, maxW: 210 };
const GROSS_LEFT = { x: 23, y: 378.9, size: 8, maxW: 95 };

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
 * FORMAT_83: DRAFT + Delivery Agent + Authorised unbound;
 * MTD/Ref + routing + cargo when bound (pin has no logo).
 */
export function stampHblDraftFormat83BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat83Code(face.code)) return;

  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  put(page, fonts, frame, FORMAT_83_DELIVERY_AGENT_LABEL, 'Delivery Agent', true);
  put(page, fonts, frame, AUTHORISED, 'Authorised Signatory', false);
  wipe(page, MTD_WIPE.x, MTD_WIPE.y, MTD_WIPE.width, MTD_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);

  if (!data.entityBound) return;

  const mtd = printable(values.hblNo || data.hblNo || '');
  if (mtd) put(page, fonts, frame, MTD_VALUE, mtd, true);

  const ref = printable(
    values.referenceNo || data.referenceNo || values.jobNumber || data.jobNumber || '',
  );
  if (ref) put(page, fonts, frame, REF_VALUE, ref, false);

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      '',
  );
  if (vesselRaw) {
    const parts = vesselRaw.split(/\s*\/\s*/);
    put(page, fonts, frame, VESSEL, (parts[0] || vesselRaw), false);
    if (parts[1]) put(page, fonts, frame, VOYAGE, parts[1], false);
  }

  const pol = printable(
    data.portOfLoading || values.portOfLoading || data.departure || values.departure || '',
  );
  if (pol) put(page, fonts, frame, POL, pol, false);

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      '',
  );
  if (pod) {
    put(page, fonts, frame, POD, pod, false);
    const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || pod);
    put(page, fonts, frame, PLACE_DELIVERY, delivery, false);
  }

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
    containerFloorY: 390,
  }, frame);
}
