/**
 * Dump Accounts-column S.No (FresaSamplePageTable serial) for invoice-band
 * templates, including 30..94. Mirrors fresaCatalogBand + compareByName
 * (no currency → equal invoiceV2ListRank among non-flow codes).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function tryJson(rel) {
  try {
    return JSON.parse(read(rel));
  } catch {
    return null;
  }
}

/** Extract first `export const X = [...]` JSON-ish array from a .ts file. */
function extractExportedArray(rel) {
  const src = read(rel);
  const m = src.match(/export const \w+[^=]*=\s*(\[[\s\S]*\]);?\s*(?:export|$)/);
  if (!m) throw new Error(`No array export in ${rel}`);
  // File may use TS types in annotation before `=`; body is JSON.
  return JSON.parse(m[1]);
}

function parseInvoiceFormatNumber(code) {
  const m = String(code || '')
    .trim()
    .toUpperCase()
    .match(/^INVOICE_REPORT_FORMAT_(\d+)(?:_|$)/);
  return m ? Number(m[1]) : null;
}

const OFFICIAL_MAX = 21;
function isOfficial(n) {
  return Number.isFinite(n) && n >= 1 && n <= OFFICIAL_MAX;
}

function familyFromMeasured(fam) {
  const f = String(fam || '').toLowerCase();
  if (f === 'finance' || f === 'accounts') return 'finance';
  if (f === 'sea' || f === 'sea_docs' || f === 'hbl' || f === 'arrival' || f === 'delivery')
    return 'sea_docs';
  if (f === 'air' || f === 'air_docs' || f === 'hawb' || f === 'mawb') return 'air_docs';
  if (f === 'quotation') return 'quotation';
  if (f === 'wms' || f === 'wms_asn') return 'wms';
  if (f === 'ops_list' || f === 'ops') return 'ops_list';
  // invoice / commercial / other measured invoice faces → commercial (Accounts)
  return 'commercial';
}

function fresaColumnForFamily(family) {
  const f = (family || 'other').toLowerCase();
  if (f === 'sea_docs') return 'sea';
  if (f === 'air_docs' || f === 'quotation' || f === 'wms') return 'air';
  if (f === 'commercial' || f === 'finance') return 'accounts';
  return 'my_reports';
}

function fresaCatalogBandForTemplate(t) {
  const code = (t.code || '').toUpperCase();
  const name = (t.name || '').toUpperCase();
  const family = (t.family || '').toLowerCase();

  if (code.startsWith('LEFTOVER_')) return 'leftover';
  if (/^HAWB_|HAWB/.test(code) || /\bHAWB\b/.test(name)) return 'hawb';
  if (/^MAWB_|MAWB/.test(code) || /\bMAWB\b/.test(name)) return 'other';
  if (/^HBL_|FG_HBL_/.test(code) || /\bHBL\b/.test(name)) return 'hbl';
  if (/ARRIVAL_NOTICE|CARGO_ARRIVAL/.test(code) || /ARRIVAL NOTICE/.test(name)) return 'arrival';
  if (/DELIVERY_ORDER|^DO_/.test(code) || /DELIVERY ORDER/.test(name)) return 'delivery';
  if (/ADVANCE_SHIPPING|WMS|ASN/.test(code) || /\bASN\b|ADVANCE SHIPPING/.test(name)) return 'wms';

  const n = parseInvoiceFormatNumber(code);
  if (n != null) return isOfficial(n) ? 'invoice' : 'leftover';

  if (/FG_INVOICE|TAX_INVOICE|DEBIT_NOTE/.test(code) || /INVOICE/.test(name)) {
    if (family === 'finance' && !/INVOICE/.test(code) && !/INVOICE/.test(name)) return 'accounts';
    return 'invoice';
  }
  if (
    /JOURNAL_VOUCHER|PAYMENT_VOUCHER|PROFIT_AND_LOSS|TRIAL_BALANCE|LEDGER|RECEIPT/.test(code) ||
    family === 'finance'
  ) {
    return 'accounts';
  }
  if (family === 'quotation' || /QUOTATION/.test(code) || /QUOTATION/.test(name)) return 'quotation';
  if (family === 'ops_list' || /\.XLSX$/i.test(code) || /LIST REPORT/.test(name)) return 'ops_list';
  if (family === 'commercial') return 'commercial_extra';
  if (family === 'sea_docs') return 'sea_extra';
  if (family === 'air_docs') return 'other';
  if (family === 'wms') return 'wms';
  return 'leftover';
}

function compareByName(a, b) {
  const na = parseInvoiceFormatNumber(a.code);
  const nb = parseInvoiceFormatNumber(b.code);
  if (na != null && nb != null && na !== nb) return na - nb;
  if (na != null && nb == null) return -1;
  if (na == null && nb != null) return 1;
  return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
}

const BAND_ORDER = ['invoice', 'accounts', 'commercial_extra', 'leftover'];

function collectEntries() {
  const byCode = new Map();
  const add = (code, name, family) => {
    if (!code) return;
    const key = code.toUpperCase();
    const prev = byCode.get(key);
    if (prev) {
      if (name && (!prev.name || prev.name === prev.code)) prev.name = name;
      if (family) prev.family = family;
      return;
    }
    byCode.set(key, { code, name: name || code, family: family || 'commercial' });
  };

  // UI layout JSON packs (mirror resolveAnyFormatUiLayout filters)
  for (const [rel, fam] of [
    ['src/features/reports/data/invoiceFormatUiLayouts.json', 'commercial'],
    ['src/features/reports/data/accountsFormatUiLayouts.json', 'finance'],
  ]) {
    const data = tryJson(rel);
    if (!data) continue;
    for (const row of Array.isArray(data) ? data : []) add(row.code, row.name, fam);
  }
  {
    const data = tryJson('src/features/reports/data/commercialExtraFormatUiLayouts.json') || [];
    for (const row of data) {
      // Only Debit Note Format-1 is catalogue-exposed (formats 2–10 hidden).
      const m = String(row.code || '').match(/^DEBIT_NOTE_REPORT_FORMAT_(\d+)$/i);
      if (m && Number(m[1]) !== 1) continue;
      add(row.code, row.name, 'commercial');
    }
  }
  {
    const data = tryJson('src/features/reports/data/leftoverFormatUiLayouts.json') || [];
    for (const row of data) {
      const isHbl = /^HBL/i.test(row.name || '') || /HBL/i.test(row.code || '');
      add(row.code, row.name, isHbl ? 'sea_docs' : 'commercial');
    }
  }

  // Generated TS catalogs (object arrays)
  for (const [rel, fam] of [
    ['src/features/reports/constants/invoiceFormatCatalog.generated.ts', 'commercial'],
    ['src/features/reports/constants/leftoverFormatCatalog.generated.ts', 'commercial'],
  ]) {
    try {
      const rows = extractExportedArray(rel);
      for (const row of rows) add(row.code, row.name, fam);
    } catch {
      /* optional */
    }
  }

  // Measured faces (source of FG_INVOICE_*)
  {
    const faces = extractExportedArray(
      'src/features/reports/templates/official/measuredFaces.generated.ts',
    );
    for (const face of faces) {
      add(face.code, face.name, familyFromMeasured(face.family));
    }
  }

  // Complete catalogue: enrich names/families for codes already collected only
  // (do not invent new Accounts rows or revive hidden debit notes 2–10).
  {
    const complete = tryJson('src/features/reports/data/fresaReportCatalogComplete.json');
    const rows = Array.isArray(complete)
      ? complete
      : complete?.templates || complete?.items || [];
    for (const row of rows) {
      if (!row?.code) continue;
      const key = row.code.toUpperCase();
      const prev = byCode.get(key);
      if (!prev) continue;
      if (row.name) prev.name = row.name;
      if (row.family) prev.family = row.family;
    }
  }

  // Do NOT merge fresa-system-format-map wholesale — it can mis-assign sea/air
  // faces into Accounts. Measured faces + layout packs are the catalogue source.

  return [...byCode.values()];
}

function groupColumnIntoBands(items) {
  const buckets = new Map();
  for (const t of items) {
    const band = fresaCatalogBandForTemplate(t);
    if (!buckets.has(band)) buckets.set(band, []);
    buckets.get(band).push(t);
  }
  const out = [];
  const seen = new Set();
  for (const id of BAND_ORDER) {
    const list = buckets.get(id);
    if (!list?.length) continue;
    seen.add(id);
    out.push({ id, items: [...list].sort(compareByName) });
  }
  for (const [id, list] of buckets) {
    if (seen.has(id) || !list.length) continue;
    out.push({ id, items: [...list].sort(compareByName) });
  }
  return out;
}

const FG14_WITH_FOR =
  /^FG_INVOICE_FORMAT(?:1_RPM_REF_443|2_FCY_RPM_REF_490|3_FCY_RPM_REF_1012|3_RPM_REF_478|4_FCY_RPM_REF_1433|8_RPM_REF_1011)$/i;
const FG14_LH_ONLY =
  /^FG_INVOICE_FORMAT(?:5_RPM_REF_672|7_INR_RPM_REF_897|7_RPM_REF_894|9_RPM_REF_1055)$/i;
const FG6 = /^FG_INVOICE_FORMAT6_RPM_REF_691$/i;

// Official formats with dedicated normalizers (from brandingSlots.ts naming)
const OFFICIAL_NORMALIZERS = {
  1: 'normalizeInvoiceFormat1*',
  2: 'normalizeInvoiceFormat2BrandingSlots',
  3: 'normalizeInvoiceFormat3BrandingSlots',
  4: 'normalizeInvoiceFormat4BrandingSlots',
  5: 'normalizeInvoiceFormat5BrandingSlots',
  6: 'normalizeInvoiceFormat6BrandingSlots',
  8: 'normalizeInvoiceFormat8BrandingSlots',
  9: 'normalizeInvoiceFormat9BrandingSlots',
  10: 'normalizeInvoiceFormat10BrandingSlots',
  11: 'normalizeInvoiceFormat11BrandingSlots',
  12: 'normalizeInvoiceFormat12BrandingSlots',
  13: 'normalizeInvoiceFormat13BrandingSlots',
  14: 'normalizeInvoiceFormat14BrandingSlots',
  15: 'normalizeInvoiceFormat14BrandingSlots (via 15 FCY)',
  17: 'normalizeInvoiceFormat14BrandingSlots (via 17 Jasper)',
};

function brandingTags(code) {
  const tags = [];
  const n = parseInvoiceFormatNumber(code);
  if (FG14_WITH_FOR.test(code)) {
    tags.push('normalizer:normalizeInvoiceFormat14 (FG14_WITH_FOR_SIG)');
  }
  if (FG14_LH_ONLY.test(code)) {
    tags.push('normalizer:normalizeInvoiceFormat14 (FG14_LETTERHEAD_ONLY)');
  }
  if (FG6.test(code)) {
    tags.push('normalizer:normalizeFgInvoiceFormat6');
  }
  if (/^FG_INVOICE_/i.test(code)) {
    tags.push('invoiceFace:FG_INVOICE_*');
    if (
      !FG14_WITH_FOR.test(code) &&
      !FG14_LH_ONLY.test(code) &&
      !FG6.test(code)
    ) {
      tags.push('NO_DEDICATED_FG_NORMALIZER');
    }
  }
  if (n != null) {
    if (n <= 21) {
      tags.push(`namespace:INVOICE_REPORT_FORMAT_1-21`);
      if (OFFICIAL_NORMALIZERS[n]) tags.push(`normalizer:${OFFICIAL_NORMALIZERS[n]}`);
      else tags.push('NO_DEDICATED_OFFICIAL_NORMALIZER_IN_LIST');
    } else {
      tags.push('namespace:INVOICE_REPORT_FORMAT_22+ (parked → leftover band)');
      tags.push('NO_FG_NORMALIZER');
    }
  }
  if (/^LEFTOVER_INVOICE_/i.test(code)) {
    tags.push('namespace:LEFTOVER_INVOICE_* (Additional Formats / leftover band)');
    tags.push('NO_FG_NORMALIZER');
  }
  if (/^PROFORMA_INVOICE|^PURCHASE_INVOICE|^DEBIT_NOTE|^TAX_INVOICE/i.test(code)) {
    tags.push('invoiceFace:related_invoice_family');
  }
  return tags;
}

function slotsByCode() {
  const rows = extractExportedArray(
    'src/features/reports/templates/official/brandingSlots.generated.ts',
  );
  const map = new Map();
  for (const row of rows) {
    map.set(String(row.code).toUpperCase(), {
      hasLogo: Boolean(row.logo),
      hasCompany: Boolean(row.company),
      addressCount: Array.isArray(row.addressLines) ? row.addressLines.length : 0,
      wipeCount: Array.isArray(row.companyWipes) ? row.companyWipes.length : 0,
      companyW: row.company?.width ?? null,
      companyY: row.company?.y ?? null,
      logoY: row.logo?.y ?? null,
    });
  }
  return map;
}

function letterheadClass(s) {
  if (!s) return 'no_generated_slots';
  const { hasLogo, hasCompany, addressCount, companyY, companyW } = s;
  if (hasLogo && hasCompany && addressCount >= 5)
    return `Fmt14-like (logo+company+${addressCount} addr; coY=${companyY}; coW=${companyW})`;
  if (hasLogo && hasCompany && addressCount === 3)
    return `Fmt1/6-like (logo+company+3 addr; coY=${companyY}; coW=${companyW})`;
  if (hasLogo && hasCompany && addressCount === 0)
    return `image-letterhead (logo+company+0 addr; coY=${companyY}; coW=${companyW})`;
  if (hasLogo && hasCompany)
    return `logo+company+addr${addressCount} (coY=${companyY}; coW=${companyW})`;
  if (!hasLogo && hasCompany && addressCount > 0)
    return `company-stack-no-logo (addr${addressCount}; coY=${companyY})`;
  if (hasLogo && !hasCompany) return 'logo_only';
  if (!hasLogo && !hasCompany) return 'empty_chrome';
  return `misc logo=${hasLogo} company=${hasCompany} addr=${addressCount}`;
}

// Text header hints
function textHeaderHint(code) {
  const dir = path.join(root, 'reports/references/text');
  if (!fs.existsSync(dir)) return null;
  const lower = code.toLowerCase();
  const candidates = [
    `${code}.txt`,
    `${lower}.txt`,
    `${lower.replace(/_/g, '-')}.txt`,
  ];
  // RPM-ref stem files: fg_invoice_format1_rpm_ref_443.txt
  const rpm = lower.match(/^(.*)_rpm_ref_(\d+)$/);
  if (rpm) candidates.push(`${rpm[1]}_rpm_ref_${rpm[2]}.txt`);
  for (const name of candidates) {
    const p = path.join(dir, name);
    if (!fs.existsSync(p)) continue;
    const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/).slice(0, 30);
    return lines.map((l) => l.trim()).filter(Boolean).slice(0, 10).join(' | ');
  }
  const hit = fs.readdirSync(dir).find((f) => f.toLowerCase() === `${lower}.txt`);
  if (hit) {
    const lines = fs.readFileSync(path.join(dir, hit), 'utf8').split(/\r?\n/).slice(0, 30);
    return lines.map((l) => l.trim()).filter(Boolean).slice(0, 10).join(' | ');
  }
  return null;
}

/** Finer letterhead clustering using company geometry + addressLines count. */
function letterheadCluster(s) {
  if (!s) return 'no_generated_slots';
  const { hasLogo, hasCompany, addressCount, companyY, companyW } = s;
  if (!hasLogo && !hasCompany) return 'empty_chrome';
  // Rotate-90 / landscape India tax face: very wide company box, low Y.
  if (hasCompany && companyW != null && companyW >= 500) {
    return `rotate90_wide_company (coY=${companyY}, coW=${companyW}, addr=${addressCount})`;
  }
  if (hasLogo && hasCompany && addressCount === 0 && companyY != null && companyY >= 800) {
    return `Fmt14_image_letterhead (co@${companyY}/w${companyW}, addr0)`;
  }
  if (hasLogo && hasCompany && addressCount === 0 && companyY != null && companyY >= 815) {
    return `Fmt15_tall_image_letterhead (co@${companyY}/w${companyW}, addr0)`;
  }
  if (hasLogo && hasCompany && addressCount >= 5 && companyY != null && companyY >= 808) {
    return `Fmt1_class_stack_noisy (co@${companyY}/w${companyW}, addr${addressCount})`;
  }
  if (hasLogo && hasCompany && addressCount === 3) {
    return `Fmt1/6_3line_stack (co@${companyY}/w${companyW})`;
  }
  if (hasLogo && hasCompany && addressCount > 0) {
    return `logo+company+addr${addressCount} (co@${companyY}/w${companyW})`;
  }
  if (hasLogo && hasCompany) return `logo+company+addr0 (co@${companyY}/w${companyW})`;
  if (!hasLogo && hasCompany) return `company_only (co@${companyY}/w${companyW}, addr${addressCount})`;
  if (hasLogo) return 'logo_only';
  return 'misc';
}

const all = collectEntries();
const accounts = all.filter((t) => fresaColumnForFamily(t.family) === 'accounts');
const bands = groupColumnIntoBands(accounts);
const slotsMap = slotsByCode();

let serial = 0;
const numbered = [];
for (const band of bands) {
  for (const t of band.items) {
    serial += 1;
    numbered.push({ sno: serial, band: band.id, ...t });
  }
}

const range = numbered.filter((r) => r.sno >= 30 && r.sno <= 94);
const invoiceOnly = numbered.filter((r) => r.band === 'invoice');

const out = {
  meta: {
    accountsTotal: numbered.length,
    bandCounts: Object.fromEntries(bands.map((b) => [b.id, b.items.length])),
    invoiceBandSnoRange:
      invoiceOnly.length > 0
        ? [invoiceOnly[0].sno, invoiceOnly[invoiceOnly.length - 1].sno]
        : null,
    note: 'S.No is Accounts-column serial across bands (invoice → accounts → commercial_extra → leftover), same as FresaSamplePageTable.',
  },
  sno1to29_preview: numbered
    .filter((r) => r.sno <= 29)
    .map((r) => `${r.sno}\t${r.band}\t${r.code}\t${r.name}`),
  table_30_94: range.map((r) => {
    const slots = slotsMap.get(r.code.toUpperCase());
    return {
      sno: r.sno,
      band: r.band,
      code: r.code,
      name: r.name,
      branding: brandingTags(r.code),
      letterheadClass: letterheadClass(slots),
      letterheadCluster: letterheadCluster(slots),
      addressCount: slots?.addressCount ?? null,
      companyY: slots?.companyY ?? null,
      companyW: slots?.companyW ?? null,
      hasLogo: slots?.hasLogo ?? null,
      hasCompany: slots?.hasCompany ?? null,
      textHeader: textHeaderHint(r.code),
    };
  }),
};

// Namespace parking notes (not in 30–94 when leftover band is after invoice)
const leftoverInvoice = numbered.filter((r) => /^LEFTOVER_INVOICE_/i.test(r.code));
const irf22plus = numbered.filter((r) => {
  const n = parseInvoiceFormatNumber(r.code);
  return n != null && n >= 22;
});
const fgInvoiceAll = numbered.filter((r) => /^FG_INVOICE_/i.test(r.code));

out.meta.fgInvoiceSnoRange =
  fgInvoiceAll.length > 0
    ? [fgInvoiceAll[0].sno, fgInvoiceAll[fgInvoiceAll.length - 1].sno]
    : null;
out.namespaces = {
  FG_INVOICE_star: fgInvoiceAll.map((r) => ({ sno: r.sno, code: r.code, band: r.band })),
  LEFTOVER_INVOICE_star: leftoverInvoice.map((r) => ({
    sno: r.sno,
    code: r.code,
    band: r.band,
    name: r.name,
  })),
  INVOICE_REPORT_FORMAT_22_plus: irf22plus.map((r) => ({
    sno: r.sno,
    code: r.code,
    band: r.band,
    name: r.name,
  })),
};

// Uncovered groups in 30–94
const uncovered = range.filter((r) => !brandingTags(r.code).some((t) => t.startsWith('normalizer:')));
const byCluster = {};
for (const r of uncovered) {
  const slots = slotsMap.get(r.code.toUpperCase());
  const key = letterheadCluster(slots);
  if (!byCluster[key]) byCluster[key] = [];
  byCluster[key].push({
    sno: r.sno,
    code: r.code,
    textHeader: textHeaderHint(r.code),
  });
}
out.uncoveredByLetterheadClass = byCluster;

const outPath = path.join(root, 'tools/reports/_accounts-sno-30-94.json');
fs.writeFileSync(outPath, JSON.stringify(out, null, 2));
console.log(`Wrote ${outPath}`);
console.log(
  `Accounts=${out.meta.accountsTotal} bands=${JSON.stringify(out.meta.bandCounts)} invoiceSno=${JSON.stringify(out.meta.invoiceBandSnoRange)} rangeRows=${range.length}`,
);
console.log(
  `FG_INVOICE_* sno ${JSON.stringify(out.meta.fgInvoiceSnoRange)}; LEFTOVER_INVOICE count=${leftoverInvoice.length} firstSno=${leftoverInvoice[0]?.sno}; IRF22+ count=${irf22plus.length} firstSno=${irf22plus[0]?.sno}`,
);
for (const r of range) {
  const tags = brandingTags(r.code).filter(
    (t) => t.startsWith('normalizer:') || t.startsWith('NO_') || t.startsWith('namespace:'),
  );
  console.log(`${r.sno}\t${r.band}\t${r.code}\t${r.name}\t${tags.join(';')}`);
}
