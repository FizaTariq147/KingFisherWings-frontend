import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { stampHblRpmRefMarksContainerBand } from '../hblShared/stampHblRpmRefCargoBand';
import { isHblDraftFormat87Code } from './hblDraftFormat87.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1025 logo (IMG cm @362×702 149.14×72) mid-right above Delivery Agent. */
export const FORMAT_87_LOGO_BOX = {
  x: 362,
  y: 702,
  width: 149.14,
  height: 72,
};

/** Pin "DELIVERY AGENT" — restamp if agent wipes nick it. */
export const FORMAT_87_DELIVERY_AGENT_LABEL = {
  x: 302,
  y: 542.5,
  size: 7,
  maxW: 250,
};

/** DOCUMENTS NO. / BILL OF LADING NO. values under labels @793.2. */
const DOC_VALUE = { x: 302, y: 780.2, size: 7, maxW: 125 };
const DOC_WIPE = { x: 300, y: 776, width: 130, height: 12 };
const BL_VALUE = { x: 438, y: 780.2, size: 7, maxW: 125 };
const BL_WIPE = { x: 436, y: 776, width: 130, height: 12 };

/** Routing clamps (pin rpm_ref_1025). */
const PLACE_RECEIPT = { x: 163, y: 531.5, size: 7, maxW: 125 };
const VESSEL = { x: 24, y: 496.5, size: 7, maxW: 125 };
const POL = { x: 164, y: 496.5, size: 7, maxW: 125 };
const POD = { x: 24, y: 461.5, size: 7, maxW: 125 };
const PLACE_DELIVERY = { x: 164, y: 461.5, size: 7, maxW: 125 };

/** Cargo band (pin rpm_ref_1025). */
const MARKS = { x: 23, y: 418.5, size: 7, maxW: 100 };
const PACKAGES = { x: 133, y: 418.5, size: 7, maxW: 65 };
const STC = { x: 203, y: 407.5, size: 7, maxW: 230 };
const GROSS_WT = { x: 454, y: 407.5, size: 7, maxW: 70 };
const CBM = { x: 534, y: 407.5, size: 7, maxW: 40 };
const CONTAINER = { x: 23, y: 390.4, size: 7, maxW: 165 };
const CONTAINER_TYPE = { x: 23, y: 381, size: 7, maxW: 100 };
const SEAL = { x: 23, y: 371.6, size: 7, maxW: 165 };
const FREIGHT_TERMS_1 = { x: 203, y: 388.8, size: 7, maxW: 230 };
const FREIGHT_TERMS_2 = { x: 203, y: 379.4, size: 7, maxW: 230 };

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
 * FORMAT_87: Delivery Agent label unbound; Doc/BL + routing + cargo when bound
 * (hblDemoLeftover wipes pin demo).
 */
export function stampHblDraftFormat87BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat87Code(face.code)) return;

  put(
    page,
    fonts,
    frame,
    FORMAT_87_DELIVERY_AGENT_LABEL,
    'DELIVERY AGENT',
    false,
  );
  wipe(page, DOC_WIPE.x, DOC_WIPE.y, DOC_WIPE.width, DOC_WIPE.height, frame);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  if (!data.entityBound) return;

  const doc = printable(
    values.referenceNo ||
      data.referenceNo ||
      values.jobNumber ||
      data.jobNumber ||
      '',
  );
  if (doc) put(page, fonts, frame, DOC_VALUE, doc, true);

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl, true);

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      values.vesselFlight ||
      data.vesselFlight ||
      '',
  );
  if (vesselRaw) {
    const slash = vesselRaw.indexOf('/');
    const vessel = slash > 0 ? vesselRaw.slice(0, slash).trim() : vesselRaw;
    const voyage = slash > 0 ? vesselRaw.slice(slash + 1).trim() : '';
    const vesselLine = voyage ? `${vessel}/${voyage}` : vessel;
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
    const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || pod);
    put(page, fonts, frame, PLACE_DELIVERY, delivery, false);
  }

  stampHblRpmRefMarksContainerBand(page, fonts, data, values, {
    marks: MARKS,
    packages: PACKAGES,
    stc: STC,
    grossWt: GROSS_WT,
    cbm: CBM,
    container: CONTAINER,
    containerType: CONTAINER_TYPE,
    seal: SEAL,
    freightTerms1: FREIGHT_TERMS_1,
    freightTerms2: FREIGHT_TERMS_2,
    containerPrefix: 'CNTR NO: ',
    containerFloorY: 350,
  }, frame);
}
