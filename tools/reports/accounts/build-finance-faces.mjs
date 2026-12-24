/** node tools/reports/accounts/build-finance-faces.mjs : writes the finance faces and their data kinds. Run after build-faces.mjs. */
import fs from 'node:fs';
import { readReference } from './read-reference.mjs';
import { financeFace } from './finance-face.mjs';
import { FINANCE } from './finance-specs.mjs';

const dir = 'src/features/reports/accounts';
const routes = JSON.parse(fs.readFileSync(`${dir}/accountsFaceRoutes.json`, 'utf8'));
// Faces built from a workbook (build-sheet-face.mjs) keep their kind.
const kinds = Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(`${dir}/accountsFinanceKinds.json`, 'utf8'))).filter(([code]) => !FINANCE[code]));
const SAMPLE = /fresa|C(EXP|SFI)\d|4G LOGISTICS|MAAINV|MAABP|MAABR|BOMINV|CMA CGM|HDFC|CHENNAI|MUMBAI|PORTEVER|JEBEL|\bRAM\b|\bINR\b|XXXX|Rupee|\d{2}-[A-Z]{3}-\d{2}|\d,\d{3}|0314921971/i;
for (const [code, spec] of Object.entries(FINANCE)) {
  const file = `reports/references/files/${spec.file || code.toLowerCase().replace(/_/g, '-')}.pdf`;
  let problem = '';
  try {
    const { face, unmatched } = financeFace(readReference(file, 0), code, spec);
    const leaks = [...face.texts, ...face.tables.flatMap((t) => t.head)].filter((t) => SAMPLE.test(t.t)).map((t) => `${t.y}|${t.x}|${t.t}`);
    if (unmatched.length) problem += ` unmatched ${unmatched}`;
    if (leaks.length) problem += ` sample ${leaks.join(' ; ')}`;
    if (!problem) {
      fs.writeFileSync(`${dir}/faces/${code}.json`, `${JSON.stringify(face)}\n`);
      routes[code] = code;
      kinds[code] = { kind: spec.kind, ...(spec.rowsFrom ? { rowsFrom: spec.rowsFrom } : {}), ...(spec.paren ? { paren: true } : {}), ...(spec.local ? { local: true } : {}), ...(spec.asApproved ? { asApproved: true } : {}) };
    }
    if (process.argv[2] === '-v') console.log(code, '\n   ', face.texts.map((t) => t.t).join(' | '));
  } catch (e) { problem = e.message; }
  console.log(problem ? 'FAIL' : 'ok', code, problem);
}
const write = (name, o) => fs.writeFileSync(`${dir}/${name}`, `${JSON.stringify(Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1)}\n`);
write('accountsFaceRoutes.json', routes);
write('accountsFinanceKinds.json', kinds);
process.exit(0);
