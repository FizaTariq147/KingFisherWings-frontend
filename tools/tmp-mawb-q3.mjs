import fs from 'node:fs';
const s = JSON.parse(fs.readFileSync('reports/specs/MAWB_DRAFT_REPORT_FORMAT.json', 'utf8'));
const base = s.pages[0].spans;
s.pages.forEach((p, i) => {
  const diff = p.spans.filter((sp, k) => {
    const b = base[k];
    return !b || b.text !== sp.text || b.x !== sp.x || b.y !== sp.y;
  });
  console.log(i + 1, diff.map((d) => `${d.text}@${d.x},${d.y},${d.size},${d.font},${d.role}`).join(' | '));
});
console.log(JSON.stringify(s.slots), JSON.stringify(s.bindings).slice(0, 600));
console.log(fs.readFileSync('reports/specs/MAWB_DRAFT_REPORT_FORMAT.dynamic.csv', 'utf8').slice(0, 1500));
