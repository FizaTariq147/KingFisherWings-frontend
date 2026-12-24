/**
 * Draws a MY REPORTS entry without a Fresa reference with the shared PDF renderer. Its own block layout
 * (order, colours, captions, columns) is turned into the renderer's page definition.
 * Blocks that have only sample values and no live source (totals, tax, wire details) are left out.
 */
import type { AccountsFace, FaceColumn } from '../accounts/accountsFace.types';
import type { InvoiceFormatUiLayout } from '../types/invoiceFormatUiLayout.types';
import { FIELD, COLUMN } from './myReportPlain';

/** Width share, renderer key and alignment of each value. Figures use the b-keys: they are never broken over lines. */
const COLS: Record<string, [share: number, key: string, align: FaceColumn['a']]> = {
  container: [24, 'container', 'l'], type: [12, 'type', 'l'], seal: [18, 'seal', 'l'], pcs: [10, 'b1', 'r'], weight: [18, 'b2', 'r'], volume: [18, 'b3', 'r'],
  no: [5, 'index', 'c'], job: [21, 'job', 'l'], client: [36, 'client', 'l'], status: [14, 'status', 'l'], etd: [12, 'etd', 'c'], eta: [12, 'eta', 'c'],
};
export const PLAIN_KEYS: Record<string, string> = Object.fromEntries(Object.entries(COLS).map(([k, v]) => [k, v[1]]));
const WHITE = '#ffffff';
const SIGNATURES = ['REQUESTED BY', 'CHECKED BY', 'CHQ ISSUED BY', 'ACCOUNTANT', 'APPROVED BY'];

export function plainFace(layout: InvoiceFormatUiLayout, has: (key: string) => boolean): AccountsFace {
  const wide = layout.orientation === 'landscape';
  const [w, h] = wide ? [842, 595] : [595, 842];
  const [x0, x1] = [32, w - 32];
  const c = Object.fromEntries(Object.entries(layout.theme).map(([k, v]) => [k, String(v).toLowerCase()])) as Record<string, string>;
  const main = c.primary!;
  const footTop = h - 58;
  const face: AccountsFace = {
    code: layout.code, w, h, letterBottom: 94, letter: { a: 'r', x: x1, y: 40, s: 13, b: 1, c: main, y2: 53, s2: 8, c2: c.ink!, lh: 9.6 }, logo: { x: x0, y: 28, w: 120, h: 52 },
    foot: { top: footTop, bottom: h - 24, pinned: true }, rects: [], lines: [], texts: [], fields: [], tables: [],
  };
  const text = (t: string, x: number, y: number, s: number, color: string, b = 0, a: 'l' | 'c' | 'r' = 'l', width = 0) => { face.texts.push({ t, x, y, w: width, s, b, c: color, a }); };
  const rule = (ax: number, ay: number, bx: number, by: number, color = main, t = 0.8) => { face.lines.push([ax, ay, bx, by, t, color]); };
  const box = (ax: number, ay: number, bx: number, by: number) => { rule(ax, ay, bx, ay); rule(ax, by, bx, by); rule(ax, ay, ax, by); rule(bx, ay, bx, by); };
  const rect = (x: number, y: number, rw: number, rh: number, color: string) => { face.rects.push([x, y, rw, rh, color]); };
  /** A white ground keeps a block on one page. */
  const together = (y: number, rh: number) => rect(x0, y, x1 - x0, rh, WHITE);
  const field = (k: string, x: number, y: number, mw: number, lim: number, n = 1, more = {}) => { face.fields.push({ k, x, y, mw, s: 8.5, c: c.ink!, a: 'l', n, cap: n, lh: 10.4, lim, ...more }); };

  // Page frame and footer.
  for (const x of [10, w - 10]) rule(x, 10, x, h - 10, c.ink!, 1);
  for (const y of [10, h - 10]) rule(10, y, w - 10, y, c.ink!, 1);
  rule(x0, 90, x1, 90);
  text('This is a computer generated document and does not require a signature', x0, footTop + 7, 6.5, c.gray!);
  const bar = footTop + 11;
  const part = (x1 - x0) / 10;
  if (main === '#000000') {
    // The black and grey entry has a grey footer.
    rect(x0, bar, x1 - x0, 20, c.panel!);
    text('Printed By : {printedBy}', x0 + 7, bar + 12.8, 7.5, c.ink!, 1);
    text('Printed Date : {printedDate}', x0, bar + 12.8, 7.5, c.ink!, 0, 'c', x1 - x0);
    text('Page {page} of {pages}', x1 - 7, bar + 12.8, 7.5, c.ink!, 1, 'r');
  } else {
    rect(x0, bar, part * 4, 20, main); rect(x0 + part * 4, bar, part * 3, 20, c.orange!); rect(x0 + part * 7, bar, part * 3, 20, c.red!);
    text('User : {printedBy}', x0 + 7, bar + 12.8, 7.5, WHITE, 1);
    text('{printedDate}', x0 + part * 4, bar + 12.8, 7.5, WHITE, 0, 'c', part * 3);
    text('Page {page} of {pages}', x1 - 7, bar + 12.8, 7.5, WHITE, 1, 'r');
  }

  let y = 97;
  const drawn = new Set<string>();
  for (const b of layout.blocks) {
    // Some of these layouts list the same block twice.
    const same = JSON.stringify(b);
    if (drawn.has(same)) continue;
    drawn.add(same);
    if (b.type === 'docTitle') {
      if (b.band) rect(x0, y, x1 - x0, 21, main); else box(x0, y, x1, y + 21);
      const a = b.align === 'end' ? 'r' : b.align === 'center' ? 'c' : 'l';
      text(b.text ?? '', a === 'r' ? x1 - 8 : a === 'c' ? x0 : x0 + 8, y + 14.4, 11, b.band ? WHITE : main, 1, a, a === 'c' ? x1 - x0 : 0);
      y += 26;
    } else if (b.type === 'fieldGrid') {
      const grid = layout.demo.fieldGrid ?? [];
      const n = b.cols ?? 2;
      const cell = (x1 - x0) / n;
      const rows = Math.ceil(grid.length / n);
      rect(x0, y, x1 - x0, rows * 15 + 8, c.panel!);
      grid.forEach((f, i) => {
        const [x, top] = [x0 + (i % n) * cell + 8, y + 4 + Math.floor(i / n) * 15];
        text(`${f.k} :`, x, top + 10, 8.5, main, 1);
        field(FIELD[f.k] ?? '', x + 86, top + 10, cell - 98, top + 15);
      });
      y += rows * 15 + 8;
      rule(x0, y, x1, y);
      y += 5;
    } else if (b.type === 'partyTriple') {
      const cell = (x1 - x0) / 3;
      const bottom = y + 93;
      box(x0, y, x1, bottom);
      ([['partyLeft', 'shipper'], ['partyMid', 'consignee'], ['partyNotify', 'notify']] as const).forEach(([part3, k], i) => {
        const x = x0 + i * cell;
        if (i) rule(x, y, x, bottom);
        rect(x + 5, y + 5, cell - 10, 14, c.fill!);
        text(layout.demo[part3]?.title ?? '', x + 9, y + 14.8, 8.5, c.ink!, 1);
        field(k, x + 9, y + 30, cell - 18, bottom - 3, 6, { b1: 1, b: 1 });
      });
      y = bottom + 5;
    } else if (b.type === 'twoColumn') {
      rect(x0, y, (x1 - x0) / 2, 34, c.panel!);
      text('Bill To :', x0 + 8, y + 12, 8.5, main, 1);
      field('clientName', x0 + 8, y + 24.5, (x1 - x0) / 2 - 16, y + 32, 1, { b: 1 });
      rule(x0 + (x1 - x0) / 2, y, x0 + (x1 - x0) / 2, y + 34);
      y += 34; rule(x0, y, x1, y); y += 5;
    } else if (b.type === 'letterBody') {
      if (!layout.demo.letterBody) continue;
      text('To', x0 + 8, y + 12, 9, main, 1);
      field('client', x0 + 8, y + 24, x1 - x0 - 16, y + 49, 3, { b1: 1, b: 1 });
      text('Dear Sir/Madam,', x0 + 8, y + 62, 8.5, c.ink!, 1);
      text(layout.demo.letterBody, x0 + 8, y + 75, 8.5, c.ink!);
      y += 83; rule(x0, y, x1, y); y += 5;
    } else if (b.type === 'chargeTable') {
      const heads = layout.demo.tableHeaders ?? [];
      const spec = heads.map((t) => COLS[COLUMN[t] ?? ''] ?? ([12, 'blank', 'l'] as (typeof COLS)[string]));
      const all = spec.reduce((s, q) => s + q[0], 0);
      const dark = b.headerColor === 'orange' || b.headerColor === 'primary' || b.headerColor === 'accent';
      const headInk = dark ? WHITE : c.ink!;
      let x = x0;
      const cols = spec.map(([share, k, a], i): FaceColumn => { const from = x; x += ((x1 - x0) * share) / all; return { x0: from, x1: i === spec.length - 1 ? x1 : x, k, h: heads[i]!, a, p: 5, s: 8.5, c: c.ink! }; });
      const hBot = y + 17;
      rect(x0, y, x1 - x0, 17, c[b.headerColor ?? 'fill'] ?? c.fill!);
      box(x0, y, x1, hBot);
      cols.slice(1).forEach((q) => rule(q.x0, y, q.x0, hBot));
      face.tables.push({
        k: 'charges', x0, x1, hTop: y, hBot, bot: hBot + 16, cols, head: cols.map((q) => ({ t: q.h, x: q.x0, y: y + 11.6, w: q.x1 - q.x0, s: 8.5, b: 1, c: headInk, a: 'c' })),
        sum: null, row: { h: 16, rule: [0.8, main], v: [0.8, main], end: [0.8, main] },
      });
      y = hBot + 21;
      if (has('remarks')) { field('remarks', x0 + 2, y + 9, x1 - x0 - 4, y + 13, 1, { pre: 'Remarks : ' }); y += 18; }
    } else if (b.type === 'formatBadge') {
      const label = `FORMAT-${layout.formatNumber}`;
      rect(x1 - 62, y, 62, 13, c.panel!); box(x1 - 62, y, x1, y + 13);
      text(label, x1 - 62, y + 9.2, 7, main, 1, 'c', 62);
      y += 18;
    } else if (b.type === 'summaryHero') {
      rect(x0, y, (x1 - x0) * 0.68, 6, main); rect(x0 + (x1 - x0) * 0.68, y, (x1 - x0) * 0.32, 6, c.orange!);
      rect(x0, y + 6, x1 - x0, 37, main);
      text('ALL MODES OF TRANSPORT', x1 - 9, y + 20, 7, c.orange!, 1, 'r');
      const title = layout.blocks.find((q) => q.type === 'docTitle');
      text(title?.type === 'docTitle' ? (title.text ?? '') : '', x1 - 9, y + 35, 12, WHITE, 1, 'r');
      y += 49;
    } else if (b.type === 'termsBank') {
      if (!has('goodsText')) continue;
      together(y, 42);
      text('Terms', x0 + 7, y + 12, 9, main, 1);
      field('goodsText', x0 + 7, y + 24, x1 - x0 - 14, y + 38, 2);
      y += 42; rule(x0, y, x1, y); y += 5;
    } else if (b.type === 'stampSignature') {
      together(y, 70);
      text('{companyName}', x1 - 170, y + 13, 8.5, main, 1, 'c', 170);
      rule(x1 - 150, y + 44, x1 - 20, y + 44, c.gray!, 0.6);
      text('AUTHORIZED SIGNATURE', x1 - 170, y + 55, 8.5, c.ink!, 1, 'c', 170);
      text('Stamp & Signature', x1 - 170, y + 66, 8, c.gray!, 0, 'c', 170);
      y += 74;
    } else if (b.type === 'signatureRow') {
      together(y, 48);
      const cell = (x1 - x0) / SIGNATURES.length;
      SIGNATURES.forEach((t, i) => { const x = x0 + i * cell; rule(x + 8, y + 34, x + cell - 8, y + 34, c.gray!, 0.6); text(t, x, y + 45, 7.5, main, 1, 'c', cell); });
      y += 54;
    }
  }
  return face;
}
