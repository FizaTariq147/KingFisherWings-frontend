/** node tools/reports/accounts/build-faces.mjs [CODE...] : writes faces that pass the gate, and the code -> face routes. */
import fs from 'node:fs';
import path from 'node:path';
import { readReference } from './read-reference.mjs';
import { classify } from './classify.mjs';
import { gateFace } from './gate.mjs';
import { INVOICE, join, prepare } from './invoice-specs.mjs';
// FACES_OUT writes somewhere else and leaves the routes alone.
const out = process.env.FACES_OUT || 'src/features/reports/accounts/faces';
const targets = JSON.parse(fs.readFileSync('tools/reports/accounts/targets.json', 'utf8'));
const only = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const reports = [];
for (const { code, file } of targets) {
  if (only.length && !only.some((o) => code.startsWith(o))) continue;
  try {
    const spec = INVOICE[code] || {};
    const read = (s) => classify(prepare(s.join ? join(readReference(file, s.page || 0), readReference(file, (s.page || 0) + 1), s.join) : readReference(file, s.page || 0), s), code, s);
    const { face, report } = read(spec);
    const gate = gateFace(face, spec);
    // The two sheets are one page of content that breaks where the live lines need it; the footer moves to the foot of each sheet.
    if (spec.join) { face.h = readReference(file, 0).height; face.foot.pinned = true; face.foot.dy = Math.round((face.h - 10 - face.foot.bottom) * 10) / 10; }
    if (spec.outstanding) face.outstanding = spec.outstanding;
    if (spec.taxLine) face.taxLine = 1;
    if (spec.copies) face.copies = spec.copies;
    if (spec.before) {
      const first = read(spec.before);
      gate.push(...gateFace(first.face, spec.before).map((g) => `notice: ${g}`));
      report.issues.push(...first.report.issues.map((g) => `notice: ${g}`)); report.dropped.push(...first.report.dropped);
      face.before = first.face;
    }
    gate.push(...report.issues.filter((g) => /not found|nothing at/.test(g)));
    const target = path.join(out, `${code}.json`);
    if (gate.length) fs.rmSync(target, { force: true }); else fs.writeFileSync(target, `${JSON.stringify(face)}\n`);
    reports.push({ ...report, gate, tables: face.tables.map((t) => `${t.k}[${t.cols.map((c) => c.k).join(',')}]${t.sum ? '+sum' : ''}`), keys: face.fields.map((f) => f.k) });
  } catch (error) { reports.push({ code, issues: [`failed: ${error.stack.split('\n').slice(0, 2).join(' ')}`] }); }
}
for (const r of reports) console.log(`${r.code}\n  tables ${r.tables?.join(' ')}\n  fields ${r.keys?.join(' ')}\n  ${r.dropped?.length ? `dropped ${r.dropped.join(' | ')}` : ''} ${r.unknownColumns?.length ? `cols? ${r.unknownColumns.join(' | ')}` : ''} ${r.issues.join(';')}\n  gate ${r.gate?.length ? `FAIL ${r.gate.join('; ')}` : 'ok'}`);
if (process.env.FACES_OUT) process.exit(0);
const routes = {};
for (const { code, codes } of targets) if (fs.existsSync(path.join(out, `${code}.json`))) for (const c of [code, ...codes]) routes[c] = code;
fs.writeFileSync('src/features/reports/accounts/accountsFaceRoutes.json', `${JSON.stringify(Object.fromEntries(Object.entries(routes).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1)}\n`);
process.exit(0);
