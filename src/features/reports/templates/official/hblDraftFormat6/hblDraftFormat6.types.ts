/** One cargo/container line on HBL Draft Report Format-6. */
export type HblDraftFormat6ContainerRow = {
  /** Container / seal / type / marks identity line(s). */
  marks: string;
  packages: string;
  description: string;
  weight: string;
  measurement: string;
};

export const HBL_DRAFT_FORMAT_6_CODE = 'HBL_DRAFT_REPORT_FORMAT_6';

/**
 * Pin geometry used for wipe clamping + chrome restroke (A4).
 * Raster proof: pin has NO full-width outer bottom — y=25 is only the
 * Place/Date underline (x≈121..386). Printed By sits at y≈22 under that rule.
 * Continuous left/right verticals are also absent from the measured face.
 */
export const HBL_DRAFT_FORMAT_6_OUTER_FRAME = {
  left: 20,
  right: 575,
  top: 790.5,
  /** Clamp floor for content wipes (place/date underline y). */
  bottom: 25,
} as const;

/** Pin place/date underline restored after footer wipe. */
export const HBL_DRAFT_FORMAT_6_PLACE_DATE_RULE = {
  x1: 121,
  x2: 386,
  y: 25,
  thickness: 0.5,
} as const;

export function isHblDraftFormat6Code(code: string): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_6$/i.test(String(code || '').trim());
}
