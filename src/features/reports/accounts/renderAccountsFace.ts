/**
 * Draws an Accounts face with live values. Reference geometry is used as is; where
 * live content needs more room, everything below moves down and long charge tables
 * continue on further pages with the letterhead and column headers repeated.
 */
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFImage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import type { AccountsFace, AccountsRow, AccountsValues, FaceColumn, FaceField, FaceRowStyle, FaceTable, FaceText } from './accountsFace.types';

type Fonts = { regular: PDFFont; bold: PDFFont; arabic: PDFFont | null; mono: PDFFont; monoBold: PDFFont };
type Item =
  | { kind: 'text'; y: number; top: number; bot: number; t: string; x: number; s: number; f: PDFFont; c: string; /** wrapped lines move with their first line */ lead?: number; turn?: number }
  | { kind: 'line'; y: number; top: number; bot: number; x1: number; x2: number; w: number; c: string }
  | { kind: 'rect'; y: number; top: number; bot: number; x: number; w: number; c: string };
const ARABIC = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const ARABIC_RUN = /([\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF](?:[^A-Za-z(]*[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF])?)/;
const asImage = (v: unknown): PDFImage | null => {
  const q = v as { image?: PDFImage } | PDFImage | null;
  return !q ? null : 'image' in q ? (q.image ?? null) : (q as PDFImage);
};
const ink = (hex: string) => rgb(...([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]));

async function fontBytes(name: string): Promise<Uint8Array | null> {
  const url = `/reports-fonts/${name}`;
  try {
    const res = await fetch(url);
    if (res.ok) return new Uint8Array(await res.arrayBuffer());
  } catch { /* Node tests have no public server */ }
  try {
    const { readFileSync } = await import('node:fs');
    return new Uint8Array(readFileSync(`${process.cwd()}/public${url}`));
  } catch { return null; }
}

export async function renderAccountsFace(face: AccountsFace, values: AccountsValues): Promise<Blob> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const [r, b, a] = await Promise.all(['Arimo-Regular.ttf', 'Arimo-Bold.ttf', 'NotoNaskhArabic-Regular.ttf'].map(fontBytes));
  const fonts: Fonts = {
    regular: r ? await doc.embedFont(r, { subset: true }) : await doc.embedFont(StandardFonts.Helvetica),
    bold: b ? await doc.embedFont(b, { subset: true }) : await doc.embedFont(StandardFonts.HelveticaBold),
    arabic: a ? await doc.embedFont(a, { subset: true }) : null,
    mono: await doc.embedFont(StandardFonts.Courier), monoBold: await doc.embedFont(StandardFonts.CourierBold),
  };
  const known = new Set(fonts.regular.getCharacterSet());
  const knownArabic = new Set(fonts.arabic?.getCharacterSet() ?? []);
  const safe = (t: string, f: PDFFont): string => {
    if (f === fonts.arabic) return [...t.normalize('NFKC')].map((ch) => (knownArabic.has(ch.codePointAt(0)!) ? ch : ' ')).join(''); // presentation forms would break joining
    return [...t.replace(/[\u00A0\t]/g, ' ')].map((ch) => (known.has(ch.codePointAt(0)!) ? ch : ch.normalize('NFKD').replace(/[^\x20-\x7E]/g, '') || '?')).join('');
  };
  const fontOf = (t: string, bold?: number, mono?: number): PDFFont =>
    ARABIC.test(t) && fonts.arabic ? fonts.arabic : mono && /^[\x20-\x7E]*$/.test(t) ? (bold ? fonts.monoBold : fonts.mono) : bold ? fonts.bold : fonts.regular;
  /** The Arabic font has no Latin letters. A line that needs both is drawn piece by piece, each script in its own font. */
  const pieces = (t: string, f: PDFFont): Array<[string, PDFFont]> => (f !== fonts.arabic || (ARABIC.test(t) && !/[A-Za-z]/.test(t)) ? [[t, f]] : t.split(ARABIC_RUN).filter(Boolean).map((q) => [q, ARABIC.test(q) ? f : fonts.regular]));
  const width = (t: string, f: PDFFont, s: number) => pieces(t, f).reduce((sum, [q, g]) => sum + g.widthOfTextAtSize(safe(q, g), s), 0);
  /** Wraps on spaces, then after separators, then anywhere. Never drops a character. */
  const wrap = (t: string, f: PDFFont, s: number, max: number): string[] => {
    const out: string[] = [];
    for (const para of t.split('\n')) {
      let line = '';
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const next = line ? `${line} ${word}` : word;
        if (width(next, f, s) <= max) { line = next; continue; }
        if (line) out.push(line);
        line = '';
        for (const piece of word.split(/(?<=[/\-@.,_])/)) {
          if (width(line + piece, f, s) <= max) { line += piece; continue; }
          if (line) out.push(line);
          line = '';
          for (const ch of piece) {
            if (line && width(line + ch, f, s) > max) { out.push(line); line = ch; } else line += ch;
          }
        }
      }
      if (line) out.push(line);
    }
    return out;
  };
  let logo: PDFImage | null = null;
  if (values.logoUrl && !/fresa/i.test(values.logoUrl)) {
    try { logo = asImage(await embedOrganizationPdfLogo(doc, values.logoUrl, { allowProductFallback: false })); } catch { logo = null; }
  }

  /** Lays out one face. Painting waits until the page count of the whole document is known. */
  const layout = (face: AccountsFace): { count: number; paint: (offset: number, total: number, copy?: string) => void } => {
    const fill = (t: string) => t.replace(/\{(\w+)\}/g, (_, k: string) => (k === 'page' || k === 'pages' || k === 'copy' ? `{${k}}` : values.text[k] ?? ''));
    const tidy = (t: string) => fill(t).replace(/\(\s*\)/g, '').replace(/\s+-\s*$/, '').replace(/\s{2,}/g, ' ').trim();

    const text = (t: string, x: number, y: number, s: number, f: PDFFont, c: string, lead = y): Item => ({ kind: 'text', t, x, y, top: y - s * 0.76, bot: y + s * 0.2, s, f, c, lead });
    const anchor = (it: Item): number => (it.kind === 'text' ? (it.lead ?? it.y) - it.s * 0.36 : it.top);
    const line = (x1: number, y1: number, x2: number, y2: number, w: number, c: string): Item => ({ kind: 'line', x1, x2, y: y1, top: y1, bot: y2, w, c });
    const label = (d: FaceText): Item[] => {
      if (d.t.includes('{vatNo}') && !values.text.vatNo) return [];
      const t = tidy(d.t);
      if (!t) return [];
      if (d.turn) return [{ kind: 'text', t, x: d.x, y: d.y, top: d.y - d.s * 0.76, bot: d.y + d.s * 0.2, s: d.s, f: fontOf(t, d.b), c: d.c, lead: d.y, turn: d.turn }];
      if (ARABIC.test(t) && /[A-Za-z]{2}/.test(t)) {
        // The Arabic font has no Latin letters: each script is drawn in its own font.
        const ar = t.replace(/[\x20-\x7E]+/g, ' ').trim();
        const la = t.replace(/[^\x20-\x7E]+/g, ' ').trim();
        const w0 = width(ar, fontOf(ar), d.s);
        const fl = fontOf(la, d.b);
        // Glued captions read English first, Arabic to its right.
        return [text(la, d.x, d.y, d.s, fl, d.c), text(ar, Math.max(d.x + d.w - w0, d.x + width(la, fl, d.s) + 3), d.y, d.s, fontOf(ar), d.c)];
      }
      const f = fontOf(t, d.b, d.m);
      const changed = d.t.includes('{');
      let s = d.s;
      // A company name in a ruled corner stays inside it.
      const wall = d.t.includes('{companyName}') && d.x > face.w * 0.5
        ? Math.max(face.w * 0.35, ...face.lines.filter((l) => Math.abs(l[0] - l[2]) < 0.7 && l[1] < d.y && l[3] > d.y - d.s && l[0] < d.x).map((l) => l[0] + 3)) : 0;
      const room = wall ? Math.min(face.w - 16, d.x + d.w) - wall : d.mw ?? (changed ? face.w - 36 : Infinity);
      while (width(t, f, s) > room && s > 5) s -= 0.25;
      // Substituted fonts keep the printed width of the reference label.
      if (!changed && !d.m && d.w > 4) { const ww = width(t, f, s); if (ww > d.w * 1.015) s *= Math.max(0.9, d.w / ww); }
      if (!changed && d.m) s = Math.min(s, (d.w / Math.max(1, width(t, f, 1))) || s);
      if (/\{currencyCode\}/.test(d.t) && d.w > 4) s *= Math.max(0.85, Math.min(1, (d.w + 1) / width(t, f, s)));
      const w = width(t.replace(/\{pages?\}/g, '9'), f, s);
      const x = d.a === 'r' ? d.x - w : d.a === 'c' || d.t.includes('{copy}') ? d.x + d.w / 2 - w / 2 : changed && d.x + w > face.w - 14 ? Math.min(Math.max(d.x + d.w, d.x), face.w - 16) - w : ARABIC.test(t) || (/\{companyName\}/.test(d.t) && d.x > face.w * 0.5) ? Math.max(d.x + d.w - w, wall) : d.x;
      return [text(t, x, d.y, s, f, d.c, d.lead)];
    };

    // ---------- field content and the room it needs ----------
    /** Content starting at `from` needs `by` more room before the item at `at`. */
    type Grow = { from: number; at: number; by: number };
    const grows: Grow[] = [];
    const fieldItems = (d: FaceField): Item[] => {
      const block = values.blocks[d.k];
      let raw = block ? block.join('\n') : values.text[d.k] ?? '';
      if (!raw) { if (!d.pre?.startsWith(':')) return []; raw = ''; }
      if (block && d.n === 1 && d.cap < 3) raw = block.join(', ');
      if (d.pre) raw = (d.pre.replace('{currencyCode}', values.text.currencyCode ?? '') + raw).trim();
      const f = fontOf(raw, d.b, d.m);
      if (d.fit) {
        const top = d.up && width(raw, f, d.s * 0.8) > d.mw ? d.y - d.up : d.y;
        const room = d.lim - top - 0.5;
        let size = d.s;
        let lines = wrap(raw, f, size, d.mw);
        const step = () => Math.max(d.lh * (size / d.s), size * 1.12);
        // One figure or number keeps to one line.
        const single = !/\s\S*[A-Za-z]{3}/.test(raw) && raw.length < 30;
        while (size > d.s * 0.62 && (single ? lines.length > 1 : (lines.length - 1) * step() + size * 0.2 > room)) { size -= 0.2; lines = wrap(raw, f, size, d.mw); }
        const most = Math.max(1, Math.floor((room - size * 0.2) / step()) + 1);
        if (lines.length > most) { values.onCut?.(d.k); lines = lines.slice(0, most); }
        return lines.map((t, i) => text(t, d.a === 'l' ? d.x : d.x - width(t, f, size) / (d.a === 'c' ? 2 : 1), top + i * step(), size, f, d.c, d.y));
      }
      let s = d.s;
      if (d.a === 'r') {
        const one = raw.replace(/\n/g, ' ');
        const amount = !/ [A-Za-z]/.test(one) || /\d[\d,]*\.\d{2}$/.test(one);
        while (width(one, f, s) > d.mw && s > d.s * (amount ? 0.6 : 0.82)) s -= 0.2;
        const rows = amount ? [one] : wrap(one, f, s, d.mw);
        const extra = (rows.length - 1) * d.lh;
        if (extra > 0) grows.push({ from: d.y, at: d.lim - 0.2, by: Math.max(0, extra - Math.max(0, d.lim - d.y - d.s * 0.3)) });
        return rows.map((t, i) => text(t, d.x - width(t, f, s), d.y + i * d.lh, s, f, d.c, d.y));
      }
      // One short value inside a printed sentence ("Volume : 1.903 , V.Weight") shrinks a little instead of breaking.
      if (!raw.includes(' ') && d.mw < 70) while (width(raw, f, s) > d.mw && s > d.s * 0.7) s -= 0.1;
      let rows = wrap(raw, f, s, d.mw);
      if (rows.length > d.cap) {
        const tight = wrap(raw, f, d.s * 0.92, d.mw);
        if (tight.length <= d.cap) { s = d.s * 0.92; rows = tight; }
      }
      const lh = Math.max(d.lh, s * 1.12);
      if (rows.length > d.cap) grows.push({ from: d.y, at: d.lim - 0.2, by: Math.max(0, d.y + (rows.length - 1) * lh + s * 0.25 - d.lim) + 1 });
      const strong = d.b1 && block ? wrap(block[0] ?? '', f, s, d.mw).length : rows.length;
      return rows.map((t, i) => text(t, d.x, d.y + i * lh, s, i < strong ? f : fontOf(t, 0, d.m), d.c, d.lead ?? d.y));
    };

    // ---------- tables ----------
    type Built = { table: FaceTable; cols: FaceColumn[]; scale: number; moved: boolean; rows: Array<{ h: number; cells: string[][]; sum?: boolean; data?: AccountsRow }>; head: Item[]; headH: number };
    const NUMERIC = new Set(['qty', 'rate', 'exRate', 'fcy', 'local', 'base', 'nonTaxable', 'taxRate', 'taxAmount', 'total', 'sgstRate', 'sgstAmount', 'cgstRate', 'cgstAmount', 'igstRate', 'igstAmount', 'currency', 'index', 'pieces', 'grossWeight', 'volume', 'sac', 'taxLabel',
      'debit', 'credit', 'amount', 'os', 'running', 'days', 'opening', 'closing', 'fcyDebit', 'fcyCredit', 'fcyRunning', 'creditDays', 'creditAmount', 'income', 'expense', 'unmatched', 'orgAmount',
      ...Array.from({ length: 13 }, (_, i) => `b${i}`)]);
    /** A date stays on one line, like a figure. */
    const isDate = (v: string) => /^\d{1,2}-[A-Za-z]{3}-\d{2,4}$/.test(v);
    const styleOf = (table: FaceTable, d: AccountsRow | undefined, i: number): FaceRowStyle | undefined => (d ? table.styles?.[(table.split && i >= table.split ? d._s2 : d._s) ?? ''] : undefined);
    const buildTable = (table: FaceTable): Built => {
      const listed: AccountsRow[] = values.tables[table.k] ?? [];
      const data = table.once ? listed.slice(0, 1) : listed;
      // A key printed twice (FCY amount, local amount) keeps the first; the later one is the taxable local value.
      const seen = new Map<string, number>();
      const cols = table.cols.map((c) => {
        const n = seen.get(c.k) ?? 0;
        seen.set(c.k, n + 1);
        return { ...c, k: n && c.k === 'fcy' ? 'base' : n && c.k !== 'fcy' ? 'blank' : c.k };
      }).map((c, _, all) => {
        const split = all.some((q) => q.k === 'nonTaxable');
        return c.k === 'base' && !split ? { ...c, k: 'local' } : c;
      });
      const sumRow = table.sum && data.length ? values.sums : null;
      // Text columns ask for their longest word, as long as empty columns can give it. Figures always fit.
      let wholeWords = true;
      const longestWord = (c: FaceColumn, size: number) => Math.max(0, ...data.flatMap((d) => (d[c.k] ?? '').split(/\s+|(?<=[/\-@.,_])/).map((q) => width(q, fontOf(q, c.b), size))));
      const need = (c: FaceColumn, i: number, scale: number) => {
        if (!NUMERIC.has(c.k)) {
          const day = Math.max(0, ...data.map((d) => d[c.k] ?? '').filter(isDate).map((v) => width(v, fontOf(v, c.b), c.s * scale)));
          if (day) return day + Math.min(c.p, 2) + 0.8;
          const w = wholeWords ? longestWord(c, c.s * scale) : 0;
          return w ? Math.min(70, w + Math.min(c.p, 4) * 1.5 + 1.2) : 0;
        }
        const f = c.b ? fonts.bold : fonts.regular;
        const body = Math.max(0, ...data.flatMap((d) => (d[c.k] ?? '').split('\n').map((v) => width(v, styleOf(table, d, i)?.b ? fonts.bold : f, c.s * scale))));
        const total = sumRow && table.sum!.cols[i] ? width(sumRow[c.k] ?? '', table.sum!.b ? fonts.bold : fonts.regular, table.sum!.s * scale) : 0;
        const m = Math.max(body, total);
        return m ? m + Math.min(c.p, 2) + 1.6 : 0;
      };
      let scale = 1;
      let moved = false;
      const fits = (k: number) => cols.every((c, i) => need(c, i, k) <= c.x1 - c.x0 + 0.05);
      const settle = () => { for (const k of [1, 0.95, 0.9]) { scale = k; if (fits(k)) break; } };
      settle();
      while (!fits(scale)) {
        const over = cols.map((c, i) => Math.max(0, need(c, i, scale) - (c.x1 - c.x0)));
        const spare = cols.map((c, i) => {
          const w = c.x1 - c.x0;
          const empty = !data.some((d) => d[c.k]) && !(sumRow && sumRow[c.k] && table.sum!.cols[i]);
          const floor = NUMERIC.has(c.k) ? (empty ? Math.min(w, 15) : need(c, i, scale)) : Math.max(need(c, i, scale) && Math.min(w, need(c, i, scale)), c.k === 'description' ? Math.min(w, 62) : Math.min(w, empty ? 18 : 34));
          return Math.max(0, w - floor);
        });
        const wantAll = over.reduce((p, q) => p + q, 0);
        const have = spare.reduce((p, q) => p + q, 0);
        if (have >= wantAll) {
          let x = table.x0;
          cols.forEach((c, i) => { const w = c.x1 - c.x0 + over[i]! - (spare[i]! * wantAll) / have; c.x0 = x; x += w; c.x1 = x; });
          cols[cols.length - 1]!.x1 = table.x1;
          moved = true;
          break;
        }
        if (wholeWords) { wholeWords = false; settle(); continue; }
        scale -= 0.04;
        if (scale < 0.55) break;
      }
      const di = cols.findIndex((c) => c.k === 'description');
      if (di >= 0 && table.k === 'charges') {
        const lines = (w: number) => Math.max(0, ...data.map((d) => wrap(d.description ?? '', fonts.regular, cols[di]!.s * scale, w - 6).length));
        if (lines(cols[di]!.x1 - cols[di]!.x0) > 3) {
          // Columns with nothing to print give their width to a long description.
          const give = cols.map((c, i) => (i === di || data.some((d) => d[c.k]) || (sumRow?.[c.k] && table.sum!.cols[i]) ? 0 : Math.max(0, c.x1 - c.x0 - 19)));
          const all = give.reduce((p, q) => p + q, 0);
          if (all > 12) {
            let x = table.x0;
            cols.forEach((c, i) => { const w = c.x1 - c.x0 - give[i]! + (i === di ? all : 0); c.x0 = x; x += w; c.x1 = x; });
            cols[cols.length - 1]!.x1 = table.x1;
            moved = true;
          }
        }
      }
      const cellLines = (c: FaceColumn, v: string, s: number, bold?: number) => (v ? (NUMERIC.has(c.k) || isDate(v) ? v.split('\n') : wrap(v, fontOf(v, bold), s, c.x1 - c.x0 - Math.min(c.p, 4) * 1.5 - 1)) : []);
      const rows: Built['rows'] = data.map((d) => {
        const cells = cols.map((c, i) => {
          const st = styleOf(table, d, i);
          const v = d[c.k] ?? '';
          // Group names and total labels may run across the empty cells beside them.
          if (st && !NUMERIC.has(c.k)) return !v ? [] : st.rx || st.b ? [v] : wrap(v, fontOf(v), c.s * scale, c.x1 - c.x0 - (st.in ?? 0) - 4);
          return cellLines(c, v, c.s * scale, c.b);
        });
        const n = Math.max(1, ...cells.map((q) => q.length));
        const s = Math.max(...cols.map((c) => c.s)) * scale;
        const own = Math.max(0, ...cols.map((_, i) => styleOf(table, d, i)?.h ?? 0)) || table.row.h;
        return { h: Math.max(own, n * s * 1.16 + (n > 1 ? 3.5 : 0)), cells, data: d };
      });
      if (!rows.length) rows.push({ h: table.row.h, cells: cols.map(() => []) });
      if (sumRow) rows.push({ h: Math.max(table.sum!.h, 9), sum: true, cells: cols.map((c, i) => (table.sum!.cols[i] && sumRow[c.k] ? [sumRow[c.k]!] : [])) });

      let head: Item[] = table.head.flatMap(label).map((it) => {
        if (it.kind !== 'text') return it;
        const mid = it.x + width(it.t, it.f, it.s) / 2;
        const c = cols.find((q) => mid >= q.x0 && mid < q.x1);
        if (!c) return it;
        let s = it.s;
        while (width(it.t, it.f, s) > c.x1 - c.x0 - 2 && s > 4) s -= 0.1;
        const w = width(it.t, it.f, s);
        return { ...it, s, x: Math.min(Math.max(it.x, c.x0 + 1), c.x1 - 1 - w) };
      });
      const headH = table.hBot - table.hTop;
      if (moved) {
        const h0 = table.head[0]!;
        head = cols.flatMap((c) => {
          const t = tidy(c.h);
          if (!t) return [];
          let s = h0.s;
          const f = fontOf(t, h0.b);
          const w = c.x1 - c.x0 - 1.5;
          const widest = () => Math.max(...t.split(/\s+/).map((q) => width(q, f, s)));
          while (s > 4 && (widest() > w || wrap(t, f, s, w).length * s * 1.12 > headH)) s -= 0.2;
          const ls = wrap(t, f, s, w);
          const y0 = (table.hTop + table.hBot) / 2 - ((ls.length - 1) * s * 1.12) / 2 + s * 0.36;
          return ls.map((q, i) => text(q, (c.x0 + c.x1) / 2 - width(q, f, s) / 2, y0 + i * s * 1.12, s, f, h0.c));
        });
      }
      return { table, cols, scale, moved, rows, head, headH };
    };
    const rowItems = (bt: Built, row: Built['rows'][number], top: number, isLast: boolean): Item[] => {
      const { table, cols, scale } = bt;
      const out: Item[] = [];
      // The label of the sum row spans several columns, so no column rule is drawn through it.
      let sumLabel: { x: number; w: number; f: PDFFont } | null = null;
      if (row.sum && table.sum!.label) {
        const f = fontOf(table.sum!.label, table.sum!.b);
        const w = width(table.sum!.label, f, table.sum!.s);
        const first = cols.findIndex((_, i) => row.cells[i]!.length > 0);
        sumLabel = { f, w, x: Math.min(table.sum!.lx || Infinity, (cols[first]?.x0 ?? table.x1) - 3) - w };
      }
      cols.forEach((c, i) => {
        const ls = row.cells[i]!;
        const s = (row.sum ? table.sum!.s : c.s) * scale;
        const st = styleOf(table, row.data, i);
        const bold = row.sum ? table.sum!.b : st?.b || c.b;
        const lh = s * 1.16;
        const y0 = table.row.top && !row.sum && !st?.b ? top + s * 1.12 : top + row.h / 2 - ((ls.length - 1) * lh) / 2 + s * 0.36;
        ls.forEach((t, j) => {
          const f = fontOf(t, bold);
          const w = width(t, f, s);
          if (st && !NUMERIC.has(c.k)) { out.push(text(t, st.rx ? st.rx - w : c.x0 + (st.in ?? c.p), y0 + j * lh, s, f, c.c)); return; }
          const p = bt.moved || NUMERIC.has(c.k) ? Math.min(c.p, Math.max(1, (c.x1 - c.x0 - w) / 2)) : Math.min(c.p, Math.max(1, c.x1 - c.x0 - w - 1));
          out.push(text(t, c.a === 'r' ? c.x1 - p - w : c.a === 'c' ? (c.x0 + c.x1) / 2 - w / 2 : c.x0 + p, y0 + j * lh, s, f, c.c));
        });
        const underLabel = sumLabel && c.x0 > sumLabel.x - 1 && c.x0 < sumLabel.x + sumLabel.w + 1;
        if (table.row.v && i > 0 && !underLabel) out.push(line(c.x0, top, c.x0, top + row.h, table.row.v[0], table.row.v[1]));
      });
      if (row.sum && table.sum!.v) for (const x of [table.x0, ...cols.map((c) => c.x1)]) out.push(line(x, top, x, top + row.h, 0.5, '#000000'));
      if (row.sum && table.sum!.fill) out.push({ kind: 'rect', x: table.x0, w: table.x1 - table.x0, y: top, top, bot: top + row.h, c: table.sum!.fill });
      if (table.row.v) for (const x of [table.x0, table.x1]) out.push(line(x, top, x, top + row.h, table.row.v[0], table.row.v[1]));
      if (sumLabel) out.push(text(table.sum!.label, sumLabel.x, top + row.h / 2 + table.sum!.s * 0.36, table.sum!.s, sumLabel.f, cols[0]!.c));
      const rule = isLast ? table.row.end ?? table.row.rule : table.row.rule;
      const styles = [styleOf(table, row.data, 0), table.split ? styleOf(table, row.data, table.split) : undefined];
      styles.forEach((st, q) => {
        if (!st) return;
        const x0 = q ? cols[table.split!]!.x0 : table.x0;
        const x1 = table.split && !q ? cols[table.split]!.x0 : table.x1;
        if (st.over) out.push(line(st.over, top + 0.5, x1 - 2, top + 0.5, 0.6, '#000000'));
        if (st.rule) out.push(line(x0, top + row.h, x1, top + row.h, 0.6, '#000000'));
      });
      if (table.split) out.push(line(cols[table.split]!.x0, top, cols[table.split]!.x0, top + row.h, 0.8, '#000000'));
      if (row.sum && table.sum!.rule) out.push(line(table.x0, top, table.x1, top, 0.6, '#000000'));
      if (styles[0]?.dbl) {
        for (const c of cols) if (/^(fcy)?(debit|credit)$/i.test(c.k)) for (const d of [2.4, 0.8]) out.push(line(c.x0 + 1, top + row.h - d, c.x1 - 1, top + row.h - d, 0.6, '#000000'));
        return out;
      }
      if (rule) out.push(line(table.x0, top + row.h, table.x1, top + row.h, rule[0], rule[1]));
      return out;
    };

    // ---------- sort the reference into page furniture and flow ----------
    const footTop = face.foot.top;
    /** A reference printed over two sheets keeps its footer at the bottom of each sheet. */
    const footMove = face.foot.dy ?? 0;
    const isFrame = (l: AccountsFace['lines'][number]) => Math.abs(l[0] - l[2]) < 0.7 && l[3] - l[1] > face.h * 0.3;
    const frames = face.lines.filter(isFrame);
    const frameTop = frames.length ? Math.min(...frames.map((l) => l[1])) : 0;
    const frameBot = frames.length ? Math.max(...frames.map((l) => l[3])) : 0;
    const inFoot = (y: number) => y >= footTop - 0.5 || (frames.length > 0 && Math.abs(y - frameBot) < 1.5);
    const builtTables = face.tables.map(buildTable);
    const flow: Item[] = [];
    const letter: Item[] = [];
    const foot: Item[] = [];
    const push = (it: Item, y = it.bot) => (inFoot(y) ? foot : (y < face.letterBottom && it.kind !== 'text') || (it.kind === 'line' && frames.length && Math.abs(it.top - frameTop) < 1.5 && Math.abs(it.bot - frameTop) < 1.5) ? letter : flow).push(it);
    const inHead = (q: AccountsFace['rects'][number], t: FaceTable) => q[1] > t.hTop - 1.5 && q[1] + q[3] < t.hBot + 1.5 && q[0] > t.x0 - 2 && q[0] + q[2] < t.x1 + 2;
    const headRects = new Set(face.rects.filter((q) => builtTables.some((bt) => bt.moved && inHead(q, bt.table))));
    for (const { table: t, moved } of builtTables) {
      const q = moved && face.rects.find((r0) => inHead(r0, t));
      // The band may be printed as several stacked strips.
      const strips = q ? face.rects.filter((r0) => inHead(r0, t) && r0[4] === q[4]) : [];
      if (q) { const y0 = Math.min(...strips.map((r0) => r0[1])); flow.push({ kind: 'rect', x: t.x0, w: t.x1 - t.x0, y: y0, top: y0, bot: Math.max(...strips.map((r0) => r0[1] + r0[3])), c: q[4] }); }
    }
    for (const q of face.rects) if (!headRects.has(q)) push({ kind: 'rect', x: q[0], w: q[2], y: q[1], top: q[1], bot: q[1] + q[3], c: q[4] }, q[1] > footTop - 2 ? q[1] + 2 : Math.min(q[1] + q[3], footTop - 1));
    const headLines = new Set<AccountsFace['lines'][number]>();
    for (const { table: t, moved } of builtTables) if (moved) for (const l of face.lines) if (Math.abs(l[0] - l[2]) < 0.9 && l[0] > t.x0 + 1.2 && l[0] < t.x1 - 1.2 && Math.min(l[3], t.hBot) - Math.max(l[1], t.hTop) > 1) headLines.add(l);
    for (const l of face.lines) if (!isFrame(l) && !headLines.has(l)) push(line(...l), Math.min(l[3], l[1] < footTop - 3 ? footTop - 1 : l[3]));
    for (const bt of builtTables) if (bt.moved) for (const c of bt.cols.slice(1)) flow.push(line(c.x0, bt.table.hTop, c.x0, bt.table.hBot, 0.56, bt.table.row.v?.[1] ?? '#101010'));
    let penX = 0;
    for (const d of face.texts) for (const it of label(d)) {
      if (d.j && it.kind === 'text') it.x = penX + it.s * (it.t.startsWith(',') ? 0 : 0.28);
      if (it.kind === 'text') penX = it.x + width(it.t, it.f, it.s);
      push(it, d.y);
    }
    for (const d of face.fields) (face.footFields && inFoot(d.y) ? foot : flow).push(...fieldItems(d));

    if (face.letter) {
      const L = face.letter;
      const name = values.text.companyName ?? '';
      const max = face.w * 0.6;
      const f = fontOf(name, L.b);
      let s = L.s;
      while (width(name, f, s) > max && s > L.s * 0.72) s -= 0.3;
      const names = wrap(name, f, s, max);
      let y = L.y;
      const place = (t: string, ff: PDFFont, ss: number, c: string) => { letter.push(text(t, L.a === 'r' ? L.x - width(t, ff, ss) : L.x, y, ss, ff, c)); };
      names.forEach((t, i) => { if (i) y += s * 1.1; place(t, f, s, L.c); });
      const f2 = L.b2 ? fonts.bold : fonts.regular;
      const rest = (values.blocks.letterLines ?? []).flatMap((t) => wrap(t, f2, L.s2, face.w * 0.5));
      y += Math.max(L.s2 * 1.1, L.y2 - L.y);
      const rules = letter.filter((q) => q.kind === 'line' && q.top > L.y + 2);
      const floor = Math.min(face.letterBottom - 3, ...rules.map((q) => q.top - 1.5));
      const lh = Math.min(L.lh, rest.length > 1 ? Math.max(L.s2 * 1.12, (floor - y) / (rest.length - 1)) : L.lh);
      for (const t of rest) { place(t, f2, L.s2, L.c2); y += lh; }
      const over = y - lh + L.s2 * 0.25 - floor;
      if (over > 0 && rest.length) {
        grows.push({ from: 0, at: face.letterBottom - 0.5, by: over });
        for (const q of rules) { q.y += over; q.top += over; q.bot += over; }
      }
    }
    const letterGrow = grows.filter((g) => Math.abs(g.at - (face.letterBottom - 0.5)) < 0.01).reduce((p, g) => p + g.by, 0);

    // Room already opened between a field and the next item counts towards its need.
    grows.sort((p, q) => p.at - q.at);
    const steps: Grow[] = [];
    for (const g of grows) {
      const opened = steps.reduce((p, q) => (q.at > g.from && q.at <= g.at ? p + q.by : p), 0);
      if (g.by - opened > 0.05) steps.push({ ...g, by: g.by - opened });
    }
    const main = builtTables.find((t) => t.table.k === 'charges') ?? builtTables[builtTables.length - 1];
    const tableH = (bt: Built) => bt.rows.reduce((p, q) => p + q.h, 0);
    for (const bt of builtTables) {
      if (bt === main) continue;
      const by = tableH(bt) - (bt.table.bot - bt.table.hBot);
      if (Math.abs(by) < 0.6) continue;
      steps.push({ from: bt.table.hBot, at: bt.table.bot - 3, by });
    }
    steps.sort((p, q) => p.at - q.at);
    const shift = (y: number, skip = 0) => y + steps.reduce((p, g) => (y > g.at + skip ? p + g.by : p), 0);

    // ---------- pages ----------
    const contentBottom = Math.max(...flow.filter((i) => i.kind !== 'text' || i.lead === i.y).map((i) => i.bot), ...face.tables.map((t) => t.bot), face.letterBottom);
    const pageLimit = face.foot.pinned ? Math.min(footTop - 4, frameBot > face.h * 0.6 ? frameBot - 3 : Infinity) + footMove : face.h - (face.foot.bottom - footTop) - 26;
    const pages: Item[][] = [[]];
    let page = pages[0]!;
    const newPage = () => { page = []; pages.push(page); };
    const emit = (it: Item, dy: number) => {
      page.push({ ...it, y: it.y + dy, top: it.top + dy, bot: it.bot + dy } as Item);
    };
    const tableTop = main ? main.table.hTop : contentBottom + 1;
    const above = flow.filter((i) => (i.kind === 'text' ? (i.lead ?? i.y) <= tableTop : i.top < tableTop - 0.6));
    const belowBase = flow.filter((i) => !above.includes(i));
    const headBand = main ? belowBase.filter((i) => i.bot <= main.table.hBot + 1.6) : [];
    const tail = belowBase.filter((i) => !headBand.includes(i));
    for (const it of above) {
      const top = shift(it.top);
      const bot = shift(it.bot, it.kind === 'text' ? 0 : 0);
      if (it.kind === 'text') { const dy = shift(anchor(it)) - anchor(it); page.push({ ...it, y: it.y + dy, top: it.top + dy, bot: it.bot + dy }); }
      else page.push({ ...it, y: top, top, bot });
    }
    for (const bt of builtTables) if (bt !== main && bt.table.hTop < tableTop) {
      const dy = shift(bt.table.hTop + 1) - (bt.table.hTop + 1);
      bt.head.forEach((h) => emit(h, dy));
      let y = bt.table.hBot + dy;
      bt.rows.forEach((row, i) => { rowItems(bt, row, y, i === bt.rows.length - 1).forEach((it) => page.push(it)); y += row.h; });
    }
    let cursor = main ? main.table.hBot : contentBottom;
    const contTop = Math.max(face.letterBottom + letterGrow, frameTop) + 8;
    if (main) {
      let dy = shift(main.table.hTop + 1) - (main.table.hTop + 1);
      const drawHead = (d: number) => { headBand.forEach((h) => emit(h, d)); main.head.forEach((h) => emit(h, d)); };
      if (main.table.hBot + dy + main.rows[0]!.h > pageLimit) { newPage(); dy = contTop - main.table.hTop; }
      drawHead(dy);
      cursor = main.table.hBot + dy;
      main.rows.forEach((row, i) => {
        const next = main.rows[i + 1];
        const keep = next && (next.sum || styleOf(main.table, row.data, 0)?.keep || (main.table.split && styleOf(main.table, row.data, main.table.split)?.keep)) ? next.h : 0;
        if (cursor + row.h + keep > pageLimit && !row.sum) {
          const lastRule = main.table.row.rule ?? main.table.row.end;
          if (lastRule) page.push(line(main.table.x0, cursor, main.table.x1, cursor, lastRule[0], lastRule[1]));
          newPage();
          dy = contTop - main.table.hTop;
          drawHead(dy);
          cursor = main.table.hBot + dy;
        }
        rowItems(main, row, cursor, i === main.rows.length - 1).forEach((it) => page.push(it));
        cursor += row.h;
      });
    }
    // Tail: a fixed gap in the reference (pre-printed totals) is used up before anything moves.
    const refBot = main ? main.table.bot : contentBottom;
    const tailTables = builtTables.filter((t) => t !== main && t.table.hTop >= tableTop);
    type Block = { top: number; bot: number; items: Item[]; tables: Built[] };
    const spans = [...tail.map((i) => (i.kind === 'text' && i.lead !== i.y ? { top: (i.lead ?? i.y) - i.s * 0.7, bot: (i.lead ?? i.y), i } : { top: i.top, bot: i.bot, i })), ...tailTables.map((t) => ({ top: t.table.hTop, bot: t.table.bot, t }))].sort((p, q) => p.top - q.top) as Array<{ top: number; bot: number; i?: Item; t?: Built }>;
    const blocks: Block[] = [];
    for (const sp of spans) {
      const last = blocks[blocks.length - 1];
      const target = last && sp.top < last.bot + 0.4 ? last : (blocks.push({ top: sp.top, bot: sp.bot, items: [], tables: [] }), blocks[blocks.length - 1]!);
      target.bot = Math.max(target.bot, sp.bot);
      if (sp.i) target.items.push(sp.i); else target.tables.push(sp.t!);
    }
    // A wide gap marks content placed low on the page: it stays there until the space above is used up.
    let tailDy = cursor - refBot;
    const tailSteps = steps.filter((g) => g.at > refBot);
    // Totals stay with their amounts: total rows and the tax box move as one group.
    const totalsBottom = Math.max(refBot, ...face.fields.filter((d) => /^(total|subtotal|tax|totalWords|subtotalWords)$/.test(d.k)).map((d) => d.y + 3));
    const groupEnd = Math.max(...blocks.filter((q) => q.top < totalsBottom).map((q) => q.bot), refBot);
    blocks.forEach((block, bi) => {
      const before = tailSteps.reduce((p, g) => (block.top > g.at ? p + g.by : p), 0);
      const grown = tailSteps.reduce((p, g) => (g.at >= block.top && g.at <= block.bot + 0.5 ? p + g.by : p), 0);
      const gap = block.top - (bi ? blocks[bi - 1]!.bot : refBot);
      if (gap > 40) {
        const want = tailDy + before;
        const held = Math.max(pages.length > 1 ? want - (gap - 14) : 0, want - (gap - 14));
        tailDy = held - before;
      }
      let dy = tailDy + before;
      const unit = block.top < totalsBottom ? Math.max(groupEnd, block.bot) : block.bot;
      const splitHere = bi === 0 || block.top >= totalsBottom;
      // Wrapped lines reach below their field's own block.
      const deepest = Math.max(unit + grown, ...block.items.map((it) => it.bot + tailSteps.reduce((p, g) => (g.at >= block.top && it.kind === 'text' && anchor(it) > g.at ? p + g.by : p), 0)));
      const long = block.tables.find((t) => t.table.k === 'os' && t.rows.length > 1);
      const least = long ? long.table.hBot + long.rows[0]!.h : deepest;
      if (splitHere && (dy + grown > 0.5 || footMove) && least + dy > pageLimit) {
        newPage();
        const ndy = contTop + 4 - block.top;
        tailDy += ndy - dy;
        dy = ndy;
      }
      const inner = (y: number) => y + dy + tailSteps.reduce((p, g) => (g.at >= block.top && y > g.at ? p + g.by : p), 0) ;
      // Totals printed right under a list that continues on the next page.
      const under = long && face.longTail ? block.items.filter((it) => (it.kind === 'text' ? (it.lead ?? it.y) : it.top) > long.table.bot - 1) : [];
      const underH = long && face.longTail ? Math.max(unit, ...under.map((it) => it.bot)) - long.table.bot : 0;
      const first = page;
      const from = page.length;
      const beganAt = tailDy;
      for (const it of block.items) {
        if (it.kind === 'text') { const d = inner(anchor(it)) - anchor(it); page.push({ ...it, y: it.y + d, top: it.top + d, bot: it.bot + d }); }
        else { const top = inner(it.top); page.push({ ...it, y: top, top, bot: inner(it.bot) }); }
      }
      for (const bt of block.tables) {
        const d = inner(bt.table.hTop + 1) - (bt.table.hTop + 1);
        bt.head.forEach((h) => emit(h, d));
        let y = bt.table.hBot + d;
        bt.rows.forEach((row, i) => {
          if (bt === long && i && y + row.h + (i === bt.rows.length - 1 ? underH : 0) > pageLimit) {
            // A long list of unpaid invoices continues under a repeated heading.
            const rule = bt.table.row.rule ?? bt.table.row.end;
            if (rule) page.push(line(bt.table.x0, y, bt.table.x1, y, rule[0], rule[1]));
            newPage();
            const nd = contTop + 4 - bt.table.hTop;
            [...block.items.filter((it) => it.top > bt.table.hTop - 1.6 && it.bot < bt.table.hBot + 1.6), ...bt.head].forEach((h) => emit(h, nd));
            tailDy += bt.table.hBot + nd - y;
            y = bt.table.hBot + nd;
          }
          rowItems(bt, row, y, i === bt.rows.length - 1).forEach((it) => page.push(it));
          y += row.h;
        });
      }
      if (under.length && page !== first) {
        const put = first.slice(from, from + block.items.length);
        const moved = put.filter((_, i) => under.includes(block.items[i]!));
        first.splice(from, block.items.length, ...put.filter((it) => !moved.includes(it)).map((it) => (it.kind === 'line' && it.bot > pageLimit ? { ...it, bot: pageLimit } : it)));
        moved.forEach((it) => emit(it, tailDy - beganAt));
      }
    });

  // ---------- paint ----------
    const order = { rect: 0, line: 1, text: 2 } as const;
    const paint = (offset: number, total: number, copy = '') => pages.forEach((items, i) => {
      const p = doc.addPage([face.w, face.h]);
      const Y = (y: number) => face.h - y;
      const draw = (it: Item) => {
        if (it.kind === 'rect') { p.drawRectangle({ x: it.x, y: Y(it.bot), width: it.w, height: it.bot - it.top, color: ink(it.c) }); return; }
        if (it.kind === 'line') { p.drawLine({ start: { x: it.x1, y: Y(it.top) }, end: { x: it.x2, y: Y(it.bot) }, thickness: Math.min(it.w, 1.6), color: ink(it.c) }); return; }
        const t = it.t.replace('{page}', String(offset + i + 1)).replace('{pages}', String(total)).replace('{copy}', copy);
        // The copy name is centred where its placeholder stood.
        const x = it.t.includes('{copy}') ? it.x + (width(it.t, it.f, it.s) - width(t, it.f, it.s)) / 2 : it.x;
        let pen = x;
        for (const [q, g] of pieces(t, it.f)) { p.drawText(safe(q, g), { x: pen, y: Y(it.y), size: it.s, font: g, color: ink(it.c), ...(it.turn ? { rotate: degrees(it.turn) } : {}) }); pen += width(q, g, it.s); }
      };
      const deepest = Math.max(contTop, ...items.map((q) => q.bot));
      const footDy = face.foot.pinned ? footMove : pages.length === 1 ? Math.max(deepest + 6 - footTop, Math.min(deepest - Math.min(contentBottom, footTop), face.h - 14 - face.foot.bottom)) : deepest + 14 - footTop;
      const all: Item[] = [...letter, ...items, ...foot.map((q) => ({ ...q, y: q.y + footDy, top: q.top + footDy, bot: q.bot + footDy }) as Item), ...frames.map((l) => line(l[0], l[1], l[2], l[3] + footDy, l[4], l[5]))];
      all.sort((x, y) => order[x.kind] - order[y.kind]).forEach(draw);
      if (logo && face.logo) {
        const k = Math.min(face.logo.w / logo.width, face.logo.h / logo.height);
        p.drawImage(logo, { x: face.logo.x + (face.logo.a === 'c' ? (face.logo.w - logo.width * k) / 2 : 0), y: face.h - face.logo.y - (face.logo.h + logo.height * k) / 2, width: logo.width * k, height: logo.height * k });
      }
    });
    return { count: pages.length, paint };
  };

  const first = face.before && layout(face.before);
  const invoice = layout(face);
  const copies = face.copies ?? [''];
  const total = (first?.count ?? 0) + invoice.count * copies.length;
  first?.paint(0, total);
  copies.forEach((copy, i) => invoice.paint((first?.count ?? 0) + i * invoice.count, total, copy));
  const bytes = await doc.save();
  return new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
}
