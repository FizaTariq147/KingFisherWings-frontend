/**
 * node tools/reports/my-reports/build-lists.mjs
 * MY REPORTS lists: each Fresa reference is a one-sheet workbook. Reads its headings, column widths,
 * heading style and alignments into src/features/reports/myReports/myReportLists.json. No sample
 * value is kept. A heading that has no field below stops the build.
 */
import fs from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';

const DIR = 'reports/references/files';
const OUT = 'src/features/reports/myReports/myReportLists.json';
const columns = JSON.parse(fs.readFileSync('src/features/reports/templates/official/myReportColumns.generated.ts', 'utf8').match(/= (\[.*\]);?\s*$/s)[1]);
// These two are Accounts lists.
const NOT_HERE = ['BANK_CASH_BOOK_SUMMARY_LIST_REPORT_FORMAT', 'AR_JOB_NOT_INVOICE_REPORT_FORMAT'];

const FIELDS = {
  'shipment no': 'shipmentNo', 'booking no': 'shipmentNo', 'job no': 'jobNo', 'subjob no': 'subJobNo', department: 'department', por: 'por', pol: 'pol', pod: 'pod', pof: 'pof',
  orgin: 'origin', origin: 'origin', destination: 'destination', 'por name': 'porName', 'pof name': 'pofName', 'no of pcs': 'pieces', pcs: 'pieces', pkgs: 'pieces', 'g weight': 'weight', 'gross weight': 'weight', weight: 'weight', volume: 'volume',
  etd: 'etd', eta: 'eta', atd: 'atd', ata: 'ata', 'pol etd': 'etd', 'pol atd': 'atd', 'pod eta': 'eta', salesperson: 'salesperson', 'sales person': 'salesperson', 'salesperson name': 'salesperson', client: 'client', customer: 'client', 'customer name': 'client', organization: 'client',
  'agent name': 'agent', 'origin agent name': 'originAgent', 'orgin agent': 'originAgent', 'delivery agent': 'agent', agent: 'agent', 'carrier agent': 'carrierAgent', 'shipment date': 'shipmentDate', 'booking date': 'shipmentDate', 'job date': 'jobDate', 'job status': 'jobStatus', 'job close date': 'closedAt',
  'can date': 'canDate', 'do date': 'doDate', 'do no': 'doNo', 'do no /date': 'doNoDate', 'on board date': 'onboard', 'cargo unpack date': 'unpackDate', 'container no': 'containerNo', containers: 'containerNos', teus: 'teus', carrier: 'carrier', 'airline / sealine': 'carrier',
  'hbl no': 'hbl', 'hawb/hbl': 'hbl', 'mawb/mbl': 'mbl', 'mbl/mawb no': 'mbl', 'mbl/mawb date': 'mblDate', 'blm exim flag': 'exim', 'i/e/c': 'exim', type: 'typeCode', 'service type': 'service', sale: 'sale', cost: 'cost', 'created by': 'createdBy', 'created date': 'createdDate',
  'shipper name': 'shipper', shipper: 'shipper', 'consignee name': 'consignee', consignee: 'consignee', notify1: 'notify1', notify2: 'notify2', 'invoice no': 'invoiceNos', 'vessel/flight name': 'vesselVoyage', 'vessel / flight name': 'vesselFlight', 'voyage / flight no': 'voyage', 'flt / vessel': 'vessel', voyage: 'voyage', 'port cutoff date': 'portCutoff',
  remarks: 'remarks', po: 'customerRef', 'vessel/flight name t/s': 'tsVessel', 'etd t/s': 'tsEtd', 'eta t/s': 'tsEta', 'target sailing': 'targetSailing', 'conatiner gate in pol date': 'gateIn', 'ams cutoff date': 'amsCutoff', 'acd recd date': 'acdDate', 'isf sent date': 'isfDate', prealert: 'preAlert',
  description: 'commodity', terms: 'incoterms', routing: 'routing', 'freight pay': 'freightPay', 'cross trade': 'crossTrade', branch: 'branch', 'division name': 'division', 'quotation no': 'quotationNo',
  'fcy amount': 'fcy', 'local amount': 'local', 'voucher no': 'voucherNo', 'voucher date': 'voucherDate', 'gl date': 'glDate', 'g/l date': 'glDate', 'voucher type': 'voucherType', 'voucher status': 'status', status: 'status', 'book type': 'book', book: 'book', 'cheque ref no': 'chequeNo',
  'quote no': 'quotationNo', 'quote date': 'quoteDate', 'valid from': 'validFrom', 'valid to': 'validTo', days: 'days',
  pr: 'pr', pc: 'pc', 'p gp': 'pgp', 'p gp %': 'pgpPct', ar: 'ar', ac: 'ac', 'a gp': 'agp', 'a gp %': 'agpPct', 'gp difference': 'gpDiff', 'pr bl charges': 'prBl', 'pc bl charges': 'pcBl', 'pr customs charges': 'prCustoms', 'pc customs charges': 'pcCustoms',
  'payment request no': 'requestNo', date: 'requestDate', 'payment voucher no': 'paymentVoucherNo', 'a/c name': 'party', 'controlling branch': 'controllingBranch', report: 'report', currency: 'currency', 'fcy dr amount': 'fcyDr', 'fcy cr amount': 'fcyCr', 'dr amount': 'drLocal', 'cr amount': 'crLocal', period: 'glPeriod', coa: 'coa', 'ref no': 'refNo', 'ref date': 'refDate', narration: 'narration',
};
const NUMBERS = new Set(['pieces', 'weight', 'volume', 'teus', 'sale', 'cost', 'fcy', 'local', 'days', 'subJobNo', 'pr', 'pc', 'pgp', 'pgpPct', 'ar', 'ac', 'agp', 'agpPct', 'gpDiff', 'prBl', 'pcBl', 'prCustoms', 'pcCustoms', 'fcyDr', 'fcyCr', 'drLocal', 'crLocal']);
const attr = (s, k) => new RegExp(`(?:^|\\s)${k}="([^"]*)"`).exec(s)?.[1];
const plain = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

const out = {};
for (const spec of columns) {
  if (NOT_HERE.includes(spec.code)) continue;
  const zip = unzipSync(fs.readFileSync(`${DIR}/${spec.referenceFile}`));
  const sheet = strFromU8(zip[Object.keys(zip).find((n) => /^xl\/worksheets\/[^/]+\.xml$/.test(n))]);
  const styles = strFromU8(zip['xl/styles.xml']);
  const shared = [...(zip['xl/sharedStrings.xml'] ? strFromU8(zip['xl/sharedStrings.xml']) : '').matchAll(/<si>(.*?)<\/si>/gs)].map((m) => plain(m[1]));
  const xfs = [...styles.match(/<cellXfs.*?<\/cellXfs>/s)[0].matchAll(/<xf ([^>]*?)(?:\/>|>(.*?)<\/xf>)/gs)].map((m) => ({ font: Number(attr(m[1], 'fontId') ?? 0), fill: Number(attr(m[1], 'fillId') ?? 0), h: /horizontal="(\w+)"/.exec(m[2] ?? '')?.[1] }));
  const fonts = [...styles.match(/<fonts.*?<\/fonts>/s)[0].matchAll(/<font>(.*?)<\/font>/gs)].map((m) => /<b\/>|<b val="(1|true)"/.test(m[1]));
  const fills = [...styles.match(/<fills.*?<\/fills>/s)[0].matchAll(/<fill>(.*?)<\/fill>/gs)].map((m) => /<fgColor rgb="(?:FF)?(\w{6})"/.exec(m[1])?.[1]);
  const rows = [...sheet.matchAll(/<row [^>]*>(.*?)<\/row>/gs)].map((m) => Object.fromEntries([...m[1].matchAll(/<c ([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)].map((c) => {
    const v = /<v>(.*?)<\/v>/s.exec(c[2] ?? '')?.[1];
    return [attr(c[1], 'r').replace(/\d+/, ''), { v: attr(c[1], 't') === 's' ? shared[Number(v)] : v ?? plain(c[2] ?? ''), num: attr(c[1], 't') !== 's' && v != null, x: xfs[Number(attr(c[1], 's') ?? 0)] ?? {} }];
  })));
  const refs = Object.keys(rows[0]).filter((k) => rows[0][k].v);
  if (refs.map((k) => rows[0][k].v).join('|') !== spec.headers.map(plain).join('|')) throw new Error(`${spec.code}: headings differ from myReportColumns.generated.ts`);
  const widths = [...sheet.matchAll(/<col ([^>]*?)\/>/g)].map((m) => [Number(attr(m[1], 'min')), Number(attr(m[1], 'max')), Number(attr(m[1], 'width'))]);
  const first = rows[0][refs[0]].x;
  const cols = refs.map((ref, i) => {
    const h = rows[0][ref].v;
    const name = h.toLowerCase().replace(/\(.*?\)/g, '').replace(/\./g, ' ').replace(/\s+/g, ' ').trim();
    let k = FIELDS[name];
    if (!k) throw new Error(`${spec.code}: no field for "${h}" (${name})`);
    const seen = rows.slice(1).map((r) => r[ref]).filter((c) => c?.v);
    // A place is printed as its code or as its name, as the reference does.
    if (['origin', 'destination', 'por', 'pol', 'pod', 'pof'].includes(k)) {
      const code = seen.filter((c) => /^[A-Z]{3,5}$/.test(c.v)).length > seen.length / 2;
      k = { origin: 'pol', destination: 'pod' }[k] ?? k;
      if (!code) k += 'Name';
    }
    if (spec.code.startsWith('PAYMENT_REQUEST') && k === 'typeCode') k = 'voucherType';
    const n = Number(refs[i].split('').reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0));
    const a = seen[0]?.x.h ?? (NUMBERS.has(k) ? 'right' : 'left');
    return { h, k, w: Math.round((widths.find(([p, q]) => n >= p && n <= q)?.[2] ?? 9.14) * 10) / 10, a: a[0], ...(NUMBERS.has(k) ? { n: 1 } : {}) };
  });
  const title = spec.sheetName && plain(spec.name).replace(/\s*REPORT FORM(AT)?$/i, '').replace(/\s*\bLIST$/i, ' List').trim().toLowerCase().replace(/(^|[\s/-])\w/g, (c) => c.toUpperCase())
    .replace(/\b(Ata|Atd|Bl|Do|Mrn|Hbl|Imco|Dsr|Cs)\b/g, (c) => c.toUpperCase());
  out[spec.code] = { title, ...(/orientation="portrait"/.test(sheet) ? { portrait: 1 } : {}), ...(fonts[first.font] ? { bold: 1 } : {}), ...(fills[first.fill] ? { fill: `#${fills[first.fill].toLowerCase()}` } : {}), cols };
}
fs.writeFileSync(OUT, `${JSON.stringify(out, null, 0).replace(/("[A-Z0-9_]+":\{"title")/g, '\n$1')}\n`);
console.log(Object.keys(out).length, 'lists'); for (const [c, l] of Object.entries(out)) console.log(l.title, '|', l.portrait ? 'P' : 'L', l.fill ?? '', l.cols.map((q) => q.k).join(' '));
