/** Builds the face of one finance reference from its specification and the reference PDF. */
import { classify, sanitizeText } from './classify.mjs';

const NUMERIC = /^(b\d+|os|amount|running|days|debit|credit|opening|closing|fcy\w*|orgAmount|exRate|unmatched|credit(Days|Amount)|income|expense)$/;
const r1 = (n) => Math.round(n * 10) / 10;

export function financeFace(ref, code, spec) {
  const own = ref;
  // The reader's short run names, spelled out.
  ref = { ...ref, runs: ref.runs.map((r) => ({ ...r, text: r.words.map((w) => w.t).join(' '), size: r.s, bold: r.b ? 1 : 0, color: r.c, end: r.words[r.words.length - 1].e })) };
  const base = classify(own, code).face;
  const W = ref.width;
  const bold = (r) => r.bold;
  const near = (r, key) => { const [y, x] = key.split('|').map(Number); return Math.abs(r.y - y) < 1.1 && Math.abs(r.x - x) < 1.1; };
  let runs = ref.runs.filter((r) => r.text.trim() && !(spec.drop || []).some(([a, b]) => r.y > a && r.y < b) && !(spec.dropAt || []).some((k) => near(r, k)));
  const f = { ...spec.f };
  const more = [...(spec.more || [])];
  let end = spec.end;
  const texts = []; const fields = [];
  const txt = (r, t, o = {}) => ({ t, x: r1(r.x), y: r1(r.y), w: r1(r.end - r.x), s: r.size, ...(bold(r) ? { b: 1 } : {}), c: r.color, ...o });
  const fld = (r, k, o) => ({ k, x: r1(o.a === 'r' ? o.xr : r.x), y: r1(r.y), mw: o.mw, s: r.size, ...(bold(r) ? { b: 1 } : {}), c: r.color, a: o.a || 'l', n: o.n || 1, lh: r1(r.size * 1.15), cap: o.cap || o.n || 1, lim: r1(r.y + r.size * 1.15 * ((o.cap || o.n || 1) - 1) + r.size * 0.5), ...(o.pre ? { pre: o.pre } : {}) });

  // Outstanding letters share their wording; the measured positions differ per format.
  if (spec.letter) {
    const words = runs.find((r) => /hundred/i.test(r.text));
    end = Math.max(...ref.lines.filter((l) => l.y1 < words.y - 4 && Math.abs(l.y1 - l.y2) < 1).map((l) => l.y1), spec.box ? 0 : words.y - 13);
    const total = runs.find((r) => Math.abs(r.y - words.y) < 1 && r !== words);
    fields.push(fld(words, 'totalWords', { a: 'r', xr: words.end, mw: words.end - 24 }), fld(total, 'total', { a: 'r', xr: total.end, mw: 90 }));
    const to = runs.find((r) => /^To$/.test(r.text));
    const address = runs.filter((r) => r.y > to.y + 4 && r.y < to.y + 45 && Math.abs(r.x - to.x) < 2);
    fields.push(fld(address[0], 'billTo', { mw: W * 0.6, n: 4 }));
    const gone = new Set([words, total, ...address]);
    const labelRow = runs.find((r) => /^Total O\/S$/.test(r.text));
    if (labelRow) more.push({ k: 'tax', cols: 'os b1 b2 b3 b4 b5 b6 b7', box: 1, head: [labelRow.y - 7.6, labelRow.y + 3.2], end: labelRow.y + 14.3, rowH: 11 });
    const thanks = runs.find((r) => /KINDLY ISSUE/.test(r.text));
    // Where the bank details follow on the very next line, a second line has to make its own room.
    const tight = thanks && runs.some((r) => /^BENEFICIARY NAME/.test(r.text) && r.y - thanks.y < thanks.size * 1.6);
    if (thanks) { fields.push(fld(thanks, 'chequeLine', { mw: W - thanks.x - 22, n: tight ? 1 : 2 })); gone.add(thanks); runs.filter((r) => /^TRANSFER$/.test(r.text)).forEach((r) => gone.add(r)); }
    const bank = { 'BANK NAME': 'bankName', 'A/C NO': 'bankAccountNumber', 'IBAN NO': 'bankIban', 'SWIFT CODE': 'bankSwift' };
    for (const r of runs) {
      if (/^BENEFICIARY NAME/.test(r.text)) { gone.add(r); fields.push(fld(r, 'bankAccountName', { mw: 500, pre: 'BENEFICIARY NAME : ' })); }
      const k = bank[r.text]; const v = k && runs.find((q) => Math.abs(q.y - r.y) < 1 && /^:/.test(q.text));
      if (v) { gone.add(v); fields.push(fld(v, k, { mw: 400, pre: ': ' })); }
    }
    // One sentence printed in several weights: each part starts where the previous one ends.
    const joined = [];
    for (const r of runs.filter((q) => q.y < spec.head[0]).filter((q) => /^\(?\s?\(?(INR |10-FEB)|as details on|settle the same/i.test(q.text) || /past due balance is$/.test(q.text))) {
      gone.add(r);
      const t = r.text.replace(/10-feb-19/i, '{toDate}').replace(/INR [\d,.]+/, '{currencyCode} {total}');
      joined.push(txt(r, t, joined.some((q) => Math.abs(q.y - r.y) < 1) || runs.some((q) => Math.abs(q.y - r.y) < 1 && q.x < r.x - 2) ? { j: 1 } : {}));
    }
    joined.sort((p, q) => p.y - q.y || p.x - q.x);
    runs = runs.filter((r) => !gone.has(r));
    const lead = runs.filter((r) => joined.some((q) => Math.abs(q.y - r.y) < 1));
    runs = runs.filter((r) => !lead.includes(r));
    texts.push(...[...lead.map((r) => txt(r, r.text)), ...joined].sort((p, q) => p.y - q.y || p.x - q.x));
  }

  const tables = [];
  const addTable = (t, k) => {
    const [y0, y1] = t.head;
    const band = ref.lines.filter((l) => Math.abs(l.x1 - l.x2) < 0.8 && l.y1 < y1 + 14 && l.y2 > y0 + 2 && l.y2 - l.y1 < ref.height * 0.3).map((l) => l.x1).sort((a, b) => a - b);
    const x = t.x || band.filter((v, i) => i === 0 || v - band[i - 1] > 3);
    const keys = t.cols.split(' ');
    if (x.length !== keys.length + 1) throw new Error(`${code}: ${keys.length} columns, edges ${x.map(Math.round)}`);
    const inBand = runs.filter((r) => r.y > y0 && r.y < y1);
    const body = runs.filter((r) => r.y >= y1 && r.y < t.end);
    const bodyWords = body.flatMap((r) => r.words);
    const size = t.size || body[0]?.size || inBand[0].size;
    const head = [];
    if (t.headText) {
      const h = inBand[0];
      t.headText.forEach((s, i) => { const rows = s.split('\n'); rows.forEach((q, j) => head.push(txt(h, q, { x: r1(x[i]), w: r1(x[i + 1] - x[i]), a: 'c', y: r1((y0 + y1) / 2 + 2.8 + (j - (rows.length - 1) / 2) * 9) }))); });
    } else for (const r of inBand) {
      let cur = null;
      for (const w of r.words) {
        const i = x.findIndex((q, n) => (w.x + w.e) / 2 >= q && (w.x + w.e) / 2 < x[n + 1]);
        if (cur && cur.i === i) { cur.t += ` ${w.t}`; cur.e = w.e; } else head.push((cur = { i, t: w.t, x: w.x, e: w.e, r }));
      }
    }
    const labels = head.map((h) => (h.r ? txt(h.r, h.t, { x: r1(h.x), w: r1(h.e - h.x) }) : h));
    if (spec.headWords) for (const l of labels) if (spec.headWords[l.t]) l.t = spec.headWords[l.t];
    if (spec.kind === 'profitLossMonths') labels.forEach((l) => { const m = /^2019(\d\d)$/.exec(l.t); if (m) l.t = `{month${Number(m[1])}}`; });
    const cols = keys.map((key, i) => {
      const inside = bodyWords.filter((w) => w.x >= x[i] - 0.5 && w.e <= x[i + 1] + 0.5);
      const right = NUMERIC.test(key);
      const pads = inside.filter((w) => !right || /^[(\d-]/.test(w.t)).map((w) => (right ? x[i + 1] - w.e : w.x - x[i]));
      const p = Math.max(1, Math.min(t.padR && right ? t.padR : 14, pads.length ? Math.min(...pads) : (right && t.padR) || 2));
      return { x0: r1(x[i]), x1: r1(x[i + 1]), k: key, h: labels.filter((l) => (l.x + l.w / 2) >= x[i] && (l.x + l.w / 2) < x[i + 1]).map((l) => l.t).join(' '), a: key === 'currency' ? 'c' : right ? 'r' : 'l', p: r1(p), s: right || !t.size ? size : body[0]?.size ?? size, c: '#000000' };
    });
    const rowLines = ref.lines.filter((l) => l.y1 > y1 + 2 && l.y1 < t.end + 2 && !/^#[ef]/i.test(l.c));
    const style = (l) => (l ? [r1(Math.min(l.w, 1)), l.c] : [0.6, '#000000']);
    const h = rowLines.find((l) => Math.abs(l.y1 - l.y2) < 0.8); const v = rowLines.find((l) => Math.abs(l.x1 - l.x2) < 0.8 && l.x1 > x[0] + 3 && l.x1 < x[x.length - 1] - 3);
    tables.push({
      k, x0: r1(x[0]), x1: r1(x[x.length - 1]), hTop: y0, hBot: y1, bot: r1(t.end), cols, head: labels,
      sum: t.sum ? { h: t.sum.h, b: 1, s: size, label: t.sum.label, lx: t.sum.lx, ...(t.sum.rule ? { rule: 1 } : {}), cols: keys.map((q) => (NUMERIC.test(q) && !/exRate|creditDays|fcy/.test(q) ? 1 : 0)) } : null,
      row: { h: t.rowH, rule: t.box || t.rule ? style(h) : null, v: t.box || t.vIn ? style(v) : null, end: t.box || t.rule || t.endRule ? style(h) : null, ...(t.top ? { top: 1 } : {}) },
      ...(t.styles ? { styles: Object.fromEntries(Object.entries(t.styles)) } : {}), ...(t.split ? { split: t.split } : {}),
    });
    runs = runs.filter((r) => !(r.y > y0 && r.y < t.end));
  };
  if (!spec.noTable) addTable({ ...spec, end }, spec.swap ? 'cargo' : 'charges');
  for (const t of more) addTable(t, t.k);

  const areas = tables.map((t) => [t.x0 - 1.5, t.hBot + 1, t.x1 + 1.5, t.bot + 0.8]);
  const inRows = (x0, ya, x1, yb) => areas.some(([a, b, c, d]) => x0 >= a && x1 <= c && ya >= b && yb <= d + 0.4);
  const crosses = (l) => Math.abs(l.x1 - l.x2) < 0.8 && areas.some(([a, b, c, d]) => l.x1 > a + 3 && l.x1 < c - 3 && l.y1 < d && l.y2 > b + 4);
  // A side rule that starts in the header band ends with it; the renderer draws the rows' own sides.
  const clip = (l) => {
    const t = Math.abs(l.x1 - l.x2) < 0.8 && tables.find((q) => l.x1 > q.x0 - 1.5 && l.x1 < q.x1 + 1.5 && l.y1 > q.hTop - 2 && l.y1 < q.bot && l.y2 > q.hBot + 1 && l.y2 < q.bot + 2);
    return t ? { ...l, y2: t.hBot } : l;
  };
  const lines = ref.lines.map(clip).filter((l) => l.y2 - l.y1 > 0.3 || Math.abs(l.x1 - l.x2) > 0.8).filter((l) => !inRows(l.x1, l.y1, l.x2, l.y2) && !crosses(l) && !(l.y1 > 815 && ref.height < 843 && ref.height > 841.5 && spec.drop && !spec.keepLines)).map((l) => [r1(l.x1), r1(l.y1), r1(l.x2), r1(l.y2), r1(Math.max(0.3, l.w)), l.c]);
  // A fill painted over by a later one of the same size is never seen, and must not be taken for the colour of the header.
  const hidden = (q, i, all) => !spec.keepUnder && all.slice(i + 1).some((o) => o.c !== q.c && Math.abs(o.x - q.x) + Math.abs(o.y - q.y) + Math.abs(o.w - q.w) + Math.abs(o.h - q.h) < 0.5);
  const rects = ref.rects.filter((q, i, all) => !hidden(q, i, all) && !inRows(q.x, q.y, q.x + q.w, q.y + q.h)).map((q) => [r1(q.x), r1(q.y), r1(q.w), r1(q.h), q.c]);

  // The header band belongs to its table, so it is repeated with the headings on every page.
  for (const t of tables) if (t.k === 'charges' && !spec.keepUnder) {
    const band = Math.min(...rects.filter((q) => q[1] > t.hTop - 2.5 && q[1] < t.hTop && q[1] + q[3] < t.hBot + 1.5 && q[0] > t.x0 - 2 && q[0] + q[2] < t.x1 + 2).map((q) => q[1]));
    if (Number.isFinite(band)) t.hTop = band;
  }

  // A page border printed in pieces is one frame.
  for (const x of [Math.min(...lines.map((l) => l[0])), Math.max(...lines.map((l) => l[2]))]) {
    const side = lines.filter((l) => Math.abs(l[0] - l[2]) < 0.8 && Math.abs(l[0] - x) < 1.2);
    const y0 = Math.min(...side.map((l) => l[1])); const y1 = Math.max(...side.map((l) => l[3]));
    if (side.length < 3 || y1 - y0 < ref.height * 0.5) continue;
    side.forEach((l) => lines.splice(lines.indexOf(l), 1));
    lines.push([side[0][0], y0, side[0][0], y1, side[0][4], side[0][5]]);
  }
  // The footer starts at its coloured band.
  const foot = spec.footTop ? { top: spec.footTop, pinned: true, bottom: spec.footBottom ?? ref.height - 14 } : { ...base.foot };
  const band = ref.rects.find((q) => q.y > ref.height * 0.25 && q.y < foot.top && q.y + q.h > foot.top + 4 && q.h < 30 && q.w > 100);
  if (band && !spec.footTop) foot.top = r1(band.y - 0.3);
  const letterBottom = spec.noLetter ? 0 : (spec.letterBottom ?? base.letterBottom);
  const unmatched = new Set(Object.keys(f));
  for (const r of runs) {
    if (!spec.noLetter && r.y < letterBottom) continue;
    const key = Object.keys(f).find((q) => near(r, q));
    if (key) {
      unmatched.delete(key);
      const o = f[key];
      if (o.t != null) texts.push(txt(r, o.t, o.a === 'c' ? { a: 'c' } : o.a === 'r' ? { a: 'r', x: r1(o.xr ?? r.end), w: 0 } : {}));
      else fields.push(fld(r, o.k, { ...o, ...(o.block ? { n: o.n || 4 } : {}) }));
      continue;
    }
    texts.push(txt(r, sanitizeText(r.text.replace(/RAM@FRESATECHNOLOGIES.COM/, 'RAM'))));
  }
  // Values the sample left empty still have a printed place.
  for (const a of spec.add || []) { const like = ref.runs.find((r) => near(r, a.like)); fields.push(fld({ ...like, x: a.x, y: a.y }, a.k, a)); }
  const face = { code, finance: spec.kind, ...(spec.swap ? { swap: 1 } : {}), w: W, h: ref.height, letterBottom, letter: spec.noLetter ? null : base.letter, logo: spec.noLetter ? null : base.logo, foot, rects, lines, texts, fields, tables };
  return { face, unmatched: [...unmatched] };
}
