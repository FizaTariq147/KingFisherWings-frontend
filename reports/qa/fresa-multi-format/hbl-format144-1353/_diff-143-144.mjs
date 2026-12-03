import fs from 'node:fs';
import path from 'node:path';

const P143 = path.resolve('reports/qa/fresa-multi-format/hbl-format143-1341');
const P144 = path.resolve('reports/qa/fresa-multi-format/hbl-format144-1353');

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function normLine(l) {
  return l.map((n) => +n.toFixed(1)).join(',');
}

function labelStrings(texts) {
  const out = new Set();
  for (const t of texts) {
    const s = String(t.str || '').trim();
    if (!s) continue;
    if (s.length > 3 && /[A-Za-z]/.test(s) && !/\d{4,}/.test(s)) out.add(s);
  }
  return out;
}

function findTexts(texts, pred) {
  return texts.filter((t) => pred(String(t.str || '')));
}

const g143 = readJson(path.join(P143, '_pin-geom-p1.json'));
const g144 = readJson(path.join(P144, '_pin-geom-p1.json'));
const t143 = readJson(path.join(P143, '_pin-texts-p1.json'));
const t144 = readJson(path.join(P144, '_pin-texts-p1.json'));
const meta144 = readJson(path.join(P144, '_page-meta.json'));

const set143 = new Set(g143.lines.map(normLine));
const set144 = new Set(g144.lines.map(normLine));
const only143 = [...set143].filter((l) => !set144.has(l));
const only144 = [...set144].filter((l) => !set143.has(l));

const labels143 = labelStrings(t143);
const labels144 = labelStrings(t144);
const labelOnly143 = [...labels143].filter((s) => !labels144.has(s)).sort();
const labelOnly144 = [...labels144].filter((s) => !labels143.has(s)).sort();

function letterhead(texts) {
  const keys = ['LOGISTICS', 'MUMBAI', 'Phone', 'Email', 'support@', 'TEL:', 'DUBAI', 'DEMO'];
  return texts
    .filter((t) => keys.some((k) => String(t.str).includes(k)))
    .map((t) => ({ str: t.str.trim(), x: t.x, y: t.y, size: t.size }))
  .sort((a, b) => b.y - a.y || a.x - b.x);
}

const report = {
  page: {
    format143: { pages: 1, lines: g143.linesCount, texts: g143.textsCount, imgs: g143.imgs },
    format144: {
      pages: meta144.numPages,
      sizePt: [meta144.widthPt, meta144.heightPt],
      lines: g144.linesCount,
      texts: g144.textsCount,
      imgs: g144.imgs,
      form_background: g144.form_background,
    },
  },
  lineDelta: { onlyIn143Count: only143.length, onlyIn144Count: only144.length, onlyIn143: only143.slice(0, 40), onlyIn144: only144.slice(0, 40) },
  labelDelta: { onlyIn143: labelOnly143, onlyIn144: labelOnly144 },
  letterhead143: letterhead(t143),
  letterhead144: letterhead(t144),
  delivery143: findTexts(t143, (s) => /delivery|apply to|Agent/i.test(s)),
  delivery144: findTexts(t144, (s) => /delivery|Agent/i.test(s)),
  signature143: findTexts(t143, (s) => /For and on behalf|Signed|As Carrier|As Agent|^\s*By/i.test(s)),
  signature144: findTexts(t144, (s) => /For and on behalf|Signed|As Carrier|As Agent|^\s*By/i.test(s)),
  draft143: findTexts(t143, (s) => /DRAFT/i.test(s)),
  draft144: findTexts(t144, (s) => /DRAFT/i.test(s)),
  title143: findTexts(t143, (s) => /BILL OF LADING|BL NO/i.test(s)),
  title144: findTexts(t144, (s) => /BILL OF LADING|B\/L/i.test(s)),
};

fs.writeFileSync(path.join(P144, '_diff-143-144.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));