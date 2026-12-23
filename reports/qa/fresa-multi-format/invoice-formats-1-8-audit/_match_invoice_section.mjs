import { readFileSync } from 'node:fs';

const page = readFileSync(
  'C:/Users/fizat/.grok/agent-host-daemon/projects/D-KingFisherWings-frontend/agent-tools/015941ec-7b4a-4ad7-883a-c672cc3ef479.txt',
  'utf8',
);
const lines = page.split(/\r?\n/);
const start = lines.findIndex((l) => l.trim() === '### Invoice Formats');
const end = lines.findIndex((l, i) => i > start && l.startsWith('### '));
const official = [];
for (const line of lines.slice(start + 1, end)) {
  const m = line.match(/^\d+\.\s+(.*)$/);
  if (m) official.push(m[1].trim());
}

const registry = readFileSync('src/features/reports/data/fresaReportRegistry.generated.ts', 'utf8');
const entries = [];
const re = /"code":\s*"([^"]+)"[\s\S]*?"name":\s*"([^"]+)"/g;
let match;
while ((match = re.exec(registry))) entries.push({ code: match[1], name: match[2] });

function norm(s) {
  return s
    .toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const byNorm = new Map();
for (const e of entries) {
  const k = norm(e.name);
  if (!byNorm.has(k)) byNorm.set(k, []);
  byNorm.get(k).push(e);
}

console.log('official', official.length, 'registry', entries.length);
for (let i = 0; i < official.length; i++) {
  const name = official[i];
  const hits = byNorm.get(norm(name)) || [];
  if (hits.length === 1) {
    console.log(`${i + 1}\tOK\t${hits[0].code}\t${name}`);
  } else if (hits.length > 1) {
    console.log(`${i + 1}\tMULTI\t${hits.map((h) => h.code).join('|')}\t${name}`);
  } else {
    const loose = entries.filter((e) => norm(e.name).includes(norm(name)) || norm(name).includes(norm(e.name)));
    console.log(`${i + 1}\tMISS\t${loose.slice(0, 4).map((h) => h.code + '=' + h.name).join(' || ')}\t${name}`);
  }
}
