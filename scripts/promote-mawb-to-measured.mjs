/**
 * Promote MAWB_DRAFT_REPORT_FORMAT into measuredFaces.generated.ts.
 *
 * Geometry comes from two pinned sources:
 *  - reports/specs/MAWB_DRAFT_REPORT_FORMAT.json  (text layer: field anchors, copy labels)
 *  - reports/specs/MAWB_DRAFT_REPORT_FORMAT.chrome.json (form rules, shaded boxes, label
 *    ink boxes measured from the pinned form raster by
 *    tools/reports/measure-mawb-form-chrome.mjs)
 *
 * The IATA form labels are re-typed as vector text at the measured boxes. All Fresa demo
 * spans (parties, cargo, AWB numbers) become fieldSlots; nothing from the sample is embedded.
 *
 * Run: node tools/reports/measure-mawb-form-chrome.mjs && node scripts/promote-mawb-to-measured.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFDocument, StandardFonts } from 'pdf-lib';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CODE = 'MAWB_DRAFT_REPORT_FORMAT';
const SPEC_FILE = path.join(root, `reports/specs/${CODE}.json`);
const CHROME_FILE = path.join(root, `reports/specs/${CODE}.chrome.json`);
const FACE_FILE = path.join(
  root,
  'src/features/reports/templates/official/measuredFaces.generated.ts',
);

const round = (n) => Math.round(Number(n) * 10) / 10;
const round2 = (n) => Math.round(Number(n) * 100) / 100;

const doc = await PDFDocument.create();
const regular = await doc.embedFont(StandardFonts.Helvetica);
const bold = await doc.embedFont(StandardFonts.HelveticaBold);
const unitWidth = (text, isBold = false) =>
  (isBold ? bold : regular).widthOfTextAtSize(text, 1000) / 1000;

const spec = JSON.parse(fs.readFileSync(SPEC_FILE, 'utf8'));
const chrome = JSON.parse(fs.readFileSync(CHROME_FILE, 'utf8'));
const PAGE_H = 842;
const [rasterW, rasterH] = chrome.rasterPx;
const sx = chrome.rasterBoxPt.w / rasterW;
const sy = chrome.rasterBoxPt.h / rasterH;
const PX = (px) => chrome.rasterBoxPt.x + px * sx;
const PY = (py) => PAGE_H - (chrome.rasterBoxPt.yTop + py * sy);
/** Cap / ascender height of Helvetica as a fraction of the font size. */
const CAP = 0.72;

/** Label text keyed by the ink box's top-left pixel in the pinned 2480x3508 form raster. */
const PHRASE_LABELS = [
  [804, 121, "Shipper's Account Number"],
  [1233, 121, 'Not Negotiable'],
  [100, 122, 'Shipper Name and Address'],
  [1231, 212, 'Issued By'],
  [1232, 375, 'Copies 1, 2 and 3 of this Air Waybill are originals and have the same validity.'],
  [100, 441, 'Consignee Name and Address'],
  [789, 441, "Consignee's Account Number"],
  [101, 760, "Issuing Carrier's Agent Name and City"],
  [1231, 760, 'Accounting Information'],
  [99, 972, "Agent's IATA Code"],
  [665, 972, 'Account No.'],
  [1285, 1072, 'Reference Number'],
  [1698, 1072, 'Optional Shipping Information'],
  [99, 1079, 'Airport of Departure (Addr. of First Carrier) and Requested Routing'],
  [132, 1187, 'To'],
  [226, 1187, 'By First Carrier'],
  [816, 1192, 'To'],
  [930, 1191, 'By'],
  [1037, 1192, 'To'],
  [1155, 1191, 'By'],
  [1710, 1187, 'Declared Value for Carriage'],
  [2087, 1187, 'Declared Value for Customs'],
  [1516, 1288, 'INSURANCE - If carrier offers insurance, and such insurance is requested'],
  [823, 1290, 'Requested Flight/Date'],
  [265, 1293, 'Airport of Destination'],
  [1256, 1293, 'Amount of Insurance'],
  [1515, 1320, 'in accordance with the conditions thereof, indicate amount to be insured in'],
  [1514, 1353, 'figures in box marked "Amount of Insurance".'],
  [101, 1400, 'Handling Information'],
  [2203, 1506, 'SCI'],
  [111, 1609, 'No. of'],
  [107, 1640, 'Pieces'],
  [119, 1673, 'RCP'],
  [283, 1624, 'Gross'],
  [276, 1656, 'Weight'],
  [436, 1624, 'kg'],
  [439, 1656, 'lb'],
  [509, 1613, 'Rate Class'],
  [540, 1644, 'Commodity'],
  [541, 1677, 'Item No.'],
  [816, 1624, 'Chargeable'],
  [842, 1656, 'Weight'],
  [1044, 1613, 'Rate'],
  [1174, 1667, 'Charge'],
  [1468, 1640, 'Total'],
  [1889, 1624, 'Nature and Quantity of Goods'],
  [1899, 1656, '(Inc. Dimensions or Volume)'],
  [196, 2463, 'Prepaid'],
  [434, 2463, 'Weight Charge'],
  [766, 2463, 'Collect'],
  [981, 2463, 'Other Charges'],
  [421, 2569, 'Valuation Charge'],
  [500, 2676, 'Tax'],
  [336, 2782, 'Total Other Charges Due Agent'],
  [331, 2889, 'Total Other Charges Due Carrier'],
  [1493, 3050, 'Signature of Shipper or his Agent'],
  [223, 3102, 'Total Prepaid'],
  [668, 3102, 'Total Collect'],
  [144, 3209, 'Currency Convertion Rates'],
  [565, 3209, 'CC Charges in Dest. Currency'],
  [982, 3263, 'Executed on (date)'],
  [1578, 3263, 'at (place)'],
  [1929, 3263, 'Signature of Issuing Carrier or its Agent'],
  [609, 3315, 'Charges at Destination'],
  [1056, 3315, 'Total Collect Charges'],
  [177, 3330, 'For Carriers Use only'],
  [221, 3363, 'at Destination'],
];

/** Word-level boxes inside the Currency / CHGS / WT-VAL / Other cluster. */
const WORD_LABELS = [
  [1233, 1187, 'Currency'],
  [1342, 1175, 'CHGS'],
  [1346, 1202, 'Code'],
  [1425, 1175, 'WT/VAL'],
  [1564, 1175, 'Other'],
  [1418, 1203, 'PP'],
  [1478, 1203, 'CO'],
  [1546, 1203, 'PP'],
  [1606, 1203, 'CO'],
];

/** Justified conditions-of-contract paragraph (x1 = right edge in raster px). */
const PARA_X0 = 1225;
const PARA_X1 = 2396;
const PARA_LINES = [
  [447, 'It is agreed that the goods described herein are accepted in apparent good order and condition'],
  [478, '(except as noted) for carriage SUBJECT TO THE CONDITIONS OF CONTRACT ON THE'],
  [510, 'REVERSE HEREOF, ALL GOODS MAY BE CARRIED BY ANY OTHER MEANS INCLUDING ROAD'],
  [541, 'OR ANY OTHER CARRIER UNLESS SPECIFIC CONTRARY INSTRUCTIONS ARE GIVEN'],
  [574, 'HEREON BY THE SHIPPER, AND SHIPPER AGREES THAT THE SHIPMENT MAY BE CARRIED'],
  [605, 'VIA INTERMEDIATE STOPPING PLACES WHICH THE CARRIER DEEMS APPROPRIATE THE'],
  [638, "SHIPPER'S ATTENTION IS DRAWN TO THE NOTICE CONCERNING CARRIER'S LIMITATION"],
  [669, 'OF LIABILITY. Shipper may increase such limitation of liability by declaring a higher value for'],
];
const PARA_LAST = [702, 'carriage and paying a supplemental charge if required.', 1853];

/** Dangerous-goods certification (partly bold), natural spacing. */
const CERT_X0 = 970;
const CERT_LINES = [
  [
    2781,
    [
      ['Shipper certifies that the particulars on the face hereof are correct and that ', false],
      ['insofar as any part of the consignment', true],
    ],
    2401,
  ],
  [
    2813,
    [['contains dangerous goods, such part is property decribed by name and is in proper condition for carriage by air', true]],
    2402,
  ],
  [
    2845,
    [['according to the applicable Dangerous Goods Regulations.', true]],
    1702,
  ],
];

function pick(list, x0, y0, tol = 8) {
  const hit = list.find((b) => Math.abs(b.px[0] - x0) <= tol && Math.abs(b.px[1] - y0) <= tol);
  if (!hit) throw new Error(`No ink box near ${x0},${y0}`);
  return hit;
}

const texts = [];
const sizeLog = [];
function pushText(text, x, topY, size, isBold = false) {
  texts.push([text, round(x), round(topY - CAP * size), round2(size), isBold ? 1 : 0]);
}

for (const [x0, y0, label] of PHRASE_LABELS) {
  const box = pick(chrome.phrases, x0, y0);
  const size = (box.xEnd - box.x) / unitWidth(label);
  sizeLog.push([label, round2(size)]);
  pushText(label, box.x, box.top, size);
}
for (const [x0, y0, label] of WORD_LABELS) {
  const box = pick(chrome.words, x0, y0);
  const size = (box.xEnd - box.x) / unitWidth(label);
  sizeLog.push([label, round2(size)]);
  pushText(label, box.x, box.top, size);
}

{
  const [top, text, endPx] = PARA_LAST;
  const widthPt = PX(endPx + 1) - PX(PARA_X0);
  const size = widthPt / unitWidth(text);
  sizeLog.push(['PARA', round2(size)]);
  pushText(text, PX(PARA_X0), PY(top), size);
  for (const [lineTop, line] of PARA_LINES) {
    const words = line.split(' ');
    const natural = words.reduce((sum, w) => sum + unitWidth(w) * size, 0);
    const gap = (PX(PARA_X1) - PX(PARA_X0) - natural) / (words.length - 1);
    let x = PX(PARA_X0);
    for (const word of words) {
      pushText(word, x, PY(lineTop), size);
      x += unitWidth(word) * size + gap;
    }
  }
}

for (const [top, runs, endPx] of CERT_LINES) {
  const total = runs.reduce((sum, [t, b]) => sum + unitWidth(t, b), 0);
  const size = (PX(endPx + 1) - PX(CERT_X0)) / total;
  sizeLog.push([`CERT@${top}`, round2(size)]);
  let x = PX(CERT_X0);
  for (const [t, b] of runs) {
    pushText(t.trimEnd(), x, PY(top), size, b);
    x += unitWidth(t, b) * size;
  }
}

// ----- field slots from the pinned text layer (page 1) -----
function classify(span) {
  const t = String(span.text || '').trim();
  const { x, y } = span;
  if (/^FRESA DEMO INDIA PVT LTD$/i.test(t)) return y > 700 ? 'shipper' : 'shipperSign';
  if (/NO\. 178|NEHRU PARK|^NADU 600001$/i.test(t)) return 'shipper';
  if (/FRESA DEMO DUBAI UAE LLC|DUBAI UNITED ARAB EMIRATES/i.test(t)) return 'consignee';
  if (/^EMIRATES EK PVT LTD$/i.test(t)) return 'agent';
  if (/^EMIRATES$/i.test(t)) return 'carrier';
  if (/^CHENNAI, INDIA$/i.test(t)) return 'departure';
  if (/^DXB$/i.test(t)) return 'toCode';
  if (/^EK9879$/i.test(t)) return 'byCarrier';
  if (/^EK9876/i.test(t)) return 'flightDate';
  if (/^INR$/i.test(t)) return 'currency';
  if (/^PP$/i.test(t)) return x < 345 ? 'prepaidMark' : 'prepaidMarkOther';
  if (/^N\.V\.D\.?$/i.test(t)) return 'declaredCarriage';
  if (/^AS PER INV$/i.test(t)) return 'declaredCustoms';
  if (/^NIL$/i.test(t)) return 'insurance';
  if (/^DUBAI INTERNATIONAL$/i.test(t)) return 'destination';
  if (/^FREIGHT PREPAID$/i.test(t)) return 'accounting';
  if (/^HIGH PRIORITY SHIPMENT$/i.test(t)) return 'handling';
  if (/^STC:/i.test(t)) return 'nature';
  if (/^CTN\b/i.test(t)) return 'marks';
  if (/^SEAWAY BL$/i.test(t)) return 'remarks';
  if (/^K$/i.test(t)) return 'weightUnit';
  if (/^Q$/i.test(t)) return 'rateClass';
  if (/^100$/.test(t)) return y > 380 ? 'pieces' : 'piecesTotal';
  if (/^1,?250\.00$/.test(t)) {
    if (y < 380) return 'grossTotal';
    return x < 150 ? 'grossWeight' : 'chargeableWeight';
  }
  if (/^0\.00$/.test(t)) {
    if (y > 400) return 'total';
    return y > 200 ? 'prepaidTotal' : 'totalPrepaid';
  }
  if (/^18-FEB/i.test(t)) return 'executedOn';
  if (/^CHENNAI$/i.test(t)) return 'executedAt';
  if (/^RAM$/i.test(t)) return 'carrierSign';
  if (/^\d{3}\|[A-Z0-9]+\|\d+$/.test(t)) return 'awbRef';
  if (/^\d{3}-\d{8}$/.test(t)) return 'mawbNo';
  return null;
}

const page1 = spec.pages[0];
const fieldSlots = [];
const unmapped = [];
for (const span of page1.spans || []) {
  const key = classify(span);
  if (!key) {
    if (!/^ORIGINAL|^COPY|^DRAFT/i.test(span.text)) unmapped.push(span.text);
    continue;
  }
  fieldSlots.push({
    key,
    x: round(span.x),
    y: round(span.y),
    size: Math.min(span.size || 8, 11),
  });
}
if (unmapped.length) throw new Error(`Unclassified MAWB spans: ${unmapped.join(' | ')}`);
// Agent block has a city line below the name (IATA "Name and City").
const agent = fieldSlots.find((s) => s.key === 'agent');
if (agent) fieldSlots.push({ key: 'agent', x: agent.x, y: round(agent.y - 11.3), size: agent.size });

// ----- pages: shared chrome + per-copy designation (static, no demo data) -----
const rects = chrome.rects.map(([x, y, w, h]) => [
  x,
  y,
  w,
  h,
  chrome.teal[0],
  chrome.teal[1],
  chrome.teal[2],
  1,
]);
const lines = [...chrome.lines, ...chrome.dashes].map(([x1, y1, x2, y2, w]) => [
  x1,
  y1,
  x2,
  y2,
  0,
  0,
  0,
  round2(Math.max(0.35, Math.min(w, 2.2))),
]);

const pages = spec.pages.map((pageSpec) => {
  const copy = (pageSpec.spans || []).find((s) => /^(ORIGINAL \d|COPY \d|DRAFT$)/i.test(s.text));
  const copyRuns = copy ? [[copy.text, round(copy.x), round(copy.y), copy.size || 10, 1]] : [];
  return { rects, lines, texts: [...texts, ...copyRuns] };
});

function loadExistingFaces() {
  const text = fs.readFileSync(FACE_FILE, 'utf8');
  const assignAt = text.indexOf('= [');
  const start = assignAt >= 0 ? assignAt + 2 : -1;
  const end = text.lastIndexOf(']');
  if (start < 0 || end < 0 || end <= start) throw new Error('Could not parse measuredFaces.generated.ts');
  return JSON.parse(text.slice(start, end + 1));
}

const faces = loadExistingFaces();
const previous = faces.find((f) => f.code === CODE);
const nextFace = {
  code: CODE,
  name: previous?.name || 'Mawb Draft Report Format',
  family: previous?.family || 'mawb',
  referenceFile: previous?.referenceFile || 'mawb-draft-report-format.pdf',
  samplePdfUrl: previous?.samplePdfUrl ?? null,
  pageCount: pages.length,
  widthPt: spec.page?.width || 595,
  heightPt: spec.page?.height || 842,
  branding: { x: agent?.x ?? 40, y: agent?.y ?? 632.3, size: 10 },
  fieldSlots,
  pages,
};

const merged = [...faces.filter((f) => f.code !== CODE), nextFace].sort((a, b) =>
  a.code.localeCompare(b.code),
);
fs.writeFileSync(
  FACE_FILE,
  `import type { OfficialMeasuredFace } from './officialFace.types';\n\nexport const MEASURED_OFFICIAL_FACES: OfficialMeasuredFace[] = ${JSON.stringify(merged)};\n`,
);

console.log(
  JSON.stringify(
    {
      code: CODE,
      pages: pages.length,
      rects: rects.length,
      lines: lines.length,
      texts: texts.length,
      fieldSlots: fieldSlots.length,
      slotKeys: [...new Set(fieldSlots.map((s) => s.key))],
      sizes: sizeLog,
    },
    null,
    1,
  ),
);
