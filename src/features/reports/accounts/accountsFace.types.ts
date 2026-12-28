/** Face definitions written by tools/reports/accounts/build-faces.mjs. Coordinates are points, top-down. */
export type FaceText = { t: string; x: number; y: number; w: number; s: number; b?: number; m?: number; c: string; a?: 'l' | 'c' | 'r'; /** starts where the previous text ends */ j?: number; /** moves with the text at this height */ lead?: number; /** room for a sentence with values in it */ mw?: number; /** degrees, for a caption printed up the side of a form */ turn?: number };
export type FaceField = {
  /** a value too long for one line starts this much higher, in two lines */ up?: number;
  k: string; x: number; y: number; mw: number; s: number; b?: number; /** only the first line (the name) is bold */ b1?: number; m?: number; c: string;
  a: 'l' | 'r' | /** with `fit`: x is the middle */ 'c'; /** sample line count */ n: number; lh: number; /** lines that fit before the next item */ cap: number; lim: number; pre?: string; /** moves with the text at this height */ lead?: number;
  /** Pre-printed form: the value gets smaller to stay above `lim` and nothing on the page moves. */ fit?: number;
};
export type FaceColumn = { x0: number; x1: number; k: string; h: string; a: 'l' | 'c' | 'r'; p: number; s: number; b?: number; c: string };
export type FaceRule = [width: number, color: string] | null;
/** Look of a grouped row (ledger groups, trial balance totals). Rows name their style in `_s`. */
export type FaceRowStyle = { b?: number; in?: number; /** label ends at this x */ rx?: number; h?: number; rule?: number; /** rule above, from this x */ over?: number; keep?: number; /** double lines under the debit and credit totals */ dbl?: number };
export type FaceTable = {
  k: 'charges' | 'cargo' | 'tax' | 'os' | 'osAging'; /** prints the first row only */ once?: number; x0: number; x1: number; hTop: number; hBot: number; bot: number;
  cols: FaceColumn[]; head: FaceText[];
  sum: { h: number; fill?: string; b?: number; s: number; label: string; lx: number; cols: number[]; /** line above the totals */ rule?: number; /** column lines through the totals although the rows have none */ v?: number } | null;
  row: { h: number; rule: FaceRule; v: FaceRule; end: FaceRule; /** cells start at the top of the row */ top?: number };
  styles?: Record<string, FaceRowStyle>;
  /** Two lists side by side: columns from this index follow `_s2`. */
  split?: number;
};
export type AccountsFace = {
  code: string; /** kind of finance data the face prints */ finance?: string; /** the tax prints as the last line of the charges table */ taxLine?: number; /** the `against` list is the main table */ swap?: number; /** unpaid invoices listed under the invoice: with or without the invoice itself */ outstanding?: 'all' | 'others';
  /** page printed ahead of the invoice (arrival notice) */ before?: AccountsFace; /** the invoice is printed once per copy name */ copies?: string[]; w: number; h: number; /** values inside the pinned footer stay there */ footFields?: number; /** totals under a list that continues on the next page go with it */ longTail?: number; letterBottom: number;
  letter: { a: 'l' | 'r'; x: number; y: number; s: number; b?: number; c: string; y2: number; s2: number; b2?: number; c2: string; lh: number } | null;
  logo: { x: number; y: number; w: number; h: number; /** centred in its box */ a?: 'c' } | null;
  foot: { top: number; bottom: number; pinned: boolean; /** moves the footer up when the reference spans two sheets */ dy?: number };
  /** the house number as Code 128, inside this box */ barcode?: { x: number; y: number; w: number; h: number };
  rects: Array<[number, number, number, number, string]>;
  lines: Array<[number, number, number, number, number, string]>;
  texts: FaceText[]; fields: FaceField[]; tables: FaceTable[];
};
export type AccountsRow = Record<string, string>;
export type AccountsValues = {
  text: Record<string, string>;
  /** Party and address blocks keep their own lines. */
  blocks: Record<string, string[]>;
  tables: Record<'charges' | 'cargo' | 'tax', AccountsRow[]> & { os?: AccountsRow[]; osAging?: AccountsRow[] };
  sums: AccountsRow;
  logoUrl?: string;
  /** Told which `fit` value did not fit its box and was cut. */
  onCut?: (key: string) => void;
};
