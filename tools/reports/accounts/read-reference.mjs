/**
 * Reads one reference PDF with mupdf and returns text runs, lines and fills in
 * top-down view coordinates (page rotation already applied).
 */
import fs from 'node:fs';
import * as mupdf from 'mupdf';

const r1 = (n) => Math.round(n * 100) / 100;
const hex = (color) => {
  const c = color.length === 1 ? [color[0], color[0], color[0]] : color.length === 4
    ? [0, 1, 2].map((i) => 1 - Math.min(1, color[i] + color[3])) : color;
  return `#${c.slice(0, 3).map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('')}`;
};
const ARABIC = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

/** Presentation forms in visual order become logical Unicode text. */
export function logicalArabic(text) {
  if (!ARABIC.test(text)) return text;
  const tokens = text.match(/[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF\s]+|[^\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]+/g) || [];
  return tokens.reverse().map((t) => (ARABIC.test(t) ? [...t].reverse().join('') : t)).join('').normalize('NFKC').replace(/\s+/g, ' ').trim();
}

export function readReference(file, pageIndex = 0) {
  const doc = mupdf.Document.openDocument(typeof file === 'string' ? fs.readFileSync(file) : file, 'application/pdf');
  const page = doc.loadPage(pageIndex);
  const [bx, by, bx2, by2] = page.getBounds();
  const width = r1(bx2 - bx);
  const height = r1(by2 - by);
  const glyphs = [];
  const lines = [];
  const rects = [];
  const images = [];

  const addShape = (path, ctm, color, stroke) => {
    const subs = [];
    let cur = null;
    const pt = (x, y) => [ctm[0] * x + ctm[2] * y + ctm[4] - bx, ctm[1] * x + ctm[3] * y + ctm[5] - by];
    path.walk({
      moveTo(x, y) { cur = [pt(x, y)]; subs.push(cur); },
      lineTo(x, y) { cur?.push(pt(x, y)); },
      curveTo(a, b, c, d, x, y) { cur?.push(pt(x, y)); },
      closePath() { if (cur?.length) cur.push(cur[0]); },
    });
    const scale = Math.hypot(ctm[0], ctm[1]) || 1;
    for (const pts of subs) {
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      if (x1 < 0 || y1 < 0 || x0 > width || y0 > height) continue;
      if (stroke == null) {
        if (color === '#ffffff') continue;
        const w = x1 - x0;
        const h = y1 - y0;
        if (w < 1.6 && h < 1.6) continue;
        if (h < 1.6) lines.push({ x1: x0, y1: (y0 + y1) / 2, x2: x1, y2: (y0 + y1) / 2, w: Math.max(0.3, h), c: color });
        else if (w < 1.6) lines.push({ x1: (x0 + x1) / 2, y1: y0, x2: (x0 + x1) / 2, y2: y1, w: Math.max(0.3, w), c: color });
        else rects.push({ x: x0, y: y0, w, h, c: color });
      } else {
        for (let i = 1; i < pts.length; i += 1) {
          const [a, b] = [pts[i - 1], pts[i]];
          if (Math.abs(a[0] - b[0]) > 0.6 && Math.abs(a[1] - b[1]) > 0.6) continue;
          if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.8) continue;
          lines.push({ x1: Math.min(a[0], b[0]), y1: Math.min(a[1], b[1]), x2: Math.max(a[0], b[0]), y2: Math.max(a[1], b[1]), w: Math.max(0.3, stroke * scale), c: color });
        }
      }
    }
  };
  const addText = (text, ctm, color, stroke = 0) => text.walk({
    showGlyph(font, trm, gid, unicode) {
      if (gid < 0 && unicode < 0) return;
      const x = ctm[0] * trm[4] + ctm[2] * trm[5] + ctm[4] - bx;
      const y = ctm[1] * trm[4] + ctm[3] * trm[5] + ctm[5] - by;
      const dx = ctm[0] * trm[0] + ctm[2] * trm[1];
      const dy = ctm[1] * trm[0] + ctm[3] * trm[1];
      const size = Math.hypot(trm[2], trm[3]) * Math.hypot(ctm[2], ctm[3]);
      const adv = gid >= 0 ? font.advanceGlyph(gid, 0) * Math.hypot(dx, dy) : 0;
      glyphs.push({ ch: unicode > 0 ? String.fromCodePoint(unicode) : '', x, y, size, adv, font: font.getName(), color, stroke, turn: Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 90 : 270) : 0 });
    },
  });
  const device = new mupdf.Device({
    fillPath(path, eo, ctm, cs, color) { addShape(path, ctm, hex(color), null); },
    strokePath(path, stroke, ctm, cs, color) { addShape(path, ctm, hex(color), stroke.getLineWidth()); },
    fillText(text, ctm, cs, color) { addText(text, ctm, hex(color)); },
    strokeText(text, stroke, ctm, cs, color) { addText(text, ctm, hex(color), 1); },
    fillImage(image, ctm) {
      const xs = [ctm[4], ctm[4] + ctm[0] + ctm[2]];
      const ys = [ctm[5], ctm[5] + ctm[1] + ctm[3]];
      images.push({ x: r1(Math.min(...xs) - bx), y: r1(Math.min(...ys) - by), w: r1(Math.abs(xs[1] - xs[0])), h: r1(Math.abs(ys[1] - ys[0])) });
    },
  });
  page.run(device, mupdf.Matrix.identity);

  // Sideways content (Format-2) is turned upright; the page is then landscape.
  const turned = glyphs.filter((g) => g.turn).length > glyphs.length / 2 ? glyphs.find((g) => g.turn).turn : 0;
  let [W, H] = [width, height];
  if (turned) {
    const map = turned === 90 ? (x, y) => [height - y, x] : (x, y) => [y, width - x];
    [W, H] = [height, width];
    for (const g of glyphs) [g.x, g.y] = map(g.x, g.y);
    for (const l of lines) {
      const a = map(l.x1, l.y1); const b = map(l.x2, l.y2);
      Object.assign(l, { x1: Math.min(a[0], b[0]), y1: Math.min(a[1], b[1]), x2: Math.max(a[0], b[0]), y2: Math.max(a[1], b[1]) });
    }
    for (const box of [...rects, ...images]) {
      const a = map(box.x, box.y); const b = map(box.x + box.w, box.y + box.h);
      Object.assign(box, { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) });
    }
  }

  // Glyphs to runs.
  const seen = new Set();
  const seenAt = new Map(); // fill plus stroke of one glyph is synthetic bold
  const rows = [];
  for (const g of glyphs) {
    const key = `${g.ch}|${g.x.toFixed(1)}|${g.y.toFixed(1)}`;
    if (seen.has(key)) { const twin = seenAt.get(key); if (twin && g.stroke) twin.font = twin.font.replace(/( Bold)?$/, ' Bold'); continue; }
    if (g.x < -2 || g.x > W + 2 || g.y < 0 || g.y > H + 2) continue;
    seen.add(key); seenAt.set(key, g);
    let row = rows.find((r) => Math.abs(r.y - g.y) < 0.6);
    if (!row) rows.push((row = { y: g.y, list: [] }));
    row.list.push(g);
  }
  const runs = [];
  for (const row of rows) {
    row.list.sort((a, b) => a.x - b.x);
    let run = null;
    for (const g of row.list) {
      const blank = !g.ch.trim();
      const gap = run ? g.x - run.end : 0;
      const same = run && Math.abs(run.size - g.size) < 0.3 && run.font === g.font && run.color === g.color;
      if (blank) { if (run) run.pend = true; continue; }
      if (!run || gap > g.size * 0.95 || !same) {
        run = { text: '', words: [], x: g.x, end: g.x, y: row.y, size: g.size, font: g.font, color: g.color, pend: false };
        runs.push(run);
      } else if (gap > g.size * 0.17 || (run.pend && gap > g.size * 0.08)) { run.text += ' '; run.open = false; }
      if (!run.open) { run.words.push({ t: '', x: g.x, e: g.x }); run.open = true; }
      const word = run.words[run.words.length - 1];
      word.t += g.ch; word.e = Math.max(word.e, g.x + g.adv);
      run.text += g.ch;
      run.pend = false;
      run.end = Math.max(run.end, g.x + g.adv);
    }
  }
  const uniq = new Map();
  for (const l of lines) {
    const k = [l.x1, l.y1, l.x2, l.y2].map((n) => Math.round(n * 2)).join();
    if (!uniq.has(k)) uniq.set(k, l);
  }
  const round = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? r1(v) : v]));
  return {
    pages: doc.countPages(), width: r1(W), height: r1(H), turned,
    runs: runs.map((r) => round({ t: logicalArabic(r.text.replace(/\s+/g, ' ').trim()), x: r.x, y: r.y, w: r.end - r.x, s: r.size, b: /bold|black/i.test(r.font) ? 1 : 0, m: /cour|consol|mono/i.test(r.font) ? 1 : 0, c: r.color, words: r.words.map((q) => ({ t: q.t, x: r1(q.x), e: r1(q.e) })) })).sort((a, b) => a.y - b.y || a.x - b.x),
    lines: [...uniq.values()].map(round), rects: rects.map(round), images: images.map(round),
  };
}
