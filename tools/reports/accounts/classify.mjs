/**
 * Turns a reference page into a face definition: static labels, field slots,
 * growing tables, tail text and footer. Sample business values are left out.
 */
import { SAMPLE } from './gate.mjs';
import { logicalArabic } from './read-reference.mjs';

const norm = (t) => t.replace(/[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]+/g, ' ').toLowerCase().replace(/^\d+\s*\.\s*/, '').replace(/[.:#]+/g, ' ').replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ').trim().replace(/ ?-$/, '');
const LABELS = {};
const add = (key, ...names) => names.forEach((n) => { LABELS[norm(n)] = key; });
add('billTo', 'Bill To', 'Client', 'Customer', 'Shipper/Bill To', 'BILL TO', 'Bill To:-', 'Kính Gửi (messrs)', 'To', 'Messrs', 'Billed To', 'Invoice To', 'Bill to Party', 'Customer Name', 'Party Name', 'Paid To', 'Received From', 'Pay To');
add('attn', 'Người Liên Hệ/attn', 'Attn', 'Kind Attn');
add('shipper', 'Shipper', 'Shipper Name', 'Exporter');
add('consignee', 'Consignee', 'Consignee Name', 'Consignee / Notify', 'Importer');
add('notify', 'Notify', 'Notify1', 'Notify Name', 'Notify Party');
add('payableTo', 'Payable to');
add('invoiceNumber', 'Invoice No./Date', 'Invoice No', 'Invoice Number', 'Invoice#', 'Invoice ref no', 'Invoice', 'Invoice No/Date', 'PI No', 'Debit Note No', 'Bill No', 'Tax Invoice No', 'Document No', 'INV No', 'Invoice #', 'Inv. No', 'Bill Number', 'Invoice No. & Date', 'Invoice Ref', 'Voucher No', 'PIN No');
add('invoiceDate', 'Invoice Date', 'Date', 'GL Date', 'Date of Invoice', 'Voucher Date');
add('dueDate', 'Due Date', 'Paymet Due Date', 'Payment Due Date', 'Payment Due', 'Payment Due By', 'Due Date of Payment');
add('jobNumber', 'Job No', 'Job Number', 'Job', 'Job No/Date', 'File No', 'Job Ref', 'Job #', 'Our Ref', 'Job Ref No');
add('shipmentNumber', 'Shipment No', 'Shipment', 'Shipment Number', 'Shipment Id');
add('bookingNo', 'Booking No', 'Booking Number');
add('master', 'MBL / MAWB No', 'MBL No', 'Master Number', 'Ocean Bill of Lading', 'BL No\'s', 'MAWB / MBL No', 'MAWB/MBL No', 'MBL', 'MAWB No', 'MBL/MAWB', 'MAWB / MBL', 'Master No', 'MBL Number', 'Master BL No', 'Master B/L No', 'BL Ref', 'MBL#');
add('house', 'HBL / HAWB No', 'HBL No', 'House No', 'House Bill of Lading', 'HBL No\'s', 'HBL/AWB No', 'HAWB / HBL No', 'HAWB/HBL', 'HAWB / HBL', 'HAWB No', 'HBL', 'HBL/HAWB', 'HBL Number', 'House BL No', 'HAWB/HBL No', 'BL No', 'B/L No', 'House B/L No', 'Bill of Lading No');
add('houseMaster', 'HBL/MBL');
add('houseContainer', 'AWB / HBL / CONTR NO');
add('placeOfReceipt', 'Place of Receipt', 'POR');
add('pol', 'POL', 'Port of Loading', 'Origin', 'Place of Origin', 'Loading Port', 'From', 'Port Of Origin', 'Origin Port');
add('pod', 'POD', 'Port of Discharge', 'Destination', 'Discharge Port', 'Port of Final Destination', 'Destination Port', 'Final Port');
add('placeOfDelivery', 'Place of Delivery', 'Final Destination', 'Final Dest');
add('vesselFlight', 'Vessel / Voyage', 'Vsl / Voyage', 'Vessel / Flight', 'Vessel / Flight Name', 'F VSL/MVSL', 'Vessel / Voyage / IMO(Lloyds)', 'Origin Vessel Name', 'Vessel / Voyage / Flight Name', 'Vessel', 'Vessel Name', 'Vessel/Flight No', 'Vessel Voyage', 'Flight No', 'Vessel/Voyage No', 'Vessel / Voyage / Flight Na', 'Vessel / Voyage / Flight');
add('voyageNo', 'Voyage / Flight No', 'Voyage', 'Voyage No', 'Voyage/Flight');
add('etd', 'ETD', 'ETD Origin Port', 'ETD Date', 'Departure', 'Departure Date', 'ETD/ATD');
add('eta', 'ETA', 'ETA Discharge Port', 'ETA Final Destn', 'ETA Date', 'Arrival', 'Arrival Date', 'ETA/ATA');
add('etdEta', 'ETD/ETA');
add('narration', 'Narration');
add('remarks', 'Remarks', 'Tracking Information & Remarks (if any)', 'Remark');
add('referenceNo', 'Reference No', 'Ref No', 'Shipper Ref No', 'Customer Ref', 'Shippers Reference', 'Reference No / Date', 'Customer P/O No', 'PO No', 'Quote Reference', 'Your Ref', 'Customer Reference', 'Client Ref No', 'Reference', 'LPO No', 'Ref', 'Po Number', 'Customer Ref No', 'Buyer Ref', 'Quote Ref No');
add('fax', 'Fax', 'Fax No');
add('currencyRate', 'Currency', 'Currency/Ex.Rate', 'Curr');
add('exRate', 'Exchange Rate', 'Ex.Rate', 'Ex Rate');
add('igmNo', 'IGM No', 'IGM');
add('boeNo', 'BOE No', 'SB / BOE No', 'Customs Entry No', 'SB No', 'BE No');
add('incoterm', 'INCO Terms', 'Terms of Shipment', 'Term', 'Incoterm', 'Inco Term', 'Shipment Terms', 'Delivery Terms');
add('billToGstin', 'TRN No', 'Customer VAT No', 'VAT / TRN No', 'GSTIN No', 'Customer TRN', 'Customer TRN No', 'GSTIN', 'VAT No', 'TRN', 'Vat Reg No', 'Tax Id', 'VAT Number');
add('billToPhone', 'Phone', 'Tel', 'Phone No', 'Tel No');
add('billToEmail', 'Email', 'E-mail');
add('pieces', 'Number of Packs', 'Packages', 'Total No. of Pcs', 'No of Pcs', 'Pcs', 'No. of Packages', 'No of Pkgs', 'Total Packages', 'No Of Packages', 'Pieces');
add('grossWeight', 'Weight in Kgs', 'Gross Weight', ', G.Weight', 'G.Weight', 'Weight', 'Gross Wt', 'Gross Weight (KGS)', 'Gr.Weight', 'G.Wt');
add('volume', 'Volume in CBM', 'Volume', ', Volume', 'Volume (CBM)', 'CBM', 'Measurement');
add('chargeable', 'Chargeable', ', V.Weight', 'V.Weight', 'Chargeable Weight', 'Volume Weight', 'Ch.Weight', 'Chg Weight', 'C.Weight');
add('commodity', 'Goods Description', 'Commodity', 'Description of Packages and Goods', 'Description of Goods', 'Cargo Description', 'Description');
add('container', 'Containers', 'Container No', 'Container', 'Container Nos', 'Container Details', 'Container No(s)');
add('marks', 'Marks and Number', 'Marks', 'Marks & Nos');
add('carrier', 'Carrier Name / Ref', 'Airline / Carrier', 'Carrier', 'Airline', 'Liner', 'Shipping Line');
add('preparedBy', 'Prepared By', 'Preparer Email', 'Created By', 'User');
add('loadType', 'Move Type', 'Service Type', 'Shipment Type');
// Printed on the form, but the live record has no matching value.
add('billTo', 'Invoice Receiver', 'Acc Name');
add('blank', 'Department', 'Credit Term', 'Terms', 'Agreed Terms/Days', 'Line / Subline No', 'Customer ID', 'Payable by', 'Terms of Freight', 'BL Type', 'Job Date', 'Customs Broker', 'PP / CC', 'A/C Name', 'TERMS', 'Sales Person', 'Salesman', 'Payment Terms', 'Credit Terms', 'Credit Days', 'Branch', 'Truck No', 'Place', 'State', 'State Code', 'Place of Supply', 'IRN', 'Ack No', 'Ack Date', 'PAN No', 'CIN No', 'Cost Center', 'Quotation No', 'Freight', 'Delivery Date', 'Load Date', 'Terms of Payment', 'Payment Term', 'IRN No', 'IRN', 'PAN', 'TAN', 'SCN No', 'Port Operator', 'Vessel ID', 'Cargo Type', 'Declaration No', 'Trnx Cur', 'Shpt Type', 'Attention', 'Attention of', 'City', 'Country', 'Acknowledgement No', 'Status', 'Bank Name');
add('bankAccountName', 'Beneficiary Name', 'Account Name', 'A/C Name', 'Beneficiary', 'Beneficiary\'s Name', 'Acc Name');
add('bankName', 'Bank', 'Bank Name', 'Name of Bank', 'Beneficiary Bank');
add('bankAccountNumber', 'A/c No', 'Account No', 'Account Number', 'Acc No', 'A/C Number', 'Bank Account No');
add('bankIban', 'IBAN Code', 'IBAN', 'IBAN No', 'Iban Number');
add('bankSwift', 'Swift Code', 'Swift', 'Swift/Bic');
add('bankAddress', 'Address', 'Bank Address');
LABELS[norm('A/C Name')] = 'billTo';
add('invoiceDate', 'INV Date');
add('dueDate', 'Due Date of');
add('placeOfDelivery', 'Destination Place', 'Final POD / ETA');
add('commodity', 'Nature of Goods');
add('container', 'CNTR. Info');
add('polEtd', 'POL / ETD');
add('podEta', 'POD / ETA');
add('packagesWeightVolume', 'No. of Pkg/WT/CBM');
add('loadType', 'Cargo Type', 'Shpt Type', 'Movement Type');
add('igmNo', 'IGM No. / SB No');
add('total', 'Total Amount');
add('blank', 'Invoice Period', 'Post Date', 'Net Weight', 'Quotation No / Date');

let purchase = false;
const labelKey = (t) => (purchase && /^client/i.test(t) ? 'blank' : /messrs/i.test(t) ? 'billTo' : LABELS[norm(t)]);
const COLS = [
  [/^(no|s ?no|sl ?no|sr ?no|sl|sr|l ?no|#|serial no)$/, 'index'],
  [/charge.*(detail|desc)|^charges?$|particulars|^description( of charges?| of services?)?$|^truck#?$|^narration$|^details of charges|^item|^service desc/, 'description'],
  [/^origin$/, 'pol'], [/^destination$/, 'pod'], [/^place of delivery$/, 'placeOfDelivery'], [/^bl no$/, 'house'], [/^shipper$/, 'shipperName'],
  [/grn|client ref|dn-?ref|pp\/cc|tax group|load date|delivery date|cost center|^x$|^ref/, 'blank'],
  [/^a\/c name|^account/, 'blank'],
  [/sac|hsn/, 'sac'],
  [/^unit type$|^unit$|^uom$|^units?$/, 'unit'],
  [/amount in usd|(amount|amt) ?\/ ?(qty|unit|$)|rate ?(per|\/) ?unit|unit (rate|price)|^price$|^rate$|^curr? rate$/, 'rate'],
  [/^qty|quantity|no\/qty|^qty\/|^no of units/, 'qty'],
  [/^(cur|curr|currency|ccy)$/, 'currency'],
  [/ex ?rate|^roe$|\/roe|^ex rate|exchange/, 'exRate'],
  [/non ?taxable|non tax/, 'nonTaxable'],
  [/^(sgst|sgst\/utgst|s\/ugst) ?%|^sgst rate/, 'sgstRate'], [/^cgst ?%|^cgst rate/, 'cgstRate'], [/^(i\/ugst|igst|i\/u) ?%|^igst rate/, 'igstRate'],
  [/^(sgst|s\/ugst)/, 'sgstAmount'], [/^cgst/, 'cgstAmount'], [/^(i\/ugst|igst)/, 'igstAmount'],
  [/(tax|vat|gst|tva) ?(%|rate)|% ?(tax|vat)|vat%/, 'taxRate'],
  [/^total ?\((usd|fcy)\)/, 'fcy'],
  [/excl.*vat|taxable/, 'base'],
  [/^(tax|vat|gst|tva|service tax)( amt| amount| amt \w+| amount \w+)?( \(\w+\))?$/, 'taxAmount'],
  [/fcy|curr? ?amount|^amount$|^curr amount/, 'fcy'],
  [/total|amount ?\(|^amt|local amount|^amount|net amount/, 'total'],
];
const CARGO = [
  [/^truck/, 'blank'], [/no of cont/, 'containerCount'], [/container/, 'container'], [/pack type|pkg type/, 'blank'], [/type|size/, 'containerType'], [/desc|commodity/, 'commodity'],
  [/pcs|pkgs|packages|pieces|no of p|^qty$/, 'pieces'], [/net ?(weight|wt)/, 'netWeight'], [/^unit$/, 'weightUnit'],
  [/(volume|vol|v) ?weight|c weight|chargeable/, 'chargeable'], [/volume|cbm|measurement/, 'volume'], [/weight|wt/, 'grossWeight'], [/seal/, 'sealNo'],
];
const colKey = (label, table) => (table.find(([re]) => re.test(label)) || [null, 'blank'])[1];

const DATE = /\b\d{1,2}-(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)-\d{2,4}\b/i;
/** Amount in words, with or without a closing "Only". */
const WORDS = { test: (t) => /\b(cent|mille)\b.*\b(soixante|vingt|trente|quarante|cinquante|dix)/i.test(t) || /\b(hundred|thousand|million|lakh|crore)\b/i.test(t) && (/\b(only|fils|cents?|paisa)\b/i.test(t) || /^(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/i.test(t)) };
const MONEY = /^-?[\d,]+\.\d{2,3}$/;

export function sanitizeText(t) {
  return t
    .replace(/(fresa )?demo logistics india( pvt)?( ltd\.?)?|fresa demo (company|india)( pvt)?( limited| ltd\.?)?|fresa demo dubai llc|your company name|4g logistics( india)?( pvt)? ltd|fresa technologies|fresa demo/gi, (m) => (/technologies/i.test(m) ? 'KingFisher Wings' : '{companyName}'))
    .replace(/\b[A-Z]{0,4}(INV|API|PI|DN|CN)\d{6,}\b/g, '{invoiceNumber}')
    .replace(/[\w.]+@fresa(technologies)?\.(com|io)|\bRAM\b|(?<=Printed By ?:? ?)(shanmugam|manikandan)\b/g, '{printedBy}')
    .replace(/\d{1,2}-[A-Za-z]{3}-\d{2,4},?\s*\d{1,2}:\d{2}(:?\s*[AP]M)?(\s*[A-Z][a-z]+\/[A-Z][a-z]+)?/g, '{printedDate}')
    .replace(/^((?:Printed|Created|Prepared) By ?:? ?)(?!\{)[A-Za-z][\w. ]*$/i, '$1{printedBy}')
    .replace(/\b(TRN|GST|VAT) (NO\.? ?:? ?)(\d{9,}|ABC123)/i, '$1 $2{vatNo}')
    .replace(/GST ?18\S*( I?\/?U?GST ?18%)?|VAT-\d+$/g, '{taxName}')
    .replace(/Enkay Express \(Br\. of Al Rai Logistica UAE LLC\)|PORTS SHIPPING(?='s)/g, '{companyName}')
    .replace(/\b(Total|Amount) in (INR|AED|USD|VND|SGD|SAR|MYR)\b/gi, '$1 in {currencyCode}')
    .replace(/^(INR|AED|USD|VND|SGD|SAR|TZS|UGX|MYR|OMR|EUR|KWD)$/, '{currencyCode}')
    .replace(/Page \d+ of \d+/gi, 'Page {page} of {pages}')
    .replace(/\((INR|AED|USD|VND|SGD|SAR|TZS|UGX|MYR|OMR|EUR|KWD)\)/g, '({currencyCode})');
}

/** `spec` holds the per-design instructions of invoice-specs.mjs. Without one the page is read by the general rules only. */
export function classify(ref, code, spec = {}) {
  const own = Object.entries(spec.labels || {}).map(([name, key]) => [norm(name), key]);
  const saved = own.map(([name]) => [name, LABELS[name]]);
  own.forEach(([name, key]) => { LABELS[name] = key; });
  try { return readPage(ref, code, spec); } finally { saved.forEach(([name, key]) => { if (key) LABELS[name] = key; else delete LABELS[name]; }); }
}

function readPage(ref, code, spec) {
  purchase = /^PURCHASE/.test(code);
  const near = (r, at) => { const [y, x] = at.split('|').map(Number); return Math.abs(r.y - y) < 1.6 && Math.abs(r.x - x) < 2.6; };
  const plain = (r) => (spec.plain || []).some(([y0, y1, x0 = 0, x1 = 1e4]) => r.y >= y0 && r.y <= y1 && r.x >= x0 && r.x <= x1);
  const W = ref.width; const H = ref.height;
  const report = { code, dropped: [], unknownColumns: [], issues: [], pairs: [] };
  const used = new Set();
  let runs = ref.runs.filter((r) => r.t && !/https?:\/\//i.test(r.t) && !(r.y < 28 && r.s < 9 && (/^<|^\d+\/\d+\/\d{4}|^invoi/i.test(r.t) || r.y < 24)) && !(r.y > H - 24 && /^\d+\/\d+$/.test(r.t)));
  const rects = ref.rects.filter((r) => !/^#(f[c-f]){3}$/.test(r.c) && !(r.w > W * 0.97 && r.h > H * 0.9));
  let lines = ref.lines.filter((l) => l.y1 < H - 4 && l.x2 > 4);
  const cell = (run, xa, xb) => run.words.filter((w) => (w.x + w.e) / 2 >= xa && (w.x + w.e) / 2 < xb);

  // ---- footer ----
  const bars = rects.filter((r) => r.h > 8 && r.h < 24 && r.w > 90 && !/^#(9ad7ff|eaeaea|2788c9|f[0-9a-f]f[0-9a-f]f[0-9a-f]|e[0-9a-f]f)/.test(r.c) && r.y > H * 0.4);
  bars.sort((a, b) => a.y - b.y);
  const foot = { top: H - 14, pinned: true };
  const printed = runs.find((r) => /^(printed by|user) ?:/i.test(r.t) && r.y > H * 0.35);
  const barRow = bars.length >= 3 ? bars.filter((b) => Math.abs(b.y - bars[bars.length - 1].y) < 2) : [];
  if (barRow.length >= 2) foot.top = Math.min(...barRow.map((b) => b.y)) - 1;
  else if (printed) foot.top = printed.y - printed.s - 1;
  foot.pinned = foot.top > H * 0.82;
  if (spec.foot) { foot.top = spec.foot; foot.pinned = true; }
  foot.bottom = barRow.length >= 2 ? barRow[0].y + barRow[0].h : printed ? printed.y + 4 : H - 8;

  // ---- tables ----
  const tables = [];
  const DESC = /^(charges?|charge ?details?|charge ?descriptions?|(\d+\.)?particulars|description( of charges?)?|narration|details of charges?|truck#|a\/c name)$/i;
  const CONT = /^(container( no\.?s?)?|truck no\.?|no\.? of containers?)$/i;
  const bandOf = (y, x) => {
    const hit = rects.filter((r) => y > r.y && y - 1 < r.y + r.h && r.h < 60 && x >= r.x - 2 && x <= r.x + r.w + 2).sort((a, b) => a.h - b.h)[0];
    if (hit) {
      const peers = rects.filter((r) => Math.abs(r.y - hit.y) < 1.5 && Math.abs(r.h - hit.h) < 2);
      return { top: hit.y, bot: hit.y + hit.h, x0: Math.min(...peers.map((p) => p.x)), x1: Math.max(...peers.map((p) => p.x + p.w)), peers };
    }
    const hs = lines.filter((l) => l.y2 - l.y1 < 0.7 && l.x2 - l.x1 > 8 && l.x1 - 3 <= x && l.x2 + 3 >= x).map((l) => l.y1);
    const above = Math.max(...hs.filter((v) => v <= y - 3 && v > y - 40), -1);
    const below = Math.min(...hs.filter((v) => v >= y - 0.5 && v < y + 30), 1e4);
    return { top: above > 0 ? above : y - 10, bot: below < 1e4 ? below : y + 4, x0: null, x1: null, peers: [], soft: above < 0 || below > 9e3 };
  };
  const amounts = (r) => runs.filter((q) => Math.abs(q.y - r.y) < 3).flatMap((q) => q.words).filter((w) => MONEY.test(w.t)).length;
  const isHeader = (r) => (DESC.test(r.t) || CONT.test(r.t) || /^tax( type)?$/i.test(r.t)) && runs.filter((q) => q !== r && Math.abs(q.y - r.y) < 9 && /amount|amt|weight|volume|qty|rate|price/i.test(q.t) && !MONEY.test(q.t)).length > 0;
  const wordsRow = runs.find((r) => WORDS.test(r.t) && r.w > 50 && r.y > H * 0.15 && !DESC.test(r.t));
  const mkTable = (kind, head, force) => {
    const band = force?.band ? { top: force.band[0], bot: force.band[1], x0: force.edges?.[0] ?? null, x1: force.edges?.[force.edges.length - 1] ?? null, peers: [] } : bandOf(head.y, head.x);
    const inBand = runs.filter((r) => r.y > band.top && r.y <= band.bot + 0.8 && (band.x0 == null || (r.x >= band.x0 - 3 && r.x < band.x1 + 3)));
    if (inBand.length < 2) return null;
    let x0 = band.x0 ?? Math.min(...inBand.map((r) => r.x)) - 3;
    let x1 = band.x1 ?? Math.max(...inBand.map((r) => r.x + r.w)) + 3;
    if (band.x0 == null) {
      const hl = lines.filter((l) => l.y2 - l.y1 < 0.7 && (Math.abs(l.y1 - band.top) < 1.2 || Math.abs(l.y1 - band.bot) < 1.2));
      if (hl.length) { x0 = Math.min(x0, ...hl.map((l) => l.x1)); x1 = Math.max(x1, ...hl.map((l) => l.x2)); }
    }
    if (kind === 'tax' && (x1 - x0 > W * 0.65 || inBand.length > 5)) return null;
    const midY = (band.top + band.bot) / 2;
    const vs = lines.filter((l) => l.x2 - l.x1 < 0.7 && l.y2 - l.y1 > 4);
    const crossing = (y) => vs.filter((l) => l.y1 <= y && l.y2 >= y).map((l) => l.x1).filter((x) => x > x0 - 4 && x < x1 + 60);
    let edges = band.peers.length > 2 ? band.peers.flatMap((p) => [p.x, p.x + p.w]) : crossing(midY);
    if (edges.length < 3) edges = edges.concat(crossing(band.bot + 6));
    if (band.x0 == null && edges.length > 2) { x0 = Math.min(x0, ...edges); x1 = Math.max(x1, ...edges); }
    edges = [...new Set([x0, ...edges, x1].map((v) => Math.round(v * 10) / 10))].sort((a, b) => a - b).filter((v, i, a) => i === 0 || v - a[i - 1] > 4);

    if (force?.edges) { edges = force.edges; x0 = edges[0]; x1 = edges[edges.length - 1]; }

    // body extent
    const moneyRow = (r) => runs.some((q) => q.y > r.y && q.y < r.y + r.h && q.words.some((w) => MONEY.test(w.t)));
    const heads = rects.filter((r) => r.y > band.bot + 6 && !moneyRow(r) && r.h > 7 && r.h < 45 && r.c !== '#eaeaea').map((r) => r.y);
    const nextBand = Math.min(...heads, 1e4);
    const stop = runs.filter((r) => r.y > band.bot + 2).find((r) => r.y > nextBand || (WORDS.test(r.t) && r.w > 50) || /^(\.?terms|remarks|bank details|amount before tax|exchange rate|note|total in|vat amount|net total|tax summary|vat summary|e ?& ?o ?e|this is a computer|for fresa|declaration)/i.test(r.t) || (/^sub ?total/i.test(r.t) && amounts(r) <= 1) || isHeader(r) || (r.y > foot.top && foot.pinned) || (force?.end && r.y > force.end));
    const body = runs.filter((r) => r.y > band.bot && (!stop || r.y < stop.y - 1) && r.x >= x0 - 4 && r.x <= x1 + 4);
    const ys = [...new Set(body.map((r) => r.y))].sort((a, b) => a - b);
    let last = band.bot;
    const bodyY = [];
    for (const y of ys) { if (y - last > 34) break; bodyY.push(y); last = y; }
    if (!bodyY.length) { if (!force) return null; bodyY.push(band.bot + 8); last = band.bot + 8; }
    let bodyRuns = body.filter((r) => r.y <= last + 0.1);
    if (!force?.edges && (band.soft || edges.length < 3)) {
      // no rules: columns from header words widened by the sample values
      const boxes = inBand.flatMap((r) => { const o = []; for (const w of r.words) { const m = o[o.length - 1]; if (m && w.x - m[1] < r.s * 0.5) m[1] = w.e; else o.push([w.x, w.e]); } return o; }).sort((a, b) => a[0] - b[0]);
      const merged = [];
      for (const b of boxes) { const m = merged[merged.length - 1]; if (m && b[0] < m[1]) m[1] = Math.max(m[1], b[1]); else merged.push([...b]); }
      for (const r of bodyRuns.flatMap((q) => q.words.map((w) => ({ x: w.x, w: w.e - w.x })))) {
        const m = merged.find((q) => r.x < q[1] + 1 && r.x + r.w > q[0] - 1);
        if (m && !merged.some((q) => q !== m && r.x < q[1] && r.x + r.w > q[0])) { m[0] = Math.min(m[0], r.x); m[1] = Math.max(m[1], r.x + r.w); }
      }
      merged.sort((a, b) => a[0] - b[0]);
      edges = [Math.min(x0, merged[0][0] - 2)];
      for (let i = 1; i < merged.length; i += 1) edges.push(Math.max(edges[edges.length - 1] + 6, (merged[i - 1][1] + merged[i][0]) / 2));
      edges.push(Math.max(x1, merged[merged.length - 1][1] + 2));
    }
    const hs = lines.filter((l) => l.y2 - l.y1 < 0.7 && l.y1 > band.bot + 3 && l.x1 >= x0 - 6 && l.x2 <= x1 + 6 && l.y1 < last + 16);
    const level = new Map();
    for (const l of hs) { const k = [...level.keys()].find((q) => Math.abs(q - l.y1) < 1) ?? l.y1; level.set(k, (level.get(k) || 0) + (l.x2 - l.x1)); }
    const rules = [...level].filter(([, len]) => len > (x1 - x0) * 0.55).map(([y]) => y).sort((a, b) => a - b);
    const after = rules.find((y) => y >= last);
    const bot = after ?? last + 4;
    const bands = [];
    const cuts = [band.bot, ...rules.filter((y) => y < bot - 1), bot];
    if (rules.length > 1) for (let i = 1; i < cuts.length; i += 1) bands.push({ top: cuts[i - 1], bot: cuts[i], runs: bodyRuns.filter((r) => r.y > cuts[i - 1] && r.y <= cuts[i]) });
    else bodyY.forEach((y, i) => bands.push({ top: i ? (bodyY[i - 1] + y) / 2 : band.bot, bot: i < bodyY.length - 1 ? (y + bodyY[i + 1]) / 2 : bot, runs: bodyRuns.filter((r) => Math.abs(r.y - y) < 0.7) }));
    const filled = bands.filter((b) => b.runs.length);
    const ruleLine = hs[0];
    const vRule = vs.find((l) => l.x1 > x0 + 4 && l.x1 < x1 - 4 && l.y1 < bot - 3 && l.y2 > band.bot + 3 && l.y1 > band.top - 40);

    const labels = []; const cols = [];
    for (let i = 0; i + 1 < edges.length; i += 1) {
      const label = inBand.sort((a, b) => a.y - b.y || a.x - b.x).flatMap((r) => cell(r, edges[i], edges[i + 1])).map((w) => w.t).join(' ');
      const k = norm(label);
      labels.push(k);
      const key = force?.keys ? force.keys[i] : kind === 'tax' ? (/amount/.test(k) ? 'taxAmount' : 'taxLabel') : k ? colKey(k, kind === 'cargo' ? CARGO : COLS) : 'blank';
      if (k && key === 'blank') report.unknownColumns.push(`${kind}:${label}`);
      report.pairs.push(`[${kind}] ${label} > ${key}`);
      cols.push({ x0: edges[i], x1: edges[i + 1], k: key, h: sanitizeText(logicalArabic(label)).replace('{currencyCode}', key === 'fcy' ? 'FCY' : '{currencyCode}') });
    }
    const descI = cols.findIndex((c) => c.k === 'description');
    let sum = null;
    const lastBand = filled[filled.length - 1];
    if (kind === 'charges' && filled.length > 1 && descI >= 0) {
      const desc = lastBand.runs.flatMap((r) => cell(r, cols[descI].x0, cols[descI].x1)).map((w) => w.t).join(' ');
      const nums = lastBand.runs.flatMap((r) => r.words).filter((w) => MONEY.test(w.t));
      if ((!desc || /total|summary/i.test(desc)) && nums.length) {
        const lab = lastBand.runs.find((r) => /total|summary/i.test(r.t));
        const words = lab?.words.filter((w) => !MONEY.test(w.t)) || [];
        const fill = rects.find((r) => r.h > 6 && r.y > lastBand.top - 2 && r.y + r.h < lastBand.bot + 2 && r.x > x0 - 4);
        sum = { h: lastBand.bot - lastBand.top, fill: fill?.c, b: lastBand.runs[lastBand.runs.length - 1].b, s: lastBand.runs[0].s, label: words.map((w) => w.t).join(' ').replace(/ ?\$$/, ''), lx: words.length ? words[words.length - 1].e : 0,
          cols: cols.map((c) => (lastBand.runs.some((r) => cell(r, c.x0, c.x1).some((w) => MONEY.test(w.t))) ? 1 : 0)) };
        filled.pop();
      }
    }
    // A total of the taxable column alone would not add up when some lines are not taxed.
    if (sum) { const bi = cols.findIndex((c) => c.k === 'base'); const ni = cols.findIndex((c) => c.k === 'nonTaxable'); if (bi >= 0 && ni >= 0 && sum.cols[bi]) sum.cols[ni] = 1; }
    const bodyOnly = filled.flatMap((b) => b.runs);
    for (const c of cols) {
      const hits = bodyOnly.map((r) => ({ r, w: cell(r, c.x0, c.x1) })).filter((q) => q.w.length);
      if (c.k === 'unit' && hits.length && hits.every((q) => q.w.every((w) => /^[\d.,]+$/.test(w.t))) && !cols.some((q) => q.k === 'qty')) c.k = 'qty';
      const s = hits[0]?.r ?? bodyOnly[0] ?? head;
      Object.assign(c, { s: s.s, b: s.b, c: s.c });
      if (hits.length) {
        const l = hits.map((q) => q.w[0].x - c.x0); const r = hits.map((q) => c.x1 - q.w[q.w.length - 1].e);
        const spread = (a) => Math.max(...a) - Math.min(...a);
        if (['index', 'description', 'blank', 'unit', 'container', 'commodity', 'taxLabel', 'containerType'].includes(c.k)) c.a = Math.abs(l[0] - r[0]) < 2.5 && l[0] > 6 && c.k !== 'description' ? 'c' : 'l';
        else c.a = hits.length > 1 && spread(r) < 1 ? 'r' : spread(l) < 0.6 && hits.length > 1 ? 'l' : Math.abs(l[0] - r[0]) < 3 ? 'c' : r[0] < l[0] ? 'r' : 'l';
        c.p = Math.max(1.5, Math.min(12, Math.round((c.a === 'r' ? Math.min(...r) : Math.min(...l)) * 10) / 10));
      } else { c.a = ['description', 'unit', 'blank', 'sac'].includes(c.k) ? 'l' : ['currency'].includes(c.k) ? 'c' : 'r'; c.p = 2.5; }
    }
    if (kind === 'charges' && !force?.keys) {
      const taxCols = cols.filter((c) => c.k === 'taxAmount');
      if (taxCols.length > 1) taxCols[0].k = 'taxRate'; // "Tax | VAT" prints the rate, then the amount
      const igst = cols.filter((c) => c.k === 'igstAmount'); if (igst.length > 1) igst[0].k = 'igstRate';
      const cur = cols.filter((c) => c.k === 'currency'); if (cur.length > 1) cur[1].k = 'fcy'; // "Cur" printed again heads the amount in that currency
      if (!cols.some((c) => c.k === 'total') && !cols.some((c) => /^(tax|sgst|cgst|igst)/.test(c.k))) {
        const t = [...cols].reverse().find((c) => ['fcy', 'base'].includes(c.k)); if (t) t.k = 'total';
      }
    }
    inBand.forEach((r) => used.add(r)); bodyRuns.forEach((r) => used.add(r));
    const heights = filled.map((b) => b.bot - b.top);
    return { k: kind, x0: edges[0], x1: edges[edges.length - 1], hTop: band.top, hBot: band.bot, bot, cols, sum,
      head: inBand.flatMap((r) => {
        const out = [];
        if (force?.whole) return [{ t: sanitizeText(logicalArabic(r.t0 ?? r.t)), x: r.x, y: r.y, w: r.w, s: r.s, b: r.b, c: r.c, a: 'c' }];
        for (const w of r.words) {
          const i = Math.max(0, cols.findIndex((c) => (w.x + w.e) / 2 < c.x1));
          const last = out[out.length - 1];
          if (last && last.i === i) { last.t += ` ${w.t}`; last.w = w.e - last.x; } else out.push({ i, t: w.t, x: w.x, y: r.y, w: w.e - w.x, s: r.s, b: r.b, c: r.c });
        }
        return out.map(({ i, ...q }) => ({ ...q, t: sanitizeText(logicalArabic(q.t)).replace('{currencyCode}', cols[i]?.k === 'fcy' ? 'FCY' : '{currencyCode}'), a: 'c' }));
      }),
      row: { h: Math.round(Math.min(...heights, 40) * 10) / 10, rule: rules.length > 1 && ruleLine ? [ruleLine.w, ruleLine.c] : null, v: vRule ? [vRule.w, vRule.c] : null, end: after != null && ruleLine ? [ruleLine.w, ruleLine.c] : null } };
  };
  for (const force of spec.tables || []) {
    const head = runs.find((r) => near(r, force.at));
    const t = head && mkTable(force.k, head, force);
    if (t && force.rowH) t.row.h = force.rowH;
    if (t) tables.push(Object.assign(t, force.set)); else report.issues.push(`table ${force.k} not found`);
  }
  for (const want of ['charges', 'cargo', 'tax']) for (const r of runs) {
    if (used.has(r) || r.y < H * 0.12 || (foot.pinned && r.y > foot.top) || plain(r)) continue;
    const kind = CONT.test(r.t) ? 'cargo' : DESC.test(r.t) ? 'charges' : /^tax( type)?$/i.test(r.t) ? 'tax' : null;
    if (kind !== want || tables.some((t) => t.k === kind && kind !== 'cargo')) continue;
    const peers = runs.filter((q) => !used.has(q) && Math.abs(q.y - r.y) < 9 && q !== r);
    if (kind === 'charges' && !peers.some((q) => /amount|amt|total|price|rate|qty/i.test(q.t))) continue;
    if (kind === 'cargo' && !peers.some((q) => /weight|pcs|volume|type|pkgs/i.test(q.t))) continue;
    if (kind === 'tax' && !peers.some((q) => /^(tax )?amount/i.test(q.t))) continue;
    if (kind === 'charges' && /^description$/i.test(r.t) && peers.some((q) => CONT.test(q.t))) continue;
    const t = mkTable(kind, r);
    if (t) tables.push(t);
  }
  if (!tables.some((t) => t.k === 'charges')) report.issues.push('no charge table');
  runs = runs.filter((r) => !used.has(r));
  tables.sort((a, b) => a.hTop - b.hTop);
  const charge = tables.find((t) => t.k === 'charges');

  // graphics that belong to table bodies are redrawn by the renderer
  const inBody = (y1, y2, t) => Math.min(y2, t.bot + 0.6) - Math.max(y1, t.hBot + 0.6);
  for (const t of tables) {
    const next = [];
    for (const l of lines) {
      const horizontal = l.y2 - l.y1 < 0.7;
      if (l.x1 < t.x0 - 6 || l.x2 > t.x1 + 6) { next.push(l); continue; }
      if (horizontal) { if (!(l.y1 > t.hBot + 1.2 && l.y1 < t.bot + 0.8)) next.push(l); continue; }
      if (inBody(l.y1, l.y2, t) <= 1 || (l.y2 - l.y1 > H * 0.3)) { next.push(l); continue; }
      if (l.y1 < t.hBot - 2) next.push({ ...l, y2: t.hBot });
      if (l.y2 > t.bot + 3) next.push({ ...l, y1: t.bot });
    }
    lines = next;
  }
  const keepRects = rects.filter((r) => !tables.some((t) => r.y > t.hBot - 1 && r.y + r.h < t.bot + 1 && r.x > t.x0 - 4 && r.x + r.w < t.x1 + 4));

  // ---- letterhead ----
  const bannerImg = ref.images.find((i) => i.w > 300 && i.h < 130 && i.y < 120);
  const firstLabel = runs.find((r) => LABELS[norm(r.t)] && r.y > 60 && !['blank', 'billToPhone', 'billToEmail', 'bankAddress'].includes(LABELS[norm(r.t)]));
  const title = runs.find((r) => r.b && r.s >= 10.5 && r.y > 40 && /invoice|debit|credit|note|voucher|statement|\bbill\b/i.test(r.t) && (!firstLabel || r.y < firstLabel.y + 4));
  const titleBand = title && rects.find((r) => r.y < title.y && r.y + r.h > title.y - 4 && r.w > 200);
  const letterBottom = Math.min(titleBand ? titleBand.y : title ? title.y - title.s - 1 : 1e4, firstLabel ? firstLabel.y - 10 : 1e4, bannerImg ? bannerImg.y + bannerImg.h + 8 : H * 0.25);
  const letterRuns = spec.letterBottom ? [] : runs.filter((r) => r.y < letterBottom);
  let letter = null;
  if (letterRuns.length) {
    const big = [...letterRuns].sort((a, b) => b.s - a.s || a.y - b.y)[0];
    const rest = letterRuns.filter((r) => r !== big && r.y > big.y - 2);
    const right = big.x + big.w > W * 0.75;
    const ref2 = rest[0] || { ...big, s: 8, b: 0, y: big.y + 12 };
    letter = { a: right ? 'r' : 'l', x: right ? Math.max(...letterRuns.map((r) => r.x + r.w)) : Math.min(big.x, ...rest.map((r) => r.x)), y: big.y, s: big.s, b: big.b, c: big.c, y2: ref2.y, s2: ref2.s, b2: ref2.b, c2: ref2.c, lh: rest.length > 1 ? Math.max(8, rest[1].y - rest[0].y) : 9.3 };
    letterRuns.forEach((r) => used.add(r));
  }
  let logo = null;
  if (bannerImg) {
    letter = { a: 'r', x: bannerImg.x + bannerImg.w - 4, y: bannerImg.y + 13, s: 11, b: 1, c: '#2a5ca8', y2: bannerImg.y + 25, s2: 8.4, b2: 1, c2: '#3a6fb7', lh: 11.4 };
    logo = { x: bannerImg.x + 6, y: bannerImg.y + bannerImg.h * 0.16, w: Math.min(175, bannerImg.w * 0.31), h: bannerImg.h * 0.68 };
  } else {
    const img = ref.images.filter((i) => i.y < 140 && i.w > 25 && i.w < 260).sort((a, b) => b.w * b.h - a.w * a.h)[0];
    if (img) logo = { x: img.x, y: img.y, w: img.w, h: img.h };
  }
  runs = runs.filter((r) => !used.has(r));

  // ---- labels, fields, static text ----
  const texts = []; const fields = [];
  const put = (r, t = r.t, extra = {}) => texts.push({ t: sanitizeText(t), x: r.x, y: r.y, w: r.w, s: r.s, b: r.b, m: r.m, c: r.c, ...extra });
  const slice = (r, from, to = r.words.length) => ({ ...r, words: r.words.slice(from, to), t: r.words.slice(from, to).map((w) => w.t).join(' '), x: r.words[from].x, w: r.words[to - 1].e - r.words[from].x });
  const tailTop = Math.min(charge ? charge.bot : 1e4, wordsRow ? wordsRow.y - 4 : 1e4);
  // split "Label : value" runs
  const parts = [];
  for (const r of runs) {
    let cut = -1;
    for (let i = 0; i < r.words.length; i += 1) {
      if (!/:$/.test(r.words[i].t) && r.words[i].t !== ':') continue;
      const lab = r.words.slice(0, i + 1).map((w) => w.t).join(' ');
      if (labelKey(lab)) cut = i + 1;
      else if (r.y > tailTop && i + 2 === r.words.length && MONEY.test(r.words[i + 1].t) && /^(sub ?total|vat-?\d*|tax)\b/i.test(lab)) {
        const v = slice(r, i + 1); v.lab = /^sub/i.test(lab) ? 'Sub Total : ' : 'VAT : '; parts.push(v); cut = -2;
      } else if (/^(total|total in)\b/i.test(lab)) cut = i + 1;
      break;
    }
    if (cut === -2) continue;
    if (cut > 0 && cut < r.words.length) parts.push(slice(r, 0, cut), slice(r, cut));
    else {
      const at = r.words.findIndex((w, i) => i > 0 && !/^electronic/i.test(r.t) && /^(account|swift|wire|ach\/domestic\/aba)$/i.test(w.t) && w.t === w.t.toUpperCase() && /[a-z\d]/i.test(r.t.slice(0, 3)) && !/^(wire|swift|ach)/i.test(r.t) && r.y > tailTop);
      const hash = r.y < tailTop ? -1 : r.words.findIndex((w, i) => i > 0 && /^#?:?$|#:$/.test(w.t) && /#/.test(w.t));
      if (hash > 0) {
        const w = r.words[hash];
        if (/^#/.test(w.t)) parts.push(slice(r, 0, hash), slice(r, hash));
        else { const a = slice(r, 0, hash + 1); a.t = a.t.replace(/#:?$/, ''); const b = slice(r, hash + 1); b.t = `#: ${b.t}`; b.x = w.e - 5; b.w += 5; parts.push(a, b); }
      } else if (at > 0 && r.words.length > at + 1) parts.push(slice(r, 0, at), slice(r, at));
      else parts.push(r);
    }
  }
  // "Total No. of Pcs : 12.00, G.Weight : 1,116.00, Volume : 1.903" holds several pairs.
  for (let i = 0; i < parts.length; i += 1) {
    const r = parts[i];
    const at = r.words.findIndex((w, j) => j > 0 && /^,?[A-Z]/.test(w.t) && /[,:]$|^,/.test(r.words[j - 1].t + (w.t[0] === ',' ? ',' : '')) && r.words.slice(j).some((q) => /:$/.test(q.t)));
    if (at < 1 || r.y > tailTop || !/^(total no|[\d.,]+,|, ?g)/i.test(r.t)) continue;
    const head = slice(r, 0, at); const rest = slice(r, at);
    head.words = head.words.map((w) => ({ ...w })); head.t = head.t.replace(/,$/, '');
    if (!/^,/.test(rest.t)) rest.t = `, ${rest.t}`;
    const colon = rest.words.findIndex((w) => /:$/.test(w.t));
    const lab = slice(rest, 0, colon + 1); if (!/^,/.test(lab.t)) { lab.t = `, ${lab.t}`; lab.x -= 2.5; lab.w += 2.5; }
    parts.splice(i, 1, head, lab, ...(rest.words.length > colon + 1 ? [slice(rest, colon + 1)] : []));
  }
  parts.sort((a, b) => a.y - b.y || a.x - b.x);
  const isLabel = (r) => !plain(r) && Boolean(labelKey(r.t)) && !(labelKey(r.t) === 'total' && r.y > tailTop) && !(norm(r.t) === 'invoice' && r.s > 9.5) && r.t.length > 1 && (r.y < tailTop + 0.1 || /:/.test(r.t) || r.m || ['bankName', 'bankAccountNumber', 'bankIban', 'bankSwift', 'bankAddress', 'bankAccountName', 'remarks', 'container'].includes(LABELS[norm(r.t)]));
  const sameRow = (a, b) => Math.abs(a.y - b.y) < 3.2;
  const labelRuns = parts.filter((r) => isLabel(r) && r.y < foot.top && !(r.y > tailTop && LABELS[norm(r.t)] === 'blank' && /^terms/i.test(r.t)));
  // Phone / GSTIN / credit lines printed inside a party block belong to that block.
  const partyValueX = labelRuns.filter((r) => ['billTo', 'shipper', 'consignee', 'notify', 'payableTo'].includes(LABELS[norm(r.t)]))
    .flatMap((l) => parts.filter((q) => sameRow(q, l) && q.x > l.x + l.w - 1 && q.t !== ':').slice(0, 1).map((q) => ({ x: q.x, y: l.y })));
  const loose = parts.filter((q) => !isLabel(q) && q.y < tailTop && labelRuns.some((l) => Math.abs(l.x - q.x) < 2 && l.y > q.y && l.y - q.y < 40));
  const subs = new Set(labelRuns.filter((r) => ['billToPhone', 'billToGstin', 'billToEmail', 'blank', 'fax'].includes(LABELS[norm(r.t)])
    && ((LABELS[norm(r.t)] !== 'blank' || /credit|^pan/i.test(r.t)) && partyValueX.some((p) => Math.abs(p.x - r.x) < 3 && r.y > p.y && r.y - p.y < 75) || (/phone|gstin|credit|fax/i.test(r.t) && loose.some((q) => Math.abs(q.x - r.x) < 2)))));
  for (const r of subs) { labelRuns.splice(labelRuns.indexOf(r), 1); parts.splice(parts.indexOf(r), 1); parts.filter((q) => sameRow(q, r) && q.x >= r.x && q.x < r.x + 130).forEach((q) => { q.sub = true; }); }
  // "MBL NO... / HBL NO... / JOB NO." wraps: its second line is still the narration.
  for (const r of [...labelRuns]) {
    const narr = labelRuns.find((l) => labelKey(l.t) === 'narration' && r.y - l.y > 4 && r.y - l.y < 26);
    if (narr && labelKey(r.t) !== 'narration' && parts.some((q) => sameRow(q, narr) && q.t !== ':' && !labelRuns.includes(q) && q.x > narr.x + narr.w && Math.abs(q.x + (/^:/.test(q.t) ? 3 : 0) - r.x) < 5)) { labelRuns.splice(labelRuns.indexOf(r), 1); parts.splice(parts.indexOf(r), 1); }
  }
  // "Narration : JOB NO: 123": what follows a colon directly is part of the value.
  for (const r of [...labelRuns]) {
    if (parts.some((q) => sameRow(q, r) && q !== r && /:$/.test(q.t) && r.x >= q.x + q.w - 1 && r.x - q.x - q.w < 6 && r.y < tailTop && !/^,/.test(r.t))) labelRuns.splice(labelRuns.indexOf(r), 1);
  }
  // Any other caption directly followed by a colon is a label the live record has no value for.
  for (const r of parts) {
    if (labelRuns.includes(r) || plain(r) || r.y > tailTop || r.t === ':' || /\d{3}/.test(r.t)) continue;
    const next = parts.filter((q) => sameRow(q, r) && q.x > r.x).sort((a, b) => a.x - b.x)[0];
    if (/^[A-Za-z][^:]*:$/.test(r.t) || (next && /^:/.test(next.t) && next.x - r.x - r.w < 90 && r.t.length < 34 && r.b)) { labelRuns.push(r); r.caption = true; }
  }
  const labelSet = new Set(labelRuns);
  const colonRuns = new Set(parts.filter((r) => r.t === ':'));
  const keyAt = (r) => { const k = r.caption ? 'blank' : labelKey(r.t); return r.y < tailTop && !/bank|swift|iban/i.test(r.t) ? ({ bankAccountName: 'billToName', bankAddress: 'billToAddress' }[k] || k) : k; };
  const slots = labelRuns.map((r) => ({ label: r, k: keyAt(r), runs: [] }));
  const inFoot = (r) => r.y > foot.top;
  const STATIC = /(shipment details|^charges$|furnished by shipper|details of charges|reference$|^page \d|^original$|^duplicate|computer generated|authori[sz]ed|signature|^for |requested by|checked by|chq issued|accountant|approved by|received by|prepared by|^balance|tax invoice|^invoice( -|$)|debit note|credit note|proforma|purchase invoice|land freight|^vat\/|\(trn|trn no|^copy|thank you|charges)/i;
  let bankLeft = null; let addressSlot = null;
  for (const r of parts) {
    if (plain(r)) { put(r); continue; }
    if (r.sub) { const s = slots.find((q) => q.runs.length && ['billTo', 'shipper', 'consignee', 'notify', 'payableTo'].includes(q.k) && r.y > q.runs[0].y && r.y - q.runs[q.runs.length - 1].y < 24 && r.x >= q.runs[0].x - 3 && r.x < q.runs[0].x + 130); if (s) s.runs.push(r); continue; }
    if (inFoot(r)) {
      const by = parts.some((q) => sameRow(q, r) && q.x < r.x && r.x - q.x - q.w < 40 && /(printed|created|prepared) by ?:?$/i.test(q.t));
      put(r, by && !/@|:/.test(r.t) ? '{printedBy}' : r.t); continue;
    }
    if (/^printed date/i.test(r.t)) { put(r); continue; }
    if (!labelSet.has(r) && /^(shipment details|for [A-Z])/i.test(r.t)) { put(r); continue; }
    if (labelSet.has(r) || colonRuns.has(r)) { put(r); continue; }
    const above = r.y < tailTop + 0.1;
    if (/^[.\s]+$/.test(r.t)) continue;
    if (/[\u0600-\u06FF]/.test(r.t) && !/\d{4}/.test(r.t)) { put(r); continue; }
    // totals
    if (r.lab) { fields.push(mkField(/^Sub/.test(r.lab) ? 'subtotal' : 'tax', r, { a: 'r', pre: r.lab })); continue; }
    if (!above && /^:? ?[A-Z]{3} [\d,.]+$/.test(r.t)) { fields.push(mkField(parts.some((q) => sameRow(q, r) && /rate/i.test(q.t)) ? 'currencyRate' : 'totalCurrency', r, { ...(/^:/.test(r.t) ? { pre: ': ' } : {}) })); continue; }
    if (!above && /^(sub|tax) total ?: ?[\d.,]+$/i.test(r.t)) { fields.push(mkField(/^sub/i.test(r.t) ? 'subtotal' : 'tax', r, { a: 'r', pre: /^sub/i.test(r.t) ? 'Sub Total : ' : 'Tax Total : ' })); continue; }
    if (!above && /^[A-Z]{4}\d{7},?$/.test(r.t) && !slots.some((s) => s.k === 'container' && Math.abs(s.label.y - r.y) < 25)) { fields.push(mkField('container', r)); continue; }
    if (WORDS.test(r.t) && !above && !/only|fils|cents|paisa/i.test(r.t) && parts.some((q) => q !== r && q.y < r.y && q.y > tailTop && WORDS.test(q.t))) continue; // the sample repeats the amount in words
    if (WORDS.test(r.t) && r.w > 50 && !above) { fields.push(mkField('totalWords', r, { a: r.x < W * 0.1 ? 'l' : 'r' })); continue; }
    if (!above && MONEY.test(r.t.split(' ').pop()) && r.x > W * 0.45) {
      const rowMoney = parts.filter((q) => sameRow(q, r) && MONEY.test(q.t));
      const under = rowMoney.length > 1 && charge?.cols.find((c) => r.x + r.w > c.x0 + 1 && r.x + r.w <= c.x1 + 1);
      if (under && ['base', 'taxAmount', 'total'].includes(under.k)) { fields.push(mkField({ base: 'subtotal', taxAmount: 'tax', total: 'total' }[under.k], r, { a: 'r' })); continue; }
      if (parts.some((q) => sameRow(q, r) && q.x < r.x && /^balance/i.test(q.t))) { fields.push(mkField('balance', r, { a: 'r' })); continue; }
      const mates = parts.filter((q) => sameRow(q, r) && q !== r && q.x < r.x);
      const key = mates.some((q) => /advance received/i.test(q.t)) ? 'advance' : mates.some((q) => /net payable/i.test(q.t)) ? 'balance' : mates.some((q) => /net total|total invoice/i.test(q.t)) ? 'total' : mates.some((q) => /vat amount|tax amount/i.test(q.t)) ? 'tax' : mates.some((q) => /sub ?total|amount before tax|^total in/i.test(q.t)) || /sub ?total/i.test(r.t) ? 'subtotal' : mates.some((q) => /^(vat|tax|gst|sst)/i.test(q.t)) || /^(vat|tax)/i.test(r.t) || mates.some((q) => /gst ?18|vat-\d/i.test(q.t)) ? 'tax' : 'total';
      const lead = r.words.length > 1 ? r.t.slice(0, r.t.lastIndexOf(' ') + 1) : '';
      fields.push(mkField(key, r, { a: 'r', ...(/^[A-Z][a-z]/.test(lead) ? { pre: sanitizeText(lead) } : {}) })); continue;
    }
    if (!above && /^sub ?total\b/i.test(r.t)) { put(r); continue; }
    if (!above && /^vat-?\d* ?:/i.test(r.t)) { put(r, 'VAT :'); continue; }
    if (!above && /^(AED|INR|USD|VND|SGD|SAR|TZS|UGX|MYR|OMR|EUR|KWD)$/.test(r.t)) { fields.push(mkField('currencyCode', r)); continue; }
    if (!above && /^total( in)? ?:/i.test(r.t)) { put(r, r.t.replace(/: ?[A-Z]{3}$/, ': {currencyCode}')); continue; }
    // bank block
    if (!above && /electronic ?& ?wire/i.test(r.t)) { put(r); bankLeft = { y: r.y, x: r.x, runs: [] }; continue; }
    if (bankLeft && r.y > bankLeft.y && r.y - bankLeft.y < 75) {
      if (/^#/.test(r.t)) {
        const row = bankLeft.vals = (bankLeft.vals || 0) + 1;
        fields.push(mkField(['bankAccountNumber', 'bankSwift', 'bankIban', 'blank'][row - 1] || 'blank', r, { pre: '#: ' })); continue;
      }
      if (/^(account|wire transfer|ach\/|swift)/i.test(r.t)) { put(r); continue; }
      if (Math.abs(r.x - bankLeft.x) < 4 && bankLeft.runs.length < 5 && r.y - (bankLeft.runs[bankLeft.runs.length - 1]?.y ?? r.y) < 14 && !/payment|^please|^all /i.test(r.t)) { bankLeft.runs.push(r); continue; }
    }
    if (/^(office address|collection branch address)/i.test(r.t)) { put(r); addressSlot = { x: r.x, y: r.y, runs: [], k: 'companyAddress' }; fields._addr = addressSlot; continue; }
    if (addressSlot && r.y > addressSlot.y && r.y - addressSlot.y < 34 && r.x < addressSlot.x + 60 && !/computer/i.test(r.t)) { addressSlot.runs.push(r); continue; }
    // value to the right of a label on the same row
    const near = slots.filter((s) => s.label.x + s.label.w - 2 < r.x && s.label.t);
    const left = (near.some((s) => sameRow(s.label, r)) ? near.filter((s) => sameRow(s.label, r)) : near.filter((s) => !s.runs.length && Math.abs(s.label.y - r.y) < 5.6)).sort((a, b) => b.label.x - a.label.x)[0];
    const twin = left && left.runs.length && left.runs[0].t.replace(/^: ?/, '') === r.t && r.x > left.runs[0].x + 60;
    if (twin) { slots.push({ label: { ...left.label, t: '' }, k: left.k, runs: [r] }); continue; }
    if (left && !(STATIC.test(r.t) && (r.s > 10 || (r.b && /reference$/i.test(r.t))))) { left.runs.push(r); continue; }
    const cont = slots.filter((s) => s.runs.length && Math.abs(s.runs[0].x - r.x) < 5 && r.y - s.runs[s.runs.length - 1].y < 17 && r.y > s.runs[0].y).sort((a, b) => b.label.y - a.label.y)[0];
    if (cont && !(STATIC.test(r.t) && r.b) && !(!above && /^(\.?terms|\d\. |bank details)/i.test(r.t)) && (above || r.y < cont.label.y + 40)) { cont.runs.push(r); continue; }
    if (above || slots.some((s) => s.k === 'container' && !s.runs.length && r.y - s.label.y > 4 && r.y - s.label.y < 20)) {
      const stacked = slots.filter((s) => !s.runs.length && r.y - s.label.y > 4 && r.y - s.label.y < (s.k === 'billTo' ? 30 : 20) && r.x > s.label.x - 8 && r.x < s.label.x + Math.max(s.label.w, 70)).sort((a, b) => Math.abs(a.label.x - r.x) - Math.abs(b.label.x - r.x))[0];
      if (stacked) { stacked.runs.push(r); stacked.under = true; continue; }
    }
    if (title && sameRow(title, r) || (r.b && r.s >= 10.5)) { put(r, r.t, { a: Math.abs(r.x + r.w / 2 - W / 2) < 14 ? 'c' : 'l' }); continue; }
    if (above && !STATIC.test(r.t)) {
      if (!slots.some((s) => s.k === 'billTo' || s.k === 'billToName')) { slots.push({ label: { x: r.x, y: r.y, w: 0, t: '', s: r.s }, k: 'billTo', runs: [r] }); continue; }
      // A caption without a matching value stays printed; anything that looks like sample data goes.
      if (!/\d/.test(r.t) && !SAMPLE.test(r.t)) { put(r); continue; }
      report.dropped.push(`${Math.round(r.y)}:${r.t}`); continue;
    }
    if (!above && (DATE.test(r.t) || /^[A-Z]{3,}\d{5,}/.test(r.t))) { report.dropped.push(`${Math.round(r.y)}:${r.t}`); continue; }
    put(r);
  }
  function mkField(k, r, extra = {}) { return { k, x: r.x, y: r.y, w: r.w, s: r.s, b: r.b, m: r.m, c: r.c, a: 'l', n: 1, ...extra }; }
  for (const f of fields) report.pairs.push(`{amount} ${parts.filter((q) => Math.abs(q.y - f.y) < 3.2 && q.x < f.x).map((q) => q.t).join(' ').slice(-60)} > ${f.k}`);
  const wordFields = fields.filter((f) => f.k === 'totalWords').sort((a, b) => a.y - b.y);
  for (const w of wordFields.slice(0, -1)) { w.k = 'subtotalWords'; fields.filter((f) => f.k === 'total' && Math.abs(f.y - w.y) < 4).forEach((f) => { f.k = 'subtotal'; }); }
  if (bankLeft?.runs.length) fields.push(mkField('bankBlock', bankLeft.runs[0], { n: bankLeft.runs.length, lh: bankLeft.runs[1] ? bankLeft.runs[1].y - bankLeft.runs[0].y : 9 }));
  if (addressSlot?.runs.length) fields.push(mkField('companyAddress', addressSlot.runs[0], { n: addressSlot.runs.length, lh: 9 }));
  if (slots.some((s) => s.k === 'billToAddress')) slots.filter((s) => s.k === 'billTo').forEach((s) => { s.k = 'billToName'; });
  // Where the form adds tax below the lines, each line prints its net amount so the column adds up to the subtotal.
  const taxBelow = tables.some((t) => t.k === 'tax') || fields.some((f) => ['tax', 'subtotal'].includes(f.k));
  if (charge && taxBelow && !charge.cols.some((c) => /^(taxAmount|sgstAmount|cgstAmount|igstAmount)$/.test(c.k))) charge.cols.filter((c) => c.k === 'total').forEach((c) => { c.k = 'local'; });
  // A value the sample leaves empty is set in the size of its neighbours, not of its label.
  const sizes = new Map(); for (const s of slots) if (s.runs.length && !s.label.m) sizes.set(s.runs[0].s, (sizes.get(s.runs[0].s) || 0) + 1);
  const usual = [...sizes].sort((a, b) => b[1] - a[1])[0]?.[0];
  for (const s of slots) {
    if (s.k === 'blank' && !s.runs.length) continue;
    if (s.k !== 'blank' && !s.runs.length) {
      // Boxed forms print the value under its caption; follow the neighbours on the same row.
      const sib = slots.find((o) => o.under && o.runs.length && Math.abs(o.label.y - s.label.y) < 3);
      if (sib) s.runs.push({ ...sib.runs[0], x: s.label.x + 1.5, y: s.label.y + sib.runs[0].y - sib.label.y, w: 20, t: '' });
    }
    const v = s.runs[0];
    report.pairs.push(`${s.label.t || '(none)'} > ${s.k} > ${s.runs.map((q) => q.t).join(' ').slice(0, 40)}`);
    const colon = parts.filter((q) => q.t === ':' && sameRow(q, s.label) && q.x > s.label.x).sort((a, b) => a.x - b.x)[0];
    const boxed = (o) => Math.abs(o.label.x - s.label.x) < 1.5 && Math.abs(o.label.y - s.label.y) < 45;
    const column = (o) => (Math.abs(o.label.x - s.label.x) < 4 ? 0 : 1000);
    const peerX = slots.filter((o) => colon || /:$/.test(s.label.t) || boxed(o)).filter((o) => !colon || (o.runs[0] && o.runs[0].x >= colon.x && o.runs[0].x - colon.x < 14)).filter((o) => o !== s && o.runs.length && !o.under && Math.abs(o.label.y - s.label.y) < 160 && Math.abs(o.label.x + (/:$/.test(o.label.t) ? o.label.w : 0) - s.label.x - (/:$/.test(s.label.t) ? s.label.w : 0)) < 60 && o.runs[0].x > s.label.x + s.label.w).sort((a, b) => column(a) + Math.abs(a.label.y - s.label.y) - column(b) - Math.abs(b.label.y - s.label.y))[0]?.runs[0].x;
    const f = mkField(s.k, v || { x: peerX ?? (colon ? colon.x + 6 : s.label.x + s.label.w + 5), y: s.label.y, w: 20, s: s.label.m ? s.label.s : Math.min(usual ?? s.label.s, s.label.s), b: 0, m: s.label.m, c: '#101010' });
    if (v && /^:/.test(v.t)) f.pre = ': ';
    if (v && ['invoiceNumber'].includes(s.k) && DATE.test(s.runs.map((q) => q.t).join(' '))) f.k = 'invoiceNumberDate';
    const ys = [...new Set(s.runs.map((q) => q.y))].filter((y, i, a) => i === 0 || y - a[i - 1] > 3);
    f.n = Math.max(1, ys.length);
    if (ys.length > 1) f.lh = Math.round(((ys[ys.length - 1] - ys[0]) / (ys.length - 1)) * 10) / 10;
    if (f.b && s.runs.length > 1 && !s.runs[1].b && s.runs[1].y > v.y + 3) f.b1 = 1; // only the name is bold
    f.k0 = 1;
    fields.push(f);
  }
  delete fields._addr;
  for (const [kind, change] of Object.entries(spec.set || {})) for (const [i, k] of Object.entries(change)) Object.assign(tables.find((t) => t.k === kind).cols[i], typeof k === 'string' ? { k } : k);
  // ---- per-design corrections: replace, remove or add single items ----
  for (const [at, to] of Object.entries(spec.fix || {})) {
    const t = texts.findIndex((q) => near(q, at)); const f = fields.findIndex((q) => near(q, at));
    const old = f >= 0 ? fields[f] : texts[t];
    if (!old) { report.issues.push(`nothing at ${at}`); continue; }
    if (f >= 0) fields.splice(f, 1); else texts.splice(t, 1);
    if (!to) continue;
    if (to.k) fields.push({ ...mkField(to.k, old), ...(f >= 0 ? { n: old.n, lh: old.lh, a: old.a, pre: old.pre } : {}), ...to });
    else texts.push({ t: '', x: old.x, y: old.y, w: old.w, s: old.s, b: old.b, m: old.m, c: old.c, ...to });
  }
  for (const f of spec.add || []) if (f.k) fields.push({ ...mkField(f.k, { w: 20, s: 8, c: '#101010', ...f }), ...f }); else texts.push({ s: 8, c: '#101010', w: 20, ...f });

  // ---- room to the right and below ----
  const all = [...texts.map((t) => ({ x: t.x, y: t.y, w: t.w, s: t.s })), ...fields.map((f) => ({ x: f.x, y: f.y, w: f.w, s: f.s, f }))];
  const frameRight = Math.max(W * 0.8, ...lines.filter((l) => l.y2 - l.y1 > H * 0.25).map((l) => l.x1), W - 24);
  for (const f of fields) {
    f.lh ??= Math.round(f.s * 1.18 * 10) / 10;
    if (f.a === 'r') {
      const lefts = all.filter((q) => q.f !== f && Math.abs(q.y - f.y) < 5 && q.x + q.w < f.x + 1).map((q) => q.x + q.w);
      f.mw = f.x + f.w - Math.max(18, ...lefts) - 4; f.x += f.w; f.cap = 1;
    } else {
      const deep = f.y + (f.n - 1) * f.lh;
      const rights = all.filter((q) => q.f !== f && q.x > f.x + 8 && q.y > f.y - 5 && q.y < deep + 5).map((q) => q.x);
      const walls = lines.filter((l) => l.x2 - l.x1 < 0.7 && l.y2 - l.y1 > 6 && l.x1 > f.x + 8 && l.y1 < (f.k === 'billTo' ? deep + f.lh : f.y - 2) && l.y2 > f.y - 4).map((l) => l.x1);
      const wide = Math.min(frameRight, ...rights, ...walls) - f.x;
      f.mw = wide - (wide < 70 ? 1.5 : 6);
    }
    const x1 = f.a === 'r' ? f.x : f.x + f.mw; const x0 = f.a === 'r' ? f.x - f.mw : f.x;
    const nexts = all.filter((q) => q.f !== f && q.y > f.y + 4 && q.x < x1 && q.x + q.w > x0).map((q) => q.y - q.s * 0.78);
    const floors = lines.filter((l) => l.y2 - l.y1 < 0.7 && l.y1 > f.y && l.x1 < x1 - 4 && l.x2 > x0 + 4).map((l) => l.y1);
    const boxes = [...keepRects.filter((r) => r.y > f.y).map((r) => r.y), ...tables.map((t) => t.hTop).filter((y) => y > f.y)];
    const limit = Math.min(foot.top, ...nexts, ...floors, ...boxes);
    f.cap = Math.max(1, Math.floor((limit - f.y - f.s * 0.2) / f.lh) + 1);
    f.lim = Math.round(limit * 10) / 10;
    delete f.w; delete f.k0;
  }
  const r1 = (o) => Object.fromEntries(Object.entries(o).filter(([k, v]) => v !== undefined && !(k === 'm' && !v) && !(k === 'b' && !v)).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v * 10) / 10 : v]));
  return { face: {
    code, w: W, h: H, letterBottom: spec.letterBottom || Math.round(letterBottom < 1e4 ? letterBottom : H * 0.12), letter: letter && r1(letter), logo: logo && r1(logo), foot: r1(foot),
    rects: keepRects.map((r) => [r.x, r.y, r.w, r.h, r.c]), lines: lines.map((l) => [l.x1, l.y1, l.x2, l.y2, l.w, l.c]),
    texts: texts.map(r1), fields: fields.map(r1),
    tables: tables.map((t) => ({ ...r1(t), cols: t.cols.map(r1), head: t.head.map(r1) })),
  }, report };
}
