import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { stampHblRpmRefMarksContainerBand } from '../hblShared/stampHblRpmRefCargoBand';
import { isHblDraftFormat85Code } from './hblDraftFormat85.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1020 logo (IMG cm @408×760 124.29×60). */
export const FORMAT_85_LOGO_BOX = {
  x: 408,
  y: 760,
  width: 124.29,
  height: 60,
};

/** Pin "(8) FOR DELIVERY OF GOODS APPLY TO:" — restamp if agent wipes nick it. */
export const FORMAT_85_DELIVERY_AGENT_LABEL = {
  x: 310,
  y: 585.5,
  size: 8,
  maxW: 250,
};

/** Pin signature crumb — strip Deep Blue Ocean; no invented For/By org. */
const AS_AGENT = {
  x: 442,
  y: 42.7,
  size: 4,
  maxW: 130,
};

/** (4)/(5) Doc / B/L values sit ABOVE labels on this pin (@739.5). */
const DOC_VALUE = { x: 310, y: 739.5, size: 8, maxW: 125 };
const DOC_WIPE = { x: 308, y: 735, width: 128, height: 12 };
const BL_VALUE = { x: 448, y: 739.5, size: 8, maxW: 115 };
const BL_WIPE = { x: 446, y: 735, width: 120, height: 12 };

/** (6) REFERENCE NOS value under label @687.5. */
const REF_VALUE = { x: 310, y: 672, size: 8, maxW: 250 };
const REF_WIPE = { x: 308, y: 668, width: 255, height: 12 };

/**
 * Routing clamps — pin demo is scrambled (vessel in notify band, POL under
 * vessel label). Live values go into the correct numbered cells.
 */
const VESSEL = { x: 23, y: 513.5, size: 8, maxW: 250 };
const PLACE_RECEIPT = { x: 310, y: 513.5, size: 8, maxW: 250 };
const POL = { x: 23, y: 472.4, size: 8, maxW: 120 };
const POD = { x: 154, y: 472.4, size: 8, maxW: 140 };
const FINAL_DEST = { x: 310, y: 472.4, size: 8, maxW: 250 };

/** Cargo band (pin rpm_ref_1020). */
const MARKS = { x: 23, y: 443.4, size: 8, maxW: 120 };
const PACKAGES = { x: 158, y: 443.4, size: 8, maxW: 90 };
const STC = { x: 258, y: 443.4, size: 8, maxW: 170 };
const GROSS_WT = { x: 442, y: 443.4, size: 8, maxW: 70 };
const CBM = { x: 529, y: 443.4, size: 8, maxW: 40 };
const CONTAINER = { x: 23, y: 411.3, size: 8, maxW: 200 };
const SEAL = { x: 23, y: 400.6, size: 8, maxW: 200 };
const FREIGHT_TERMS_1 = { x: 258, y: 411.3, size: 8, maxW: 170 };
const FREIGHT_TERMS_2 = { x: 258, y: 400.6, size: 8, maxW: 170 };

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
 * FORMAT_85: FOR DELIVERY label + as-agent unbound;
 * Doc/BL/Ref + routing (correct cells) + cargo when bound
 * (hblDemoLeftover wipes pin cargo / scrambled routing demo).
 */
export function stampHblDraftFormat85BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat85Code(face.code)) return;

  put(
    page,
    fonts,
    frame,
    FORMAT_85_DELIVERY_AGENT_LABEL,
    '(8) FOR DELIVERY OF GOODS APPLY TO:',
    false,
  );
  put(
    page,
    fonts,
    frame,
    AS_AGENT,
    'as agent for and on behalf of the carrier by:',
    false,
  );
  wipe(page, DOC_WIPE.x, DOC_WIPE.y, DOC_WIPE.width, DOC_WIPE.height, frame);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);

  // Clear pin-scrambled routing demo band (vessel/POL/POD/dest cells).
  wipe(page, 22, 468, 265, 55, frame);
  wipe(page, 308, 468, 255, 55, frame);
  // Notify floor often holds pin vessel demo (EVERGREEN @546.5).
  wipe(page, 22, 540, 265, 28, frame);

  if (!data.entityBound) return;

  const ref = printable(
    values.referenceNo || data.referenceNo || values.jobNumber || data.jobNumber || '',
  );
  if (ref) {
    put(page, fonts, frame, DOC_VALUE, ref, true);
    put(page, fonts, frame, REF_VALUE, ref, false);
  }

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl, true);

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      '',
  );
  if (vesselRaw) {
    const slash = vesselRaw.indexOf('/');
    const vessel =
      slash > 0 ? vesselRaw.slice(0, slash).trim() : vesselRaw;
    const voyage = slash > 0 ? vesselRaw.slice(slash + 1).trim() : '';
    const vesselLine = voyage ? `${vessel} / ${voyage}` : vessel;
    put(page, fonts, frame, VESSEL, vesselLine, false);
  }

  const placeReceipt = printable(
    data.placeOfReceipt || values.placeOfReceipt || '',
  );
  if (placeReceipt) put(page, fonts, frame, PLACE_RECEIPT, placeReceipt, false);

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
    const finalDest = printable(
      data.placeOfDelivery || values.placeOfDelivery || pod,
    );
    put(page, fonts, frame, FINAL_DEST, finalDest, false);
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
    containerFloorY: 380,
  }, frame);
}
