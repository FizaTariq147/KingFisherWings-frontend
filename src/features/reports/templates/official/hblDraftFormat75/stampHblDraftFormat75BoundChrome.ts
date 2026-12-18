import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { stampHblRpmRefMarksContainerBand } from '../hblShared/stampHblRpmRefCargoBand';
import { isHblDraftFormat75Code } from './hblDraftFormat75.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_962 logo under B/L chips (primary IMG cm; pin also paints a duplicate). */
export const FORMAT_75_LOGO_BOX = {
  x: 388,
  y: 714,
  width: 111.9,
  height: 54,
};

/** Pin DESTINATION AGENT label — restamp if agent wipes nick it. */
export const FORMAT_75_DESTINATION_AGENT_LABEL = {
  x: 303,
  y: 635.8,
  size: 8,
  maxW: 160,
};

/** Pin "As Agency" under logo / above Destination Agent. */
const AS_AGENCY = { x: 490, y: 648.4, size: 10, maxW: 80 };

/** SHIPPERS REFERENCE value (pin blank under label @789.2). */
const REF_VALUE = { x: 302, y: 775.2, size: 8, maxW: 125 };
const REF_WIPE = { x: 301, y: 772, width: 130, height: 12 };

/** B/L-NO. value (pin PLMAAJEA… @440,775.2). */
const BL_VALUE = { x: 440, y: 775.2, size: 8, maxW: 125 };
const BL_WIPE = { x: 439, y: 772, width: 130, height: 12 };

/** Routing clamps. */
const PLACE_RECEIPT = { x: 22, y: 550.5, size: 8, maxW: 270 };
const VESSEL = { x: 22, y: 522.5, size: 8, maxW: 130 };
const VOYAGE = { x: 163, y: 522.5, size: 8, maxW: 120 };
const POL = { x: 22, y: 494.4, size: 8, maxW: 130 };
const POD = { x: 162, y: 494.4, size: 8, maxW: 130 };
const POD_DELIVERY = { x: 302, y: 494.4, size: 8, maxW: 260 };

/** Cargo band (pin rpm_ref_962). */
const MARKS = { x: 23, y: 458.4, size: 8, maxW: 200 };
const PACKAGES = { x: 232, y: 458.4, size: 8, maxW: 210 };
const GROSS_WT = { x: 456.6, y: 458.4, size: 8, maxW: 115 };
const STC = { x: 232, y: 447.7, size: 8, maxW: 210 };
const CBM = { x: 504.6, y: 444.4, size: 8, maxW: 65 };
const CONTAINER = { x: 23, y: 415.6, size: 8, maxW: 200 };
const SEAL = { x: 23, y: 404.9, size: 8, maxW: 200 };
const FREIGHT_TERMS_1 = { x: 232, y: 426.3, size: 8, maxW: 210 };
const FREIGHT_TERMS_2 = { x: 232, y: 415.6, size: 8, maxW: 210 };
const FREIGHT_TERMS_3 = { x: 232, y: 404.9, size: 8, maxW: 210 };
/** Freight column value under FREIGHT: (pin FREIGHT PREPAID @161,167.4). */
const FREIGHT_PREPAID = { x: 161, y: 167.4, size: 8, maxW: 130 };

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
 * FORMAT_75: DESTINATION AGENT + As Agency unbound; BL/Ref + routing + cargo when bound.
 */
export function stampHblDraftFormat75BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat75Code(face.code)) return;

  put(page, fonts, frame, AS_AGENCY, 'As Agency', false);
  put(
    page,
    fonts,
    frame,
    FORMAT_75_DESTINATION_AGENT_LABEL,
    'DESTINATION AGENT:',
    false,
  );
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  if (!data.entityBound) return;

  const ref = printable(
    values.referenceNo || data.referenceNo || values.jobNumber || data.jobNumber || '',
  );
  if (ref) put(page, fonts, frame, REF_VALUE, ref, true);

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl, true);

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
    put(page, fonts, frame, POD_DELIVERY, pod, false);
  }

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      '',
  );
  if (vesselRaw) {
    // Pin splits "CMA CGM" / "9887" — try vessel before slash, voyage after.
    const slash = vesselRaw.indexOf('/');
    if (slash > 0) {
      put(page, fonts, frame, VESSEL, vesselRaw.slice(0, slash).trim(), false);
      put(page, fonts, frame, VOYAGE, vesselRaw.slice(slash + 1).trim(), false);
    } else {
      put(page, fonts, frame, VESSEL, vesselRaw, false);
    }
  }

  stampHblRpmRefMarksContainerBand(page, fonts, data, values, {
    marks: MARKS,
    packages: PACKAGES,
    stc: STC,
    grossWt: GROSS_WT,
    cbm: CBM,
    container: CONTAINER,
    seal: SEAL,
    freightTerms1: FREIGHT_TERMS_1,
    freightTerms2: FREIGHT_TERMS_2,
    freightTerms3: FREIGHT_TERMS_3,
    freightPrepaid: FREIGHT_PREPAID,
    containerFloorY: 380,
  }, frame);
}
