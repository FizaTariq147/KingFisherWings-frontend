import { writeFileSync } from 'node:fs';
import { getOfficialMeasuredFace } from '../src/features/reports/templates/official/officialFaceRegistry.ts';

const out = [];
function dump(code, pred) {
  const f = getOfficialMeasuredFace(code);
  const p = f.pages[0];
  out.push(`\n== ${code} rot ${f.rotateDeg} size ${f.widthPt}x${f.heightPt}`);
  for (const r of p.texts || []) {
    const t = String(r[0] || '').trim();
    if (pred(t, Number(r[1]), Number(r[2]))) {
      out.push(`${JSON.stringify(t)} @${Number(r[1]).toFixed(1)},${Number(r[2]).toFixed(1)} sz ${r[3]}`);
    }
  }
  if (f.fieldSlots) {
    out.push(
      'slots ' +
        f.fieldSlots.map((s) => `${s.key}@${s.x},${s.y} w${s.width}`).join(' | '),
    );
  }
  out.push('H-rules near cargo/charges:');
  for (const line of p.lines || []) {
    const [x1, y1, x2, y2] = line;
    if (Math.abs(y1 - y2) < 0.8 && Math.abs(x2 - x1) > 80) {
      const y = y1;
      if (
        (code.includes('FORMAT_2') && Number(x1) > 200 && Number(x1) < 280) ||
        (!code.includes('FORMAT_2') && y > 300 && y < 560)
      ) {
        out.push(`H ${x1.toFixed(1)}-${x2.toFixed(1)} y ${y.toFixed(1)}`);
      }
    }
  }
}

dump(
  'INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA',
  (t, x, y) =>
    /invoice|job|shipment|mbl|hbl|vessel|etd|eta|inco|client|origin|qty|curr|amount|total|charges|beneficiary|bank|msc|usd|inr/i.test(
      t,
    ) ||
    (y > 230 && y < 420) ||
    (x > 220 && x < 250),
);
dump(
  'INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC',
  (t, x, y) => y > 300 && y < 640,
);
dump(
  'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE',
  (t, x, y) =>
    (y > 400 && y < 720) ||
    /electronic|account|terms|payment|collection/i.test(t),
);
dump(
  'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA',
  (t, x, y) => y > 400 && y < 710,
);
dump(
  'INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE',
  (t, x, y) => /electronic|account|payment|terms/i.test(t) || (y > 200 && y < 360),
);
dump(
  'INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE',
  (t, x, y) => /electronic|account|payment|bill|recipient|473/i.test(t) || (y > 240 && y < 420),
);
dump(
  'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
  (t, x, y) => y > 480 && y < 570,
);

const leftover = /BABU|AL NASER|FRESA\s*DEMO|HBL NO\.|\(CREATED\)|27-NOV-18|500138050266|PAHILAJRAI/i;
const f8probe = getOfficialMeasuredFace('INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC');
const labelRe = /^(?:\d+\.?\s*)?(Bill\s*To|Bill\s*T|Client|Customer(?!\s*ID)|Shipper(?:\/Bill\s*To)?|Consignee(?:\s*\/\s*Notify)?|Notify\d*|Invoice\s*No|Job\s*No|MBL|MAWB|HAWB|HBL(?:\s*\/\s*AWB)?|Shipment\s*No|Payable\s*to|Due\s*Date|Place of Receipt|Place of Delivery|Port of Loading|Port of Discharge|Vessel|Voyage|Flight|ETD|ETA|Currency|INCO|Narration|Remarks|Reference|BOE|IGM|PO\s*No|Exchange|Tracking|Description\s*of\s*Packages|Booking\s*No|BL\s*No|HBL\s*No|File\s*No|Carrier|Origin Vessel|Final Dest)\b/i;
const structureRe = /^(Bill\s*To|Client|Customer(?:\s*ID)?|Shipper|Consignee|Invoice\s*No\.?|Invoice#|Job\s*No\.?|MBL|MAWB|HAWB|HBL|AWB|CONTR\.?\s*NO|CUSTOMS\s*ENTRY|Shipment\s*No\.?|SHIPMENT|Place of|Port of|Vessel|Narration|Reference|IGM|INCO|Currency|Exchange|ETD|ETA|Remarks|Due\s*Date|Department|Notify|Final destination|Number of Packs|Weight in|Volume in|Paymet Due|Payment Due|TERMS|BALANCE|Charges|Qty|Amount)\b/i;
function near(lx, ly, tx, ty, labelText) {
  const partyHeader = /^(?:\d+\.?\s*)?(Shipper|Consignee|Notify\d*|Bill\s*To|Client|Customer(?!\s*ID))\b/i.test(labelText);
  const belowPad = /^(?:\d+\.?\s*)?(Bill\s*To|Client|Customer(?!\s*ID))\b/i.test(labelText) ? 52 : /^(?:\d+\.?\s*)?(Narration|Remarks|Reference)\b/i.test(labelText) ? 36 : partyHeader ? 6 : 10;
  const sameRowMaxX = lx + 170;
  if (tx > lx + 8 && tx < sameRowMaxX && Math.abs(ty - ly) <= 3) return true;
  if (tx > lx + 8 && tx < sameRowMaxX && ty < ly - 2 && ty > ly - belowPad) return true;
  return false;
}
out.push('\n== F8 SAMPLE HITS ON LABELS');
const texts = f8probe.pages[0].texts;
const labels = texts.filter((run) => labelRe.test(String(run[0] || '')) && (run[1] || 0) < 595 * 0.92);
for (const label of labels) {
  for (const run of texts) {
    const text = String(run[0] || '').trim();
    if (!/Invoice Date|Job Number|Job Date|House No|Master Number|Paymet/i.test(text)) continue;
    if (labelRe.test(text) || structureRe.test(text)) continue;
    if (!near(label[1] || 0, label[2] || 0, run[1] || 0, run[2] || 0, String(label[0] || ''))) continue;
    out.push(`${JSON.stringify(text)} collected by ${JSON.stringify(String(label[0]).trim())} @${label[1]},${label[2]}`);
  }
}
out.push('\n== F8 CUSTOMER BAND');
for (const r of f8probe.pages[0].texts || []) {
  const y = Number(r[2]);
  if (y > 630 && y < 730) out.push(`${JSON.stringify(String(r[0]).trim())} @${Number(r[1]).toFixed(1)},${y.toFixed(1)}`);
}
out.push('\n== F8 LABEL PROBE');
for (const r of f8probe.pages[0].texts || []) {
  const t = String(r[0] || '').trim();
  if (/Invoice Date|Job Number|Job Date|House No|Master Number|Paymet|Customer VAT|^Invoice No/i.test(t)) {
    out.push(`${JSON.stringify(t)} @${r[1]},${r[2]} leftover=${leftover.test(t)}`);
  }
}
const f8 = getOfficialMeasuredFace('INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC');
out.push('\n== F8 RULES');
for (const line of f8.pages[0].lines || []) {
  const [x1, y1, x2, y2] = line;
  if (Math.abs(x1 - x2) < 0.8 && Math.min(y1, y2) < 430 && Math.max(y1, y2) > 360) {
    out.push(`V ${x1.toFixed(1)} ${Math.min(y1, y2).toFixed(1)}-${Math.max(y1, y2).toFixed(1)}`);
  }
}
const f1 = getOfficialMeasuredFace('INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA');
out.push('\n== F1 cargo rules');
if (f1) {
  for (const line of f1.pages[0].lines || []) {
    const [x1, y1, x2, y2] = line;
    if (Math.abs(y1 - y2) < 0.8 && y1 > 500 && y1 < 560 && Math.abs(x2 - x1) > 40) {
      out.push(`H ${x1.toFixed(1)}-${x2.toFixed(1)} y ${y1.toFixed(1)}`);
    }
  }
}
writeFileSync(
  'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/geom-dump.txt',
  out.join('\n'),
);
console.log('wrote', out.length);
