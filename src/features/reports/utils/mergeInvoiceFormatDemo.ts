import type { InvoiceFormatUiDemo, InvoiceFormatUiLayout } from '../types/invoiceFormatUiLayout.types';
import {
  REPORT_FIELD_NA,
  reportFieldOrNa,
  type InvoiceFormatPdfData,
} from './invoiceFormatToInvoicePdfModel';
import { formatReportLayoutDate } from './formatReportLayoutDate';
import { isMyReportPlain, withMyReportValues } from '../myReports/myReportPlain';

type Kv = { k: string; v: string };

function overlayKvRows(
  rows: Kv[] | undefined,
  rules: Array<{ test: RegExp; value: string }>,
): Kv[] | undefined {
  if (!rows?.length) return rows;
  return rows.map((row) => {
    for (const rule of rules) {
      if (rule.test.test(row.k)) return { ...row, v: rule.value };
    }
    return row;
  });
}

/** Labels we map from live entity data — when bound and unmatched, force blank (never keep Fresa sample). */
const KNOWN_FIELD_LABEL =
  /invoice\s*no|invoice\s*number|quote\s*no|quotation\s*no|job\s*no|job\s*number|shipment\s*no|^shipment$|invoice\s*date|date\s*of\s*invoice|^date$|due\s*date|payment\s*due|valid|validity|etd|eta|origin\s*etd|destination\s*eta|departure|arrival|reference\s*no|^currency$|^pol$|^pod$|origin|destination|loading|discharge|bill of lading|hbl|hawb|mbl|mawb|shipper|consignee|place of receipt|place of delivery|vessel|voyage|freight|payable|onboard|place and date of issue/i;

/** Blank known slots when entity-bound and still empty — prefer empty over sample / N/A. */
function applyBlankToKnownRows(rows: Kv[] | undefined, entityBound: boolean): Kv[] | undefined {
  if (!entityBound || !rows?.length) return rows;
  return rows.map((row) =>
    KNOWN_FIELD_LABEL.test(row.k) && (!row.v || !String(row.v).trim())
      ? { ...row, v: '' }
      : row,
  );
}

function blank(raw: string | undefined): string {
  return raw?.trim() || '';
}

function buildBankLines(data: InvoiceFormatPdfData): string[] {
  const lines: string[] = [];
  if (data.bankAccountName?.trim()) lines.push(`Beneficiary Name: ${data.bankAccountName.trim()}`);
  if (data.bankName?.trim()) lines.push(`Bank : ${data.bankName.trim()}`);
  if (data.bankAccountNumber?.trim()) lines.push(`A/c No : ${data.bankAccountNumber.trim()}`);
  if (data.bankIban?.trim()) lines.push(`IBAN Code : ${data.bankIban.trim()}`);
  if (data.bankSwift?.trim()) lines.push(`Swift Code : ${data.bankSwift.trim()}`);
  const bankAddress =
    data.bankAddress?.trim() ||
    data.companyAddress?.split(/[,\n]/)[0]?.trim().replace(/\s+/g, ' ');
  if (bankAddress) lines.push(`Address : ${bankAddress.slice(0, 48)}`);
  return lines;
}

function buildContainerRow(
  headers: string[] | undefined,
  data: InvoiceFormatPdfData,
): string[] | undefined {
  if (!headers?.length) {
    return data.containerNo?.trim() ? [data.containerNo.trim()] : [];
  }
  return headers.map((h) => {
    const key = h.toLowerCase();
    if (/container/.test(key)) return blank(data.containerNo);
    if (/seal/.test(key)) return blank(data.sealNo);
    if (/type|size/.test(key)) return blank(data.containerType);
    if (/pcs|pieces|pkg|pkgs|no of/.test(key)) return blank(data.pieces);
    if (/gross|weight|kgs/.test(key) && !/volume|vol/.test(key)) return blank(data.grossWeight);
    if (/volume|cbm|measurement/.test(key)) return blank(data.measurement);
    return '';
  });
}

function buildMetaRules(
  data: InvoiceFormatPdfData,
  entityBound: boolean,
): Array<{ test: RegExp; value: string }> {
  const rules: Array<{ test: RegExp; value: string }> = [];
  const pick = (raw: string | undefined) => reportFieldOrNa(raw, entityBound);

  const docNo = pick(data.invoiceNumber);
  const quoteNo = pick(data.quotationNumber);
  const jobNo = pick(data.jobNumber);
  const shipNo = pick(data.shipmentNumber);
  const invDate = pick(formatReportLayoutDate(data.invoiceDate));
  const due = pick(formatReportLayoutDate(data.dueDate || data.validUntil));
  const valid = pick(formatReportLayoutDate(data.validUntil || data.dueDate));
  const etd = pick(formatReportLayoutDate(data.etd));
  const eta = pick(formatReportLayoutDate(data.eta));
  const ref = pick(data.referenceNo);
  const currency = pick(data.currencyCode);

  // Prefer blank over N/A for party / BL-style slots so Fresa samples clear cleanly.
  const hbl = blank(data.hblNo);
  const hawb = blank(data.hawbNo);
  const mawb = blank(data.mawbNo);
  const shipper = blank(data.shipperLines?.[0]);
  const consignee = blank(data.consigneeLines?.[0] || data.billToName);

  if (docNo) {
    rules.push(
      { test: /^invoice\s*no\.?$/i, value: docNo },
      { test: /^invoice\s*number$/i, value: docNo },
      { test: /bill of lading\s*no/i, value: hbl || docNo },
    );
  }
  if (docNo || invDate) {
    const combined =
      docNo && invDate && docNo !== REPORT_FIELD_NA && invDate !== REPORT_FIELD_NA
        ? `${docNo} / ${invDate}`
        : docNo && docNo !== REPORT_FIELD_NA
          ? docNo
          : invDate && invDate !== REPORT_FIELD_NA
            ? invDate
            : entityBound
              ? ''
              : '';
    if (combined || entityBound) {
      rules.push(
        { test: /invoice\s*no\.?\s*\/\s*date/i, value: combined },
        { test: /invoice\s*number\s*\/\s*date/i, value: combined },
      );
    }
  }
  if (quoteNo) {
    rules.push(
      { test: /^quote\s*no\.?$/i, value: quoteNo },
      { test: /^quotation\s*no\.?$/i, value: quoteNo },
    );
  }
  if (jobNo) {
    rules.push(
      { test: /^job\s*no\.?$/i, value: jobNo },
      { test: /^job\s*number$/i, value: jobNo },
      { test: /^job\s*ref/i, value: jobNo },
    );
  }
  if (shipNo) {
    rules.push({ test: /^shipment\s*no\.?$/i, value: shipNo }, { test: /^shipment$/i, value: shipNo });
  }
  if (invDate) {
    rules.push(
      { test: /^invoice\s*date$/i, value: invDate },
      { test: /^date\s*of\s*invoice$/i, value: invDate },
      { test: /^date$/i, value: invDate },
      { test: /place and date of issue/i, value: invDate },
      { test: /date of issue/i, value: invDate },
    );
  }
  if (due) {
    rules.push({ test: /^due\s*date$/i, value: due }, { test: /^payment\s*due$/i, value: due });
  }
  if (valid) {
    rules.push({ test: /^valid\s*(until|ity|till)?$/i, value: valid }, { test: /^validity$/i, value: valid });
  }
  if (etd) {
    rules.push(
      { test: /^etd$/i, value: etd },
      { test: /origin\s*etd/i, value: etd },
      { test: /departure/i, value: etd },
    );
  }
  if (eta) {
    rules.push(
      { test: /^eta$/i, value: eta },
      { test: /destination\s*eta/i, value: eta },
      { test: /arrival/i, value: eta },
    );
  }
  if (ref) {
    rules.push(
      { test: /^reference\s*no\.?$/i, value: ref },
      { test: /^booking\s*ref/i, value: ref },
      { test: /^mbl\s*no\.?$/i, value: ref },
      { test: /mbl\s*\/?\s*mawb/i, value: ref },
    );
  }
  if (hbl || entityBound) {
    rules.push(
      { test: /^hbl\s*no\.?$/i, value: hbl || '' },
      { test: /hbl\s*\/?\s*hawb/i, value: hbl || hawb || '' },
      { test: /^hawb\s*no\.?$/i, value: hawb || '' },
    );
  }
  if (mawb || entityBound) {
    rules.push(
      { test: /^mawb\s*no\.?$/i, value: mawb || '' },
      { test: /mbl\s*\/?\s*mawb/i, value: ref || mawb || '' },
    );
  }
  if (shipper || entityBound) {
    rules.push({ test: /^shipper$/i, value: shipper || '' });
  }
  if (consignee || entityBound) {
    rules.push({ test: /^consignee$/i, value: consignee || '' });
  }
  if (currency) {
    rules.push({ test: /^currency$/i, value: currency });
  }
  return rules;
}

function isEntityBound(data: InvoiceFormatPdfData): boolean {
  if (data.entityBound) return true;
  return Boolean(
    data.invoiceNumber ||
      data.quotationNumber ||
      data.jobNumber ||
      data.shipmentNumber ||
      data.billToName ||
      data.invoiceDate ||
      data.dueDate ||
      data.validUntil ||
      data.etd ||
      data.eta ||
      data.lines?.length ||
      data.total ||
      data.subtotal,
  );
}

/** Overlay live entity fields onto a permanent JSON layout demo payload. */
export function mergeInvoiceFormatDemo(
  layout: InvoiceFormatUiLayout,
  data: InvoiceFormatPdfData = {},
): InvoiceFormatUiLayout {
  const demo: InvoiceFormatUiDemo = { ...layout.demo };
  const entityBound = isEntityBound(data);
  const metaRules = buildMetaRules(data, entityBound);
  const pick = (raw: string | undefined) => reportFieldOrNa(raw, entityBound);

  const docNo = pick(data.invoiceNumber);
  const quoteNo = pick(data.quotationNumber);
  const jobNo = pick(data.jobNumber);
  const shipNo = pick(data.shipmentNumber);
  const invDate = pick(formatReportLayoutDate(data.invoiceDate));
  const due = pick(formatReportLayoutDate(data.dueDate || data.validUntil));
  const billToName = pick(data.billToName);
  const billToAddress = pick(data.billToAddress);
  const currency = pick(data.currencyCode);
  const subtotal = pick(data.subtotal);
  const tax = pick(data.tax);
  const total = pick(data.total);

  if (entityBound || docNo) {
    if (docNo) demo.invoiceNo = docNo;
    else if (entityBound) demo.invoiceNo = REPORT_FIELD_NA;
  }
  if (quoteNo) demo.quotationNo = quoteNo;
  else if (entityBound && demo.quotationNo) demo.quotationNo = REPORT_FIELD_NA;

  if (jobNo) demo.jobNo = jobNo;
  else if (entityBound) demo.jobNo = REPORT_FIELD_NA;

  if (shipNo) demo.shipmentNo = shipNo;
  else if (entityBound && demo.shipmentNo) demo.shipmentNo = REPORT_FIELD_NA;

  if (invDate) demo.invoiceDate = invDate;
  else if (entityBound) demo.invoiceDate = REPORT_FIELD_NA;

  if (due) demo.dueDate = due;
  else if (entityBound) demo.dueDate = REPORT_FIELD_NA;

  if (entityBound) {
    const ref = data.referenceNo?.trim();
    const datePart = invDate && invDate !== REPORT_FIELD_NA ? invDate : undefined;
    if (ref && datePart) demo.referenceNoDate = `${ref} / ${datePart}`;
    else if (ref) demo.referenceNoDate = ref;
    else if (datePart) demo.referenceNoDate = datePart;
    else demo.referenceNoDate = REPORT_FIELD_NA;
  }

  // Shipment / route fields from live details (not only parsed from billToAddress).
  const fieldExtras: Array<{ test: RegExp; value: string }> = [];
  const pol = pick(data.pol);
  const pod = pick(data.pod);
  const commodity = pick(data.commodity);
  const vessel = pick(data.vesselFlight);
  const incoterm = pick(data.incoterm);
  const onboard = pick(formatReportLayoutDate(data.etd));
  if (pol) {
    fieldExtras.push(
      { test: /^pol$|port of loading|place of receipt|origin/i, value: pol },
    );
  }
  if (pod) {
    fieldExtras.push(
      { test: /^pod$|port of discharge|place of delivery|destination/i, value: pod },
    );
  }
  if (commodity) {
    fieldExtras.push({ test: /commodity|goods|cargo|description of goods/i, value: commodity });
  }
  if (vessel) {
    fieldExtras.push({ test: /vessel|flight|voyage/i, value: vessel });
  }
  if (incoterm) {
    fieldExtras.push(
      { test: /incoterm|terms of shipment|^freight$|payable at/i, value: incoterm },
    );
  }
  if (onboard && onboard !== REPORT_FIELD_NA) {
    fieldExtras.push({ test: /onboard\s*date/i, value: onboard });
  }

  demo.metaRows = applyBlankToKnownRows(overlayKvRows(demo.metaRows, metaRules), entityBound);
  demo.referenceRows = applyBlankToKnownRows(
    overlayKvRows(demo.referenceRows, metaRules),
    entityBound,
  );
  demo.ksaMetaRows = applyBlankToKnownRows(overlayKvRows(demo.ksaMetaRows, metaRules), entityBound);
  demo.fieldGrid = applyBlankToKnownRows(
    overlayKvRows(overlayKvRows(demo.fieldGrid, metaRules), fieldExtras),
    entityBound,
  );
  demo.partyRight = applyBlankToKnownRows(overlayKvRows(demo.partyRight, metaRules), entityBound);
  demo.metaMid = applyBlankToKnownRows(overlayKvRows(demo.metaMid, metaRules), entityBound);
  demo.metaRight = applyBlankToKnownRows(overlayKvRows(demo.metaRight, metaRules), entityBound);

  const naLines = [REPORT_FIELD_NA];
  const shipperLines =
    data.shipperLines?.filter((l) => l.trim()).length
      ? data.shipperLines.filter((l) => l.trim())
      : entityBound
        ? naLines
        : undefined;
  const consigneeLines =
    data.consigneeLines?.filter((l) => l.trim()).length
      ? data.consigneeLines.filter((l) => l.trim())
      : billToName && billToName !== REPORT_FIELD_NA
        ? [billToName, ...(billToAddress && billToAddress !== REPORT_FIELD_NA ? [billToAddress] : [])]
        : entityBound
          ? naLines
          : undefined;
  const notifyLines =
    data.notifyLines?.filter((l) => l.trim()).length
      ? data.notifyLines.filter((l) => l.trim())
      : entityBound
        ? naLines
        : undefined;

  const applyPartyBlock = (
    block: { title: string; lines: string[] } | undefined,
    lines: string[] | undefined,
  ) => {
    if (!block || !lines) return block;
    return { ...block, lines };
  };

  if (demo.partyLeft) {
    const t = demo.partyLeft.title || '';
    if (/shipper|from|exporter|exporterer/i.test(t)) {
      demo.partyLeft = applyPartyBlock(demo.partyLeft, shipperLines) ?? demo.partyLeft;
    } else if (/consignee|customer|bill|to\b/i.test(t)) {
      demo.partyLeft = applyPartyBlock(demo.partyLeft, consigneeLines) ?? demo.partyLeft;
    } else if (entityBound) {
      demo.partyLeft = { ...demo.partyLeft, lines: naLines };
    }
  }
  if (demo.partyMid) {
    const t = demo.partyMid.title || '';
    if (/consignee|customer|bill|to\b/i.test(t)) {
      demo.partyMid = applyPartyBlock(demo.partyMid, consigneeLines) ?? demo.partyMid;
    } else if (/shipper|from/i.test(t)) {
      demo.partyMid = applyPartyBlock(demo.partyMid, shipperLines) ?? demo.partyMid;
    } else if (/notify/i.test(t)) {
      demo.partyMid = applyPartyBlock(demo.partyMid, notifyLines) ?? demo.partyMid;
    } else if (entityBound) {
      demo.partyMid = { ...demo.partyMid, lines: naLines };
    }
  }
  if (demo.partyThird) {
    const t = demo.partyThird.title || '';
    if (/notify/i.test(t)) {
      demo.partyThird = applyPartyBlock(demo.partyThird, notifyLines) ?? demo.partyThird;
    } else if (/consignee/i.test(t)) {
      demo.partyThird = applyPartyBlock(demo.partyThird, consigneeLines) ?? demo.partyThird;
    } else if (/shipper/i.test(t)) {
      demo.partyThird = applyPartyBlock(demo.partyThird, shipperLines) ?? demo.partyThird;
    } else if (entityBound) {
      demo.partyThird = { ...demo.partyThird, lines: naLines };
    }
  }
  if (demo.partyNotify) {
    demo.partyNotify = applyPartyBlock(demo.partyNotify, notifyLines) ?? demo.partyNotify;
  }

  if (billToName) {
    demo.billToName = billToName;
  } else if (entityBound) {
    demo.billToName = REPORT_FIELD_NA;
  }

  if (data.billToPhone?.trim()) demo.billToPhone = data.billToPhone.trim();
  else if (entityBound) demo.billToPhone = '';

  if (billToAddress && billToAddress !== REPORT_FIELD_NA) {
    demo.billToAddress = billToAddress;
  } else if (entityBound) {
    demo.billToAddress = '';
  }

  // Bill-to GSTIN / credit term — live or blank; never keep Fresa GSTNO sample.
  if (data.billToGstin?.trim()) demo.billToGstin = data.billToGstin.trim();
  else if (entityBound) demo.billToGstin = '';

  if (entityBound) demo.creditTerm = '';

  // Org VAT/TIN for header — never invent from demo.
  if (data.vatNo?.trim()) demo.vatNo = data.vatNo.trim();
  else if (entityBound) demo.vatNo = '';
  if (data.tinNo?.trim()) demo.tinNo = data.tinNo.trim();
  else if (entityBound) demo.tinNo = '';

  if (data.remarks?.trim()) demo.remarks = data.remarks.trim();
  else if (entityBound) demo.remarks = '';

  if (incoterm && demo.termsOfShipment !== undefined) demo.termsOfShipment = incoterm;
  if (commodity && demo.goodsDescription !== undefined) demo.goodsDescription = commodity;

  if (currency) demo.currency = currency;
  else if (entityBound) demo.currency = '';

  if (subtotal) demo.subtotal = subtotal;
  else if (entityBound) demo.subtotal = '';

  if (tax) {
    demo.tax = tax;
    demo.taxTotal = tax;
  } else if (entityBound) {
    demo.tax = '';
    demo.taxTotal = '';
  }

  if (total && total !== REPORT_FIELD_NA) {
    const cur = data.currencyCode || (demo.currency !== REPORT_FIELD_NA ? demo.currency : '') || '';
    demo.total = cur && !total.includes(cur) ? `${cur} ${total}` : total;
    demo.invoiceTotal = demo.total;
    demo.netPayable = demo.total;
    demo.grandTotalDue = demo.total;
  } else if (entityBound) {
    demo.total = '';
    demo.invoiceTotal = '';
    demo.netPayable = '';
    demo.grandTotalDue = '';
  }

  // Amount in words — blank unless we already have a derived value; never keep Rupee sample.
  if (entityBound) {
    demo.words = '';
    demo.frenchTotalWords = '';
    demo.thankYou = demo.thankYou?.replace(/Fresa/gi, '') || '';
  }

  // Tax amount side lines — invoice tax_total only; no SGST/CGST/IGST invention.
  if (entityBound) {
    demo.taxAmountLines = tax && tax !== REPORT_FIELD_NA ? [`Tax ${tax}`] : [];
    // Drop fabricated GST summary / subtotalParts samples.
    if (demo.gstSummary?.length) {
      demo.gstSummary = tax
        ? [{ k: 'Tax', v: tax }]
        : [];
    }
    if (demo.subtotalParts?.length) {
      demo.subtotalParts = [subtotal || '', tax || '', total && total !== REPORT_FIELD_NA ? total : '']
        .filter((p) => p !== undefined) as string[];
    }
  }

  // Bank block from org accounts (or empty).
  if (entityBound) {
    demo.bankLines = buildBankLines(data);
  }

  // Container row from job containers (or empty cells).
  if (entityBound && (demo.containerRow?.length || demo.containerHeaders?.length || data.containerNo)) {
    demo.containerRow = buildContainerRow(demo.containerHeaders, data);
    if (!data.containerNo?.trim()) demo.containerNote = '';
  }

  if (data.tableHeaders?.length) {
    demo.tableHeaders = data.tableHeaders.map((h) => String(h));
  }
  if (data.tableRows?.length) {
    demo.tableRows = data.tableRows.map((row) => row.map((c) => String(c ?? '')));
  } else if (data.lines?.length) {
    const headers = demo.tableHeaders?.length
      ? demo.tableHeaders
      : ['Description', 'Qty', 'Rate', 'Amount'];
    demo.tableHeaders = headers;
    demo.tableRows = data.lines.map((line) => {
      const cells = headers.map((h) => {
        const key = h.toLowerCase();
        if (/desc|charge|particular|service|item|goods/i.test(key))
          return line.description || '';
        if (/container|seal|mark/i.test(key))
          return blank(data.containerNo) || line.description || '';
        if (/sac/i.test(key)) return line.sac || '';
        if (/sgst|cgst|igst|tax\s*%|tax\s*rate/i.test(key))
          return line.sgstAmount || line.cgstAmount || line.igstAmount || line.taxAmount || '';
        if (/pkg|pkgs|pieces|qty|quantity|unit$/i.test(key) && !/amount|rate|price/i.test(key))
          return line.qty ?? '';
        if (/weight|kgs|measurement|cbm|volume|type/i.test(key) && !/rate|price|amount/i.test(key))
          return blank(data.grossWeight) || blank(data.measurement) || '';
        if (/rate|price|amount\s*\/\s*qty/i.test(key))
          return line.rate ?? '';
        if (/amount|total|fcy|taxable/i.test(key))
          return line.amount ?? line.taxable ?? line.rate ?? '';
        if (/curr/i.test(key))
          return data.currencyCode || demo.currency || '';
        // Unmapped India tax-split columns stay empty when invoice has no split.
        return '';
      });
      return cells;
    });
  } else if (entityBound && demo.tableRows?.length) {
    // Clear demo charge rows when the live record has no lines.
    const headers = demo.tableHeaders?.length
      ? demo.tableHeaders
      : ['Description', 'Qty', 'Rate', 'Amount'];
    demo.tableHeaders = headers;
    demo.tableRows = [headers.map(() => '')];
  }

  const scrub = (s?: string) =>
    s ? s.replace(/Fresa/gi, 'KingFisher').replace(/FRESA/g, 'KingFisher') : s;
  demo.billToName = scrub(demo.billToName);
  demo.billToAddress = scrub(demo.billToAddress);
  demo.partyLeft = demo.partyLeft
    ? { ...demo.partyLeft, lines: demo.partyLeft.lines.map((l) => scrub(l) || l) }
    : demo.partyLeft;
  demo.partyMid = demo.partyMid
    ? { ...demo.partyMid, lines: demo.partyMid.lines.map((l) => scrub(l) || l) }
    : demo.partyMid;
  demo.fieldGrid = demo.fieldGrid?.map((f) => ({ ...f, v: scrub(f.v) || f.v }));
  demo.metaRows = demo.metaRows?.map((f) => ({ ...f, v: scrub(f.v) || f.v }));

  // Optional live company chrome hints (full override happens in applySharedLayoutChrome).
  const branding = { ...layout.branding };
  if (data.companyName?.trim()) branding.company = data.companyName.trim();
  if (data.companyAddress?.trim()) branding.address = data.companyAddress.trim();
  if (data.companyWeb?.trim()) branding.web = data.companyWeb.trim();
  if (data.companyPhone?.trim()) branding.phone = data.companyPhone.trim();
  if (data.companyEmail?.trim()) branding.email = data.companyEmail.trim();
  // Never keep fabricated demo email on chrome when entity-bound.
  if (entityBound && !data.companyEmail?.trim()) branding.email = data.companyEmail || '';
  if (entityBound && !data.companyPhone?.trim()) branding.phone = data.companyPhone || '';

  const result = { ...layout, demo, branding, name: scrub(layout.name) || layout.name };
  // MY REPORTS entries without a reference print live values or nothing, never the stored sample.
  return isMyReportPlain(layout.code) ? withMyReportValues(layout, result, data.myReportForms?.[0]) : result;
}
