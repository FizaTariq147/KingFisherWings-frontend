import fs from 'node:fs';
const c = JSON.parse(fs.readFileSync('reports/specs/MAWB_DRAFT_REPORT_FORMAT.chrome.json', 'utf8'));
console.log(c.phrases.filter((b) => b.px[1] > 2400).map((b) => b.px.join(',')).join(' | '));
