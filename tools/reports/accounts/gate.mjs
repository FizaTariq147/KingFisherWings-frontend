/** Structural and sample-data checks for a face. A face with any finding is not routed. */
export const SAMPLE = /@|fresa|democlie|shanmugam|\b(ram|manikandan)\b|\d{5,}|\d[.,]\d{2,3}\b|\b\d{1,2}[/-](\d{1,2}|[a-z]{3})[/-]\d{2,4}|\b(chennai|mumbai|nhava|jebel|dubai|krishna|mannargudi|port blair|tamil|deira|nungambakkam|singapore|malaysia|kampala|arusha|tuticorin|colombo|demo|4g|pvt|trading|engg|msc |cap san|cma cgm|packages?\(s\)|stc:|po ref|freight charge|terminal handling|seal fee|bill of lading$|thc |delivery order charge|documentation charge|handling charge|consolidation|cash$|fcl|lcl|hdfc|general cargo|english|collect|prepaid|cost center|bangalore|india|icici|axis bank|inmaa|kavitha|soixante|verification|abc123|enkay|al rai|rio logistics|amana|parthiban|susmitha|hundred|thousand|gst ?18\S*|20' ?|40' ?|aejea|\d+ ?x ?\d+['"]?)\b/i;
const ALLOW = /terms|payment|kindly|please|interest|disputes?|jurisdiction|invoice (number|must)|cheques?|agree|liab|\$50|courts?|goods|cash settlement|office address|charges are|subject to|bill of lading( no\.?)?$|ocean bill|house bill/i;
/** `spec.allow` lists printed wording that only looks like sample data; `spec.notice` marks a page that is not an invoice. */
export function gateFace(face, spec = {}) {
  const issues = [];
  const allowed = (t) => ALLOW.test(t) || (spec.allow || []).some((q) => t.includes(q));
  const charge = face.tables.find((t) => t.k === 'charges');
  if (!charge) { if (!spec.notice) issues.push('no charge table'); } else {
    const keys = charge.cols.map((c) => c.k);
    if (!keys.includes('description')) issues.push('no description column');
    if (!keys.some((k) => ['total', 'local', 'fcy', 'base'].includes(k))) issues.push('no amount column');
    if (charge.cols.some((c) => c.x1 - c.x0 < 7)) issues.push('column too narrow');
  }
  const has = (...k) => face.fields.some((f) => k.includes(f.k));
  const inText = (k) => face.texts.some((t) => t.t.includes(`{${k}}`));
  if (!has('billTo', 'billToName')) issues.push('no customer');
  if (!spec.notice && !/^PROFORMA/.test(face.code) && !has('invoiceNumber', 'invoiceNumberDate') && !inText('invoiceNumber')) issues.push('no invoice number');
  if (!spec.notice && !has('total', 'balance', 'totalCurrency', 'totalCur') && !charge?.sum?.cols[charge.cols.findIndex((c) => c.k === 'total')]) issues.push('no total');
  if (!spec.fiscal) for (const t of face.texts) if (/verification code|fdms|efd/i.test(t.t)) issues.push('fiscal device receipt: needs codes issued by the tax authority');
  for (const t of [...face.texts, ...face.tables.flatMap((q) => q.head)]) if (/\b(INR|TZS|VND|SGD|MYR|UGX|SAR)\b|^(AED|USD)$/.test(t.t)) issues.push(`sample currency "${t.t.slice(0, 40)}"`);
  for (const t of face.texts) if (/: ?\d+$/.test(t.t) && !allowed(t.t)) issues.push(`sample figure "${t.t}"`);
  for (const t of face.texts) if (SAMPLE.test(t.t) && !allowed(t.t)) issues.push(`sample text "${t.t.slice(0, 60)}"`);
  for (const f of face.fields) if (f.mw < 8 || (/^(billTo|narration|remarks|shipper|consignee)$/.test(f.k) && f.mw < 60)) issues.push(`no room for ${f.k}`);
  return issues;
}
