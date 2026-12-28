/**
 * node tools/reports/catalogue/build-hbl-faces.mjs [number] : measures the official HBL drafts whose earlier layout
 * clipped labels or lost cargo, and writes one face per reference.
 *
 * Fresa prints the same two sample shipments on all of them. A run that shows a value of those shipments becomes a
 * live field; everything else is a printed label. Which field a port, date or name is depends on the label of its cell.
 */
import fs from 'node:fs';
import { readReference } from '../accounts/read-reference.mjs';
import { HAND } from './hbl-118.mjs';
import { ANNEXURE, SCANS } from './hbl-scans.mjs';
import { FILES, FIX, EMPTY_BOXES, SHEETS } from './hbl-specs.mjs';

const OUT = 'src/features/reports/catalogue/hblFaces';
const SHEET_OUT = 'src/features/reports/catalogue/hblSheets';
const r1 = (n) => Math.round(n * 100) / 100;

/** Values of the sample shipments, most specific first. */
const KINDS = [
  ['issuer', /^FRESA DEMO INDIA|^MUMBAI-|^CHROMPET|^INDIA ?TAMILNADU|^TAMILNADU, 600|^\+91|^Ph(one|\.) :|^support@|^fresatechnologies|^Email :( support@.*)?$|^Tel ?:.*\+91|^Email: demo@/i],
  ['agent', /^(Delivery Agent : )?FRESA DEMO DUBAI|^DUBAI,? UAE$|^DUBAI UNITED ARAB EMIRATES$|^DUBAI$|04-2339876|USER@FRESADEMO/i],
  ['container', /ABCU9877666|TTNU0712894|seal( no)?\.? ?:? ?SL34|^NO ?: SL34|^(No : )?SL3455?6|^SL34|^(Custom|Manifest|Line|Actual) Seal :$|^CUSTOM SEAL ?:$|^SEAL NO ?:$|^CONTAINER NO ?:( ABCU.*)?$|^: SL34\d+ 20' DC$/i],
  ['goods', /VALVE MATERIALS|^MACHINERY PARTS|^PARTS$|^GENERAL CARGO$|ALL DESTINATION CHARGES(?! INCLUDING)|^CONSIGNEE'S ACCOUNT|^ACCOUNT$|^\d+ PACKAGES OF /],
  ['party', /4G LOGISTICS|DEMO-SHIPPER|AL NASER|DEMO STEEL|DBS CENTRE|NUNGAMB|TAMILNADU|POST BOX|MAKTHOOM|MUBARAK|AL NABHA|SHARJAH|RAM@|P\.O BOX|ARABIA ?21463|^INDIA ?600084|^TEL: \+966|^(CENTRE )?ROUND ABOUT|SAUDI ARABIA SAUDI|^EMAIL:$|^UNITED ARAB EMIRATES$/i],
  ['house', /^PLMAAJEA0+\d*$|^NSAJED\d+$/],
  ['reference', /^B\/EXP\/|^BOM\/EXP|^INV : MBL|^MBLCOPY/],
  ['job', /^CEXP\d+$/],
  ['vessel', /^(CMA CGM|EVERGREEN MARINE|CAP SAN JUAN)( ?\/? ?(9887|310W))?$|^\/$/],
  ['voyage', /^(9887|310W)$/],
  ['port', /^(CHENNAI \(EX|NHAVA|INMAA|JEBEL ALI|JEDDAH)|^(EMIRATES|ARAB EMIRATES|CHENNAI|MUMBAI|MADRAS\), INDIA)$/],
  ['issue', /^(CHENNAI(\/INDIA)?|MUMBAI) ?\/?28-JAN-19/],
  ['date', /^\/? ?\d{1,2}-(JAN|FEB|MAY|JANUARY)-(19|23|2019)$/],
  ['net', /^17,?000(\.0+)?( KGS?)?$/],
  ['gross', /^(18,?000|22,?700)(\.0+)?( KGS?(KGS)?| K)?$/],
  ['volume', /^(24(\.0+)?)( CBM(CBM)?| M3)?$|^CBM$/],
  ['packages', /^\d+ PACKAGES( ONLY)?$|^(125|3 PKG)$/],
  ['summary', /^125 PACKAGES \/ 18000/],
  ['digit', /^\d$/],
  ['words', /^ONLY$|ONE HUNDRED|^TWENTY-FIVE\)?|^FIVE\) 125|^ONE CONTAINERS?$|CONTAINER(\(S\))? ONLY$|^1 ?X ?(20' DC|40' FLAT)/],
  ['originals', /^\d ?\((ZERO|ONE|THREE)\)$|^ZERO ?\(0\)$/],
  ['type', /^(20' DC|40' FLAT)$/],
  ['load', /^(FCL|LCL)$/],
  ['freight', /^FREIGHT (PREPAID|COLLECT)$/],
  ['prepaid', /^(PREPAID|COLLECT)$/],
  ['incoterm', /^(CFR|FOB)$/],
  ['marks', /^NIL MARKS$/],
  ['registration', /^MTO ?\/ ?DGS/],
  ['drop', /^COM(PANY\.)?$|^com$|^INDIA PVT LTD$|^E-mail ?:sales@fresa|^8,784\.00$|^null$|^~BL_SERVICE|^73298473984AMC$|^KGS$/],
];
/** Labels with a sample value printed behind them: label kept, value replaced. */
const INSIDE = [
  [/PLMAAJEA0+\d+|NSAJED\d+/, '{house}'], [/B\/EXP\/19\/0254|BOM\/EXP\S+/, '{reference}'], [/CEXP190150/, '{jobNumber}'], [/CHENNAI 28-JAN-19/, '{issuePlaceDate}'], [/28-JAN-19|17-MAY-23/, '{issueDate}'], [/16-JAN-19|16-01-2019/, '{onBoard}'], [/(?<=VESSEL )CMA CGM\/9887/, '{vesselVoyage}'], [/(?<=^AT )CHENNAI/, '{pol}'], [/(?<=^PAYABLE AT ?: ?)CHENNAI/, '{freightPayableAt}'], [/(?<=Place and Date of Issue )MUMBAI/, '{issuePlaceDate}'], [/(?<=G WT ?: ?)18,000\.000 KGS/, '{weightKgs}'], [/(?<=N WT ?: ?)17,000\.000 KGS/, '{netWeight}'], [/(?<=^Volume )24\.000/, '{volumeCbm}'], [/^18,000\.000K$/, '{weightKgs}'], [/\s*MTO ?\/ ?DGS.*$/, ''], [/(?<=No\.)0361537|025729N/, ''], [/(?<=Organization No\. #) ?030093/, ''], [/^Page 1 of [12]$/, 'Page {page} of {pages}'],
  [/^as agent for and on behalf of Deep Blue Ocean Line Ltd\./, 'for {issuerName}'], [/ They are available on Carrier.s website at www\.\S+/, ''],
  [/FRESA DEMO INDIA PVT\.? LTD|NAUKA LINE PTE\.? LTD\.?|FRESA DEMO( INDIA)?/, '{issuerName}'], [/FREIGHT PREPAID/, '{freightText}'], [/\(CBM ?: 24\.000/, 'CBM : {volumeNumber}'],
  [/(?<=Net W(eigh)?t\s*:\s*)17,?000.*/i, '{netWeight}'], [/(?<=NET WEIGHT[ :]*)17,?000.*/, '{netWeight}'], [/(?<=(Gross Weight|GROSS WT\.?|GROSS WEIGHT|GR\.? ?WT)\s*:?\s*)18,?000.*/i, '{weightKgs}'], [/(?<=NET WT\.? ?: ?)17,?000.*/, '{netWeight}'], [/(?<=(CBM|Volume) ?: ?)24\.000/i, '{volumeNumber}'], [/(?<=PKGS?:? ?)125( PACKAGES)?/, '{packages}'], [/(?<=Total: )125\.00/, '{piecesNumber}'],
  [/(?<=^Service: )FCL/, '{loadType}'], [/CFR(?= Terms)/, '{incoterm}'], [/1X20' DC,?/, '{containerCountType}'], [/20' DC(?= Container-)/, '{containerType}'], [/^: (18000|22700) KGS$/, ': {weightKgs}'], [/^1(?= Container\(s\)$)/, '{containerCount}'], [/(?<=^MOVE TYPE : )FCL/, '{loadType}'],
  [/GRACE WORLDWIDE MOVERS PVT\.LTD\./, '{issuerName}'], [/^Caribeean Cargo Agencies.*Connecions/, '{issuerName}'],
];
/** Which value a cell prints, from its label. */
const PORT = [
  [/payable|prepaid at|paid at/i, 'freightPayableAt'], [/date/i, 'issuePlace'], [/issue|place and/i, 'issuePlace'], [/receipt|accept|pre-?carriage/i, 'placeOfReceipt'], [/(?<!un)loading|shipped from/i, 'pol'],
  [/discharge|unloading/i, 'pod'], [/deliver|destination|on carr|on-carr/i, 'placeOfDelivery'], [/origin/i, 'pol'],
];
const PARTY = [[/notify/i, 'notify'], [/consign(ee|ed)|to order/i, 'consignee'], [/shipper|consignor|exporter/i, 'shipper']];
/** Printed even when the sample left the cell empty. */
const EMPTY = [
  [/^(\(?\d+\)?\.?\s*)?notify( |$)|^NOTIFY/i, 'notify', 7], [/^(\d+\.?\s*)?(place of receipt|place receipt)/i, 'placeOfReceipt', 1], [/^(\d+\.?\s*)?port ?of ?loading/i, 'pol', 1], [/^(\d+\.?\s*)?port of discharge/i, 'pod', 1],
];

const classify = (t) => KINDS.find(([, rule]) => rule.test(t))?.[0];

/** Words of one run that belong to two cells are read as two runs. */
function split(runs, lines) {
  const out = [];
  for (const r of runs) {
    let from = 0;
    const cut = (to) => { const w = r.words.slice(from, to); if (w.length) out.push({ ...r, x: w[0].x, w: r1(w.at(-1).e - w[0].x), words: w, t: w.map((q) => q.t).join(' ') }); from = to; };
    r.words.forEach((w, i) => {
      if (!i) return;
      const gap = w.x - r.words[i - 1].e;
      const before = r.words.slice(from, i).map((q) => q.t).join(' ');
      const rest = r.words.slice(i).map((q) => q.t).join(' ');
      const walled = gap > r.s * 0.2 && lines.some((l) => l.x2 - l.x1 < 1 && l.x1 > r.words[i - 1].e - 1 && l.x1 < w.x + 1 && l.y1 < r.y - r.s * 0.3 && l.y2 > r.y - r.s * 0.4);
      if (walled || (/^(JEBEL ALI|CHENNAI \(EX)/.test(rest) && classify(before)) || (/^\d+ PACKAGES/.test(rest) && /ABCU|SEAL/i.test(before)) || (/^STC:/.test(rest) && !/ OF$/.test(before)) || (/^NIL MARKS/.test(rest) && !/\/$/.test(before)) || (gap > r.s * 0.75 && classify(rest) && !classify(before)) || (/^(PREPAID|COLLECT)$/.test(rest) && /:$/.test(before))) cut(i);
    });
    cut(r.words.length);
  }
  return out;
}

function build(n) {
  const code = /^FG_/.test(n) ? n : `HBL_DRAFT_REPORT_FORMAT_${n}`;
  const fix = FIX[n] ?? {};
  const p = readReference(`reports/references/files/${FILES[n]}`, 0);
  const near = (r, key) => { const [y, x] = key.split('|').map(Number); return Math.abs(r.y - y) < 1.2 && Math.abs(r.x - x) < 1.2; };
  const cleared = (x, y) => (fix.clear ?? []).some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
  p.rects = p.rects.filter((q) => !(cleared(q.x, q.y) && cleared(q.x + q.w, q.y + q.h))); p.lines = p.lines.filter((l) => !(cleared(l.x1, l.y1) && cleared(l.x2, l.y2)));
  p.runs = p.runs.filter((r) => !cleared(r.x, r.y));
  let runs = split(p.runs, p.lines).filter((r) => !(fix.out ?? []).some((k) => near(r, k)));
  const right = Math.max(...p.lines.map((l) => l.x2), p.width - 24);
  runs.forEach((r) => {
    const forced = Object.entries(fix.kind ?? {}).find(([k]) => near(r, k));
    r.kind = forced ? forced[1] || undefined : classify(r.t);
    // "INDIA" and "UAE" belong to the address printed above them.
    if (!forced && /^(INDIA|UAE)$/.test(r.t)) {
      const up = runs.filter((q) => q.y < r.y - 1 && r.y - q.y < r.s * 2.2 && q.x < r.x + r.w && q.x + q.w > r.x && q.kind).sort((a, b) => b.y - a.y)[0];
      r.kind = up?.kind ?? 'drop';
    }
  });
  const head = fix.letterhead;
  if (head) for (const r of runs) if (r.x > p.width / 2 - 5 && r.y > head.from && r.y < head.to && (['issuer', 'drop', 'port'].includes(r.kind) || /^4\d\d/.test(r.t))) r.kind = 'drop';
  // A city that ends a printed address is part of that address, not a port of the voyage.
  for (const r of [...runs].sort((a, b) => a.y - b.y)) if (r.kind === 'port' && !Object.keys(fix.kind ?? {}).some((k) => near(r, k)) && /^(EMIRATES|JEDDAH SAUDI ARABIA|MUMBAI|INDIA)$/.test(r.t)) {
    const kin = /^(MUMBAI|INDIA)$/.test(r.t) ? ['issuer'] : ['party'];
    const touching = runs.some((q) => kin.includes(q.kind) && Math.abs(q.y - r.y) > 1 && Math.abs(q.y - r.y) < r.s * 1.6 && (Math.abs(q.x - r.x) < 2 || (kin[0] === 'issuer' && Math.abs(q.x + q.w / 2 - r.x - r.w / 2) < 6)));
    if (touching || (kin[0] === 'issuer' && r.y < p.height * 0.32 && r.x > p.width / 2)) r.kind = kin[0];
  }
  // Column headings PREPAID and COLLECT are labels; the same word alone in a cell is a value.
  for (const r of runs) if (r.kind === 'prepaid' && runs.some((q) => q !== r && q.kind === 'prepaid' && q.t !== r.t && Math.abs(q.y - r.y) < 1)) r.heading = 1;
  for (const r of runs) if (r.heading) r.kind = undefined;
  const values = runs.filter((r) => r.kind && r.kind !== 'drop');
  const labels = runs.filter((r) => !r.kind);
  const overlap = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);
  const between = (x0, x1, y0, y1) => p.lines.some((l) => l.x2 - l.x1 > 8 && l.y1 > y0 + 0.5 && l.y1 < y1 - 0.5 && overlap(l.x1, l.x2, x0, x1) > Math.min(8, (x1 - x0) / 2));
  const wallRight = (x, y0, y1) => Math.min(right, ...p.lines.filter((l) => l.x2 - l.x1 < 1 && l.x1 > x + 4 && overlap(l.y1, l.y2, y0, y1) > 1).map((l) => l.x1));
  const wallLeft = (x, y0, y1) => Math.max(16, ...p.lines.filter((l) => l.x2 - l.x1 < 1 && l.x1 < x - 0.5 && overlap(l.y1, l.y2, y0, y1) > 1).map((l) => l.x1));
  const labelOf = (r) => {
    const l0 = wallLeft(r.x + 1, r.y - r.s, r.y); const r0 = wallRight(r.x, r.y - r.s, r.y);
    const beside = labels.filter((q) => Math.abs(q.y - r.y) < 2.5 && q.x < r.x && r.x - (q.x + q.w) < 90 && q.x > l0 - 1).sort((a, b) => b.x - a.x)[0];
    const above = labels.filter((q) => q.y < r.y - 1 && r.y - q.y < 95 && q.x > l0 - 2 && q.x < r0 && !between(Math.max(l0, r.x - 2), Math.max(l0, r.x - 2) + 12, q.y, r.y - r.s * 0.7))
      .sort((a, b) => (r.y - a.y) + Math.abs(a.x - r.x) * 0.35 - ((r.y - b.y) + Math.abs(b.x - r.x) * 0.35));
    return { beside: beside?.t ?? '', above: above.map((q) => q.t), all: [beside?.t, ...above.map((q) => q.t)].filter(Boolean) };
  };
  const byLabel = (list, r, table) => { for (const t of list) { const hit = table.find(([rule]) => rule.test(t)); if (hit) return hit[1]; } return ''; };

  // Lines of one value printed under each other.
  const JOIN = { issuer: 2.6, agent: 2, container: 3.2, goods: 3.2, party: 2, port: 1.6, words: 1.8 };
  const blocks = [];
  for (const r of [...values].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const reach = JOIN[r.kind];
    const kin = (b) => (b.kind === r.kind && !(r.kind === 'words' && /CONTAINER/.test(b.items[0].t))) || (b.kind === 'words' && r.kind === 'packages') || (b.kind === 'packages' && r.kind === 'words' && b.items.length === 1) || (b.kind === 'goods' && r.kind === 'freight') || (b.kind === 'container' && ['marks', 'packages', 'gross', 'volume'].includes(r.kind)) || (['freight', 'packages', 'marks'].includes(b.kind) && b.items.length === 1 && ((r.kind === 'goods' && b.kind !== 'marks') || (r.kind === 'container' && b.kind === 'marks')));
    const home = blocks.find((b) => kin(b) && (JOIN[b.kind] ?? reach) && r.y - b.items.at(-1).y > 1 && r.y - b.items.at(-1).y < Math.max(JOIN[b.kind] ?? 0, reach ?? 0) * r.s
      && (Math.abs(b.x - r.x) < 3.5 || Math.abs(b.x + b.w / 2 - r.x - r.w / 2) < 4 || (r.kind === 'issuer' && overlap(b.x, b.x + b.w, r.x, r.x + r.w) > 5))
      && !(r.kind === 'port' && !/^(EMIRATES|ARAB EMIRATES|MADRAS\), INDIA|INDIA)$/.test(r.t)) && !between(r.x, r.x + 10, b.items.at(-1).y, r.y - r.s * 0.7));
    if (home) {
      home.items.push(r); if (['goods', 'container', 'words'].includes(r.kind)) home.kind = r.kind;
      const x = Math.min(home.x, r.x); home.w = Math.max(home.x + home.w, r.x + r.w) - x; home.x = x;
    } else blocks.push({ kind: r.kind, items: [r], x: r.x, w: r.w });
  }

  const fields = [];
  const seenParty = [];
  for (const b of blocks) {
    const r = b.items[0]; const last = b.items.at(-1);
    const words = b.items.map((q) => q.t).join(' ');
    const label = labelOf(r);
    let k = Object.entries(fix.key ?? {}).find(([key]) => near(r, key))?.[1];
    if (k === undefined) switch (b.kind) {
      case 'issuer': k = /^FRESA/i.test(r.t) ? (r.y > p.height * 0.6 || b.items.length === 1 ? 'issuerName' : 'issuer') : 'issuerAddress'; break;
      case 'agent': k = 'agent'; break;
      case 'party': k = byLabel(label.above, r, PARTY) || ['shipper', 'consignee', 'notify'].find((q) => !seenParty.includes(q)) || 'notify'; seenParty.push(k); break;
      case 'container': k = /^SL34/.test(r.t) && b.items.length === 1 ? 'sealNo' : /NIL MARKS/.test(words) ? 'contMarks' : b.items.length > 1 || /SL34/.test(words) ? 'contLines' : /DC|FLAT/.test(words) ? 'contType' : 'container'; break;
      case 'goods': k = /\d+ PACKAGES|\) 125/.test(words) ? 'packagesGoods' : 'goodsText'; break;
      case 'house': k = /ship.*ref/i.test(label.beside) ? 'reference' : 'house'; break;
      case 'job': k = 'jobNumber'; break;
      case 'reference': k = 'reference'; break;
      case 'registration': k = ''; break;
      case 'vessel': k = r.y > p.height * 0.72 ? (/vessel/i.test(label.all.join(' ')) ? 'vesselVoyage' : 'carrier') : /\d/.test(r.t) ? 'vesselVoyage' : runs.some((q) => q.kind === 'voyage' && Math.abs(q.y - r.y) < 14) ? 'vessel' : 'vesselVoyage'; break;
      case 'voyage': k = 'voyage'; break;
      case 'port': k = byLabel(label.above, r, PORT) || byLabel(label.all, r, PORT); break;
      case 'issue': k = 'issuePlaceDate'; break;
      case 'date': k = /16-JAN/.test(r.t) ? 'onBoard' : /07-FEB/.test(r.t) ? 'eta' : 'issueDate'; break;
      case 'net': k = /K/.test(r.t) ? 'netWeight' : 'netNumber'; break;
      case 'gross': k = /K/.test(r.t) ? 'weightKgs' : 'weightNumber'; break;
      case 'volume': k = /CBM|M3/.test(r.t) ? 'volumeCbm' : 'volumeNumber'; break;
      case 'packages': k = /PACKAGES/.test(r.t) ? 'packages' : 'piecesNumber'; break;
      case 'words': k = /X/i.test(r.t) && !/HUNDRED/.test(r.t) ? (/PACKAGES/.test(r.t) ? 'countTypePackages' : 'containerCountType') : /CONTAINER/.test(r.t) ? 'containerCountType' : /\d/.test(words) ? 'packagesWords' : 'piecesWords'; break;
      case 'summary': k = 'packagesWeightVolume'; break;
      case 'digit': k = /origin/i.test(label.above[0] ?? '') || /origin/i.test(label.beside) ? 'originals' : /container/i.test(label.all.join(' ')) ? 'containerCount' : ''; break;
      case 'originals': k = 'originals'; break;
      case 'type': k = 'type'; break;
      case 'load': k = /mode|means/i.test(label.above[0] ?? '') ? 'mode' : 'loadType'; break;
      case 'freight': k = 'freightText'; break;
      case 'prepaid': k = /pre-?paid|per-?paid/i.test(label.above[0] ?? '') ? 'prepaidWord' : 'freight'; break;
      case 'incoterm': k = 'incoterm'; break;
      case 'marks': k = 'marks'; break;
      default: k = '';
    }
    if (!k) { if (b.kind !== 'registration') fields.push({ missing: `${r.y}|${r.x} ${b.kind} ${r.t} [${label.all.slice(0, 3)}]` }); continue; }
    fields.push({ k, r, last, b });
  }

  // A bill of lading names its containers even where the sample printed the marks only.
  if (!fields.some((f) => /^cont|^container$/.test(f.k ?? ''))) for (const f of fields) if (f.k === 'marks') f.k = 'contMarks';

  // Room of each value: up to the next rule or the next printed thing.
  const ink = [...labels, ...fields.filter((f) => f.r).flatMap((f) => f.b.items)];
  const place = (k, x, y, s, own, extra = {}) => {
    const depth = Math.max(own.depth ?? y, y);
    const wall = wallRight(x, y - s, y + 1);
    const nextRight = Math.min(wall - 2, ...ink.filter((q) => !own.items?.includes(q) && q.y > y - s * 0.9 && q.y < depth + s * 0.9 && q.x > x + 6).map((q) => q.x - 3));
    const rule = Math.min(p.height - 18, ...p.lines.filter((l) => l.x2 - l.x1 > 8 && l.y1 > y + 0.5 && overlap(l.x1, l.x2, x, x + 20) > 4).map((l) => l.y1));
    const under = Math.min(rule, ...ink.filter((q) => !own.items?.includes(q) && q.y > depth + 1 && overlap(q.x, q.x + q.w, x, Math.max(x + 20, nextRight)) > 1).map((q) => q.y - q.s * 0.85));
    return { k, x: r1(x), y: r1(y), mw: r1(Math.max(12, nextRight - x)), lim: r1(under), s, ...extra };
  };
  const RIGHT = new Set(['weightKgs', 'weightNumber', 'volumeCbm', 'volumeNumber', 'netWeight', 'netNumber']);
  const CENTRE = new Set([...(fix.centre ?? []), 'house', 'reference', 'jobNumber', 'freightPayableAt', 'originals', 'issuePlaceDate', 'issueDate', 'freightText']);
  const out = [];
  for (const f of fields.filter((q) => q.r)) {
    const { k, r, last, b } = f;
    const lh = b.items.length > 1 ? r1(Math.min(...b.items.slice(1).map((q, i) => q.y - b.items[i].y))) : r1(r.s * 1.34);
    const base = place(k, r.x, r.y, r.s, { items: b.items, depth: last.y }, { b: r.b, c: r.c, lh, a: 'l' });
    if (RIGHT.has(k)) {
      // Figures end where the sample figure ends.
      const x1 = r.x + r.w; const left = Math.max(wallLeft(r.x, r.y - r.s, r.y), ...ink.filter((q) => q !== r && Math.abs(q.y - r.y) < r.s * 0.8 && q.x + q.w < r.x + 1).map((q) => q.x + q.w)) + 2;
      Object.assign(base, { a: 'r', x: r1(x1), mw: r1(Math.max(r.w, x1 - left)) });
    } else if (k === 'issuer' || k === 'issuerAddress') {
      const mid = b.x + b.w / 2; const l0 = wallLeft(b.x, r.y - r.s, r.y) + 3; const r0 = wallRight(b.x + b.w - 2, r.y - r.s, r.y) - 3;
      const centred = b.items.length > 1 ? b.items.some((q) => Math.abs(q.x - r.x) > 4) : Math.abs(mid - (l0 + r0) / 2) < 8;
      if (centred) Object.assign(base, { a: 'c', x: r1(mid), mw: r1(2 * Math.min(mid - l0, r0 - mid)) });
    } else if (CENTRE.has(k) && b.items.length === 1) {
      // A value centred in its box, or under its centred label, stays centred.
      const mid = r.x + r.w / 2; const l0 = wallLeft(r.x, r.y - r.s, r.y); const r0 = wallRight(r.x + r.w - 2, r.y - r.s, r.y);
      const over = labels.some((q) => q.y < r.y && r.y - q.y < 22 && Math.abs(q.x + q.w / 2 - mid) < 1.6 && Math.abs(q.x - r.x) > 3);
      if ((Math.abs(mid - (l0 + r0) / 2) < 1.6 && r0 - l0 < 190) || over) Object.assign(base, { a: 'c', x: r1(mid), mw: r1(2 * Math.min(mid - l0, r0 - mid) - 4) });
    }
    if (fix.set) for (const [key, more] of Object.entries(fix.set)) if (near(r, key)) Object.assign(base, more);
    out.push(base);
  }
  // Cells the sample left empty although the record may have the value.
  for (const [rule, k, rows] of EMPTY) for (let q of labels) {
    if (!rule.test(q.t) || out.some((f) => f.k === k && f.y > q.y - 3 && f.y < q.y + 60 && Math.abs(f.x - q.x) < 130) || (fix.skip ?? []).includes(k) || q.y > p.height * 0.55) continue;
    // A caption may run over two lines.
    for (;;) { const next = labels.find((o) => o.y > q.y + 1 && o.y - q.y < q.s * 1.5 && Math.abs(o.x - q.x) < 2 && !between(q.x, q.x + 10, q.y, o.y)); if (!next) break; q = next; }
    const s = Math.min(8, q.s); const y = q.y + s * 1.7;
    if (between(q.x, q.x + 10, q.y, y - s * 0.4) || (/if|not|\(/.test(q.t) && rows === 1 && q.y > 560)) continue;
    const f = place(k, q.x, y, s, { items: [], depth: y }, { b: 0, c: '#000000', lh: r1(s * 1.34), a: 'l' });
    if (f.lim - y > 1 && f.mw > 25) out.push(f);
  }
  // The word stands under the heading that applies.
  const paid = out.find((f) => f.k === 'prepaidWord'); const collect = labels.filter((q) => /^collect$/i.test(q.t) && paid && q.y < paid.y && paid.y - q.y < 60).at(-1);
  if (collect) out.push(place('collectWord', collect.x, paid.y, paid.s, { items: [], depth: paid.y }, { b: 0, c: '#000000', lh: paid.lh, a: 'l' }));
  const headFields = head ? [['issuerName', head.x, head.name[0], 266, head.name[0] + 3, { a: 'c', s: head.name[1], b: head.name[1] > 8 ? 1 : 0 }], ['issuerAddress', head.x, head.addr[0], 266, head.addr[3], { a: 'c', s: head.addr[1], lh: head.addr[2] }]] : [];
  for (const [k, x, y, mw, lim, more] of [...headFields, ...(fix.add ?? []), ...(EMPTY_BOXES[n] ?? [])]) out.push({ k, x, y, mw, lim, s: 8, b: 0, c: '#000000', lh: 10.7, a: 'l', ...more });

  const texts = labels.map((r) => {
    let t = r.t;
    for (const [rule, live] of INSIDE) if (rule.test(t)) { t = t.replace(rule, live); break; }
    const mw = t.startsWith('Page {') ? 95 : t.includes('{') ? r1(Math.max(r.w, Math.min(wallRight(r.x, r.y - r.s, r.y) - 2, ...ink.filter((q) => q !== r && Math.abs(q.y - r.y) < r.s * 0.8 && q.x > r.x + r.w * 0.6).map((q) => q.x - 3)) - r.x)) : undefined;
    // "For …" printed against the right border stays against it.
    if (t.includes('{issuerName}') && right - r.x - r.w < 9) return { t, x: r1(r.x + r.w), y: r.y, w: r.w, s: r.s, ...(r.b ? { b: 1 } : {}), c: r.c, a: 'r', mw: r1(Math.max(r.w, r.x + r.w - wallLeft(r.x, r.y - r.s, r.y) - 3)) };
    return { t, x: r.x, y: r.y, w: r.w, s: r.s, ...(r.b ? { b: 1 } : {}), c: r.c, ...(mw ? { mw } : {}) };
  });
  texts.unshift(...(fix.under ?? []).map((q) => ({ w: 0, ...q })));
  texts.push(...(fix.side ?? []).map((q) => ({ w: 0, s: 7, c: '#000000', turn: 90, ...q })));
  // The largest picture in the upper half is the carrier's logo.
  const pic = p.images.filter((i) => i.y < p.height * 0.35 && i.h < 200 && i.w > 40).sort((a, b) => b.w * b.h - a.w * a.h)[0];
  const logo = fix.logo ?? (pic ? { x: pic.x, y: pic.y, w: pic.w, h: pic.h } : null);
  texts.push(...(fix.print ?? []));
  if (logo && !out.some((f) => f.k === 'issuer' || (f.k === 'issuerName' && f.y < p.height * 0.35)) && !texts.some((q) => q.y < p.height * 0.35 && q.t.includes('{issuerName}'))) {
    const y = r1(logo.y + logo.h / 2 + 4); const mid = logo.x + logo.w / 2;
    const own = { t: '{logoName}', y, s: 13, b: 1, c: '#000000' };
    // Beside a small logo in the corner there is room for a long name.
    if (logo.x < 60) texts.push({ ...own, x: logo.x, w: logo.w, mw: Math.max(logo.w, fix.nameWidth ?? 200) });
    else texts.push({ ...own, x: logo.x, w: logo.w, a: 'c', mw: r1(Math.max(logo.w, Math.min(230, 2 * Math.min(p.width - 20 - mid, mid - wallLeft(mid, y - 13, y) - 4)))) });
  }
  // The bars of the sample's number are replaced by the live one.
  const bars = p.rects.filter((q) => q.w < 4 && q.h > 8 && q.h < 30 && q.y < p.height * 0.12);
  const barcode = bars.length > 12 ? { x: r1(Math.min(...bars.map((q) => q.x))), y: bars[0].y, w: r1(Math.max(...bars.map((q) => q.x + q.w)) - Math.min(...bars.map((q) => q.x))), h: bars[0].h } : undefined;
  if (barcode) {
    p.rects = p.rects.filter((q) => !bars.includes(q));
    // The thinnest bars are read as lines.
    p.lines = p.lines.filter((l) => !(l.x1 === l.x2 && Math.abs(l.y1 - barcode.y) < 1 && Math.abs(l.y2 - barcode.y - barcode.h) < 1));
  }
  const face = {
    code, ...(barcode ? { barcode } : {}), w: p.width, h: p.height, letterBottom: 0, letter: null, logo, foot: { top: p.height + 10, bottom: p.height + 10, pinned: true },
    rects: p.rects.map((q) => [q.x, q.y, q.w, q.h, q.c]), lines: p.lines.map((l) => [l.x1, l.y1, l.x2, l.y2, l.w, l.c]),
    texts, fields: out.map((f) => ({ k: f.k, x: f.x, y: f.y, mw: f.mw, s: f.s, ...(f.b ? { b: 1 } : {}), c: f.c, a: f.a, n: 1, lh: f.lh, cap: 99, lim: f.lim, fit: 1, ...(f.up ? { up: f.up } : {}) })), tables: [],
  };
  return { face, missing: fields.filter((f) => f.missing).map((f) => f.missing) };
}

/** The container list on the second page. */
function buildSheet(n) {
  const s = SHEETS[n];
  const p = readReference(`reports/references/files/${FILES[n]}`, 1);
  const [hTop, hBot] = s.head;
  const live = Object.entries(s.fields ?? {}).map(([key, [k, mw]]) => { const [y, x] = key.split('|').map(Number); return { k, x, y, mw, s: s.s, c: '#000000', a: 'l', n: 1, lh: 10.7, cap: 99, lim: y + 3, fit: 1 }; });
  const labels = p.runs.filter((r) => r.y < hBot && !live.some((f) => Math.abs(f.y - r.y) < 1 && Math.abs(f.x - r.x) < 1)).map((r) => ({ t: r.words.map((w) => w.t).join(' '), x: r.x, y: r.y, w: r1(r.words.at(-1).e - r.x), s: r.s, ...(r.b ? { b: 1 } : {}), c: r.c }));
  const ink = [0.5, '#000000'];
  const lines = p.lines.filter((l) => (l.y2 <= hBot + 0.3 && l.y1 <= hBot) || (s.border && l.y2 > 820));
  return {
    code: `HBL_DRAFT_REPORT_FORMAT_${n}_CONTAINERS`, w: p.width, h: p.height, letterBottom: 0, letter: null, logo: null, foot: { top: p.height - 22, bottom: p.height - 20, pinned: true }, rects: [],
    lines: lines.map((l) => [l.x1, l.y1, l.x2, l.y2, l.w, l.c]), texts: labels.filter((q) => q.y < hTop), fields: live,
    tables: [{
      k: 'charges', x0: s.cols[0][1], x1: s.cols.at(-1)[2], hTop, hBot, bot: hBot + s.row + s.sum.h, head: labels.filter((q) => q.y > hTop),
      cols: s.cols.map(([k, x0, x1, a, pad]) => ({ k, h: labels.filter((q) => q.y > hTop).find((q) => q.x >= x0 && q.x < x1)?.t ?? '', x0, x1, a, p: pad, s: s.s, c: '#000000' })),
      sum: { h: s.sum.h, b: 1, s: s.s, label: 'TOTAL', lx: s.sum.lx, cols: s.cols.map((c) => c[5]), ...(s.sum.v ? { v: 1, rule: 1 } : {}) },
      row: { h: s.row, rule: s.rule ? ink : null, v: null, end: ink },
    }],
  };
}

const SAMPLE = /[Ff][Rr][Ee][Ss][Aa]|PLMAA|NSAJED|CEXP|B\/EXP|BOM\/|4G |CMA CGM|CHENNAI|MUMBAI|JEBEL|JEDDAH|\bRAM@|DUBAI|MBLCOPY|\d{2}-[A-Z]{3}-\d{2}|\d,\d{3}\.\d|24\.0+|SHARJAH|EVERGREEN|\bTNS\b|ABCU|TTNU|SL34|MTO ?\/|\b125\b|ONE HUNDRED|NAUKA|TRANSNATIONAL|\bINDIA\b|04-233|98841|GRACE|725291|634407|1152370|1054146|\b18000\b|\b22700\b|20' DC|40' FLAT|\b2019\b|Need to be|NIL MARKS|Coleman|esseshipping|: null|Carib/;
fs.mkdirSync(OUT, { recursive: true });
let bad = 0;
fs.mkdirSync(SHEET_OUT, { recursive: true });
for (const n of Object.keys(SHEETS)) {
  const sheet = buildSheet(n);
  if (SAMPLE.test(JSON.stringify([sheet.texts, sheet.tables]))) { bad += 1; console.log('FAIL sheet', n); } else fs.writeFileSync(`${SHEET_OUT}/HBL_DRAFT_REPORT_FORMAT_${n}.json`, `${JSON.stringify(sheet)}\n`);
}
for (const face of [HAND, ...SCANS]) fs.writeFileSync(`${OUT}/${face.code}.json`, `${JSON.stringify(face)}\n`);
fs.writeFileSync(`${SHEET_OUT}/HBL_DRAFT_REPORT_FORMAT_122.json`, `${JSON.stringify(ANNEXURE)}\n`);
for (const n of Object.keys(FILES)) {
  if (process.argv[2] && process.argv[2] !== n) continue;
  try {
    const { face, missing } = build(n);
    const leaks = face.texts.filter((q) => SAMPLE.test(q.t)).map((q) => `${q.y}|${q.x} ${q.t.slice(0, 70)}`);
    const ok = !missing.length && !leaks.length;
    if (!ok) bad += 1;
    if (ok) fs.writeFileSync(`${OUT}/${face.code}.json`, `${JSON.stringify(face)}\n`);
    console.log(ok ? 'ok  ' : 'FAIL', n, missing.length ? `\n   unknown: ${missing.join('\n            ')}` : '', leaks.length ? `\n   sample: ${leaks.join('\n           ')}` : '');
    if (process.argv[2]) for (const f of face.fields) console.log('   ', f.k.padEnd(18), f.x, f.y, 'mw', f.mw, 'lim', f.lim, f.a);
  } catch (e) { bad += 1; console.log('FAIL', n, e.stack.split('\n').slice(0, 3).join(' ')); }
}
process.exit(bad ? 1 : 0);
