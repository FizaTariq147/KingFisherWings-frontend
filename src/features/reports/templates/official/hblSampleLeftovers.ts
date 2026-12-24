/**
 * The measured HBL drafts keep the static glyphs of their Fresa sample page. A few sample values were read as
 * static text, so they printed on every document. This keeps the label of such a run and removes the sample value.
 */
type LiveCargo = { netWeight?: string; grossWeight?: string; shippedOnBoardDate?: string };

/** Values of the sample shipment. None of them can be a printed label. */
const SAMPLE_ONLY: RegExp[] = [
  /^24\.000$/,
  /^8,784\.00$/,
  /^MTO\/DGS\/\d+\/[A-Z]{3}\/\d{4}$/i,
  /^\d{1,2}-(JAN|FEB|MAY|JANUARY|FEBRUARY)-(19|23|2019|2023)$/i,
  /^-?\s*22G0GP\b/i,
  /^(AT )?CHENNAI\b/i,
  /MUBARAK CENTRE|CENTRE ROUND ABOUT|AL NABHA|SHARJAH|TAMILNADU/i,
];
const LABELLED: Array<[RegExp, keyof LiveCargo | null]> = [
  [/^(Net Weight\s*:)\s*17,?000(?:\.0+)?$/i, 'netWeight'],
  [/^(Gross Weight\s*:)\s*18,?000(?:\.0+)?$/i, 'grossWeight'],
  [/^(SHIPPED ON BOARD\s*:)\s*16-01-2019$/i, 'shippedOnBoardDate'],
  [/^(.*\bNo\.)\s*0361537$/i, null],
  [/^(REGISTRATION NUMBER\s*:)\s*MTO\/\S+$/i, null],
];

/** The text to print, or an empty string when the whole run is sample data. */
export function withoutHblSampleValue(text: string, live: LiveCargo = {}): string {
  const t = text.trim();
  for (const [rule, key] of LABELLED) {
    const label = rule.exec(t)?.[1];
    if (label) return [label, key && live[key]?.trim()].filter(Boolean).join(' ');
  }
  return SAMPLE_ONLY.some((rule) => rule.test(t)) ? '' : text;
}
