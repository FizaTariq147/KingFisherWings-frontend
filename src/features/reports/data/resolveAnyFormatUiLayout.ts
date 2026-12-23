import type { InvoiceFormatUiLayout } from '../types/invoiceFormatUiLayout.types';
import type { ReportContext, ReportFamily } from '../types/reportCatalog.types';
import { listInvoiceFormatUiLayouts, getInvoiceFormatUiLayout } from './invoiceFormatUiLayouts';
import { listAccountsFormatUiLayouts, getAccountsFormatUiLayout } from './accountsFormatUiLayouts';
import { listWmsFormatUiLayouts, getWmsFormatUiLayout } from './wmsFormatUiLayouts';
import {
  listArrivalNoticeFormatUiLayouts,
  getArrivalNoticeFormatUiLayout,
} from './arrivalNoticeFormatUiLayouts';
import {
  listDeliveryOrderFormatUiLayouts,
  getDeliveryOrderFormatUiLayout,
} from './deliveryOrderFormatUiLayouts';
import { listHawbFormatUiLayouts, getHawbFormatUiLayout } from './hawbFormatUiLayouts';
import { listHblFormatUiLayouts, getHblFormatUiLayout } from './hblFormatUiLayouts';
import {
  listOtherReportsFormatUiLayouts,
  getOtherReportsFormatUiLayout,
} from './otherReportsFormatUiLayouts';
import {
  listQuotationFormatUiLayouts,
  getQuotationFormatUiLayout,
} from './quotationFormatUiLayouts';
import { listOpsListFormatUiLayouts, getOpsListFormatUiLayout } from './opsListFormatUiLayouts';
import {
  listCommercialExtraFormatUiLayouts,
  getCommercialExtraFormatUiLayout,
} from './commercialExtraFormatUiLayouts';
import {
  listSeaDocsExtraFormatUiLayouts,
  getSeaDocsExtraFormatUiLayout,
} from './seaDocsExtraFormatUiLayouts';
import {
  listLeftoverFormatUiLayouts,
  getLeftoverFormatUiLayout,
} from './leftoverFormatUiLayouts';
import { getRegistryByCode } from './fresaReportRegistry';
import { listFlowCatalogEntries } from '../flow/invoiceFlowCode';
import { reportsCatalogCodeVisible } from '../engine/invoiceV2Gate';
import { listOfficialMeasuredFaces } from '../templates/official/officialFaceRegistry';
import { shouldExposeDebitNoteReportFormatInCatalogue } from '../utils/generateDebitNoteReportFormatPdf';
import { shouldExposeProformaInvoiceReportFormatInCatalogue } from '../utils/proformaInvoiceReportFormatCatalog';
import { FRESA_INVOICE_SECTION } from '../constants/fresaInvoiceSection';
import { shouldExposeMawbDraftReportFormatInCatalogue } from '../utils/mawbDraftReportFormatCatalog';
import { shouldExposeCargoManifestReportFormatInCatalogue } from '../utils/cargoManifestReportFormatCatalog';
import { shouldExposeArrivalNoticeSeaMeasuredFaceInCatalogue } from '../utils/arrivalNoticeSeaMeasuredDuplicateCatalog';
import { shouldExposeDeliveryOrderMeasuredFaceInCatalogue } from '../utils/deliveryOrderMeasuredDuplicateCatalog';
import { shouldExposeHblMeasuredFaceInCatalogue } from '../utils/hblMeasuredDuplicateCatalog';
import { shouldExposeSeaDocsExtraFaceInCatalogue } from '../utils/seaDocsExtraDuplicateCatalog';
import { shouldExposeWmsAsnFaceInCatalogue } from '../utils/wmsAsnDuplicateCatalog';
import { shouldExposeInvoiceFormatInCatalogue } from '../utils/invoiceDuplicateCatalog';
import { shouldExposeJobHouseRecordListFaceInCatalogue } from '../utils/jobHouseRecordListDuplicateCatalog';
import type { OfficialFaceFamily } from '../templates/official/officialFace.types';

function reportFamilyFromMeasured(family: OfficialFaceFamily): ReportFamily {
  switch (family) {
    case 'hbl':
    case 'arrival_notice':
    case 'delivery_order':
      return 'sea_docs';
    case 'mawb':
      return 'air_docs';
    case 'invoice':
      return 'commercial';
    case 'accounts':
      return 'finance';
    case 'quotation':
      return 'quotation';
    case 'wms_asn':
      return 'wms';
    case 'my_reports':
      return 'ops_list';
    default:
      return 'other';
  }
}

function contextsFromMeasured(family: OfficialFaceFamily): ReportContext[] {
  switch (family) {
    case 'invoice':
      return ['invoice'];
    case 'quotation':
      return ['quotation'];
    case 'accounts':
      return ['gl'];
    case 'wms_asn':
      return ['wms'];
    case 'my_reports':
      return ['list', 'job'];
    default:
      return ['job'];
  }
}

export type RegisteredFormatCatalogEntry = {
  code: string;
  name: string;
  family: ReportFamily;
  contexts: ReportContext[];
  kind: string;
};

function familyFromCode(code: string, fallback: ReportFamily): ReportFamily {
  const reg = getRegistryByCode(code);
  if (reg?.family) return reg.family;
  return fallback;
}

function contextsFromCode(code: string, fallback: ReportContext[]): ReportContext[] {
  const reg = getRegistryByCode(code);
  if (reg?.contexts?.length) return reg.contexts as ReportContext[];
  return fallback;
}

function fromLayouts(
  layouts: InvoiceFormatUiLayout[],
  family: ReportFamily,
  contexts: ReportContext[],
  kindPrefix: string,
): RegisteredFormatCatalogEntry[] {
  return layouts.map((row) => ({
    code: row.code,
    name: row.name,
    family: familyFromCode(row.code, family),
    contexts: contextsFromCode(row.code, contexts),
    kind: `${kindPrefix}_${row.formatNumber || row.code}`,
  }));
}

/** Every permanent JSON layout as a catalogue entry (openable PDF). */
export function listAllRegisteredFormatCatalogEntries(): RegisteredFormatCatalogEntry[] {
  return collectRegisteredFormatCatalogEntries().filter((row) =>
    shouldExposeInvoiceFormatInCatalogue(row.code),
  );
}

/** One entry by code, including codes that are not listed twice, so existing links keep opening. */
export function findRegisteredFormatCatalogEntry(
  code: string,
): RegisteredFormatCatalogEntry | undefined {
  const needle = code.trim().toUpperCase();
  return collectRegisteredFormatCatalogEntries().find((row) => row.code.toUpperCase() === needle);
}

function collectRegisteredFormatCatalogEntries(): RegisteredFormatCatalogEntry[] {
  const rows: RegisteredFormatCatalogEntry[] = [
    ...listFlowCatalogEntries(),
    ...fromLayouts(listInvoiceFormatUiLayouts(), 'commercial', ['invoice'], 'invoice'),
    ...fromLayouts(listAccountsFormatUiLayouts(), 'finance', ['gl'], 'accounts'),
    ...fromLayouts(
      listWmsFormatUiLayouts().filter((row) => shouldExposeWmsAsnFaceInCatalogue(row.code)),
      'wms',
      ['wms'],
      'wms',
    ),
    ...fromLayouts(
      listArrivalNoticeFormatUiLayouts().filter((row) =>
        shouldExposeArrivalNoticeSeaMeasuredFaceInCatalogue(row.code),
      ),
      'sea_docs',
      ['job'],
      'arrival',
    ),
    ...fromLayouts(
      listDeliveryOrderFormatUiLayouts().filter((row) =>
        shouldExposeDeliveryOrderMeasuredFaceInCatalogue(row.code),
      ),
      'sea_docs',
      ['job'],
      'delivery',
    ),
    ...fromLayouts(listHawbFormatUiLayouts(), 'air_docs', ['job'], 'hawb'),
    ...fromLayouts(
      listHblFormatUiLayouts().filter((row) => shouldExposeHblMeasuredFaceInCatalogue(row.code)),
      'sea_docs',
      ['job'],
      'hbl',
    ),
    ...fromLayouts(
      listOtherReportsFormatUiLayouts().filter(
        (row) =>
          shouldExposeMawbDraftReportFormatInCatalogue(row.code) &&
          shouldExposeCargoManifestReportFormatInCatalogue(row.code) &&
          shouldExposeJobHouseRecordListFaceInCatalogue(row.code),
      ),
      'other',
      ['job'],
      'other',
    ),
    ...fromLayouts(listQuotationFormatUiLayouts(), 'quotation', ['quotation'], 'quotation'),
    ...fromLayouts(listOpsListFormatUiLayouts(), 'ops_list', ['list', 'job'], 'ops'),
    ...fromLayouts(
      listCommercialExtraFormatUiLayouts().filter(
        (row) =>
          shouldExposeDebitNoteReportFormatInCatalogue(row.code) &&
          shouldExposeProformaInvoiceReportFormatInCatalogue(row.code),
      ),
      'commercial',
      ['invoice'],
      'commercial',
    ),
    ...fromLayouts(
      listSeaDocsExtraFormatUiLayouts().filter(
        (row) =>
          shouldExposeMawbDraftReportFormatInCatalogue(row.code) &&
          shouldExposeCargoManifestReportFormatInCatalogue(row.code) &&
          shouldExposeSeaDocsExtraFaceInCatalogue(row.code),
      ),
      'sea_docs',
      ['job'],
      'sea_air',
    ),
    ...listLeftoverFormatUiLayouts().map((row) => {
      const isHbl = /^HBL/i.test(row.name) || /HBL/i.test(row.code);
      const family = familyFromCode(row.code, isHbl ? 'sea_docs' : 'commercial');
      const contexts = contextsFromCode(row.code, isHbl ? ['job'] : ['invoice']);
      return {
        code: row.code,
        name: row.name,
        family,
        contexts,
        kind: `leftover_${row.formatNumber || row.code}`,
      };
    }),
  ];

  const byCode = new Map<string, RegisteredFormatCatalogEntry>();
  for (const row of rows) {
    const key = row.code.toUpperCase();
    if (!byCode.has(key)) byCode.set(key, row);
  }

  // Measured Fresa faces that have no JSON shell still belong on the dashboard.
  for (const face of listOfficialMeasuredFaces()) {
    if (!shouldExposeProformaInvoiceReportFormatInCatalogue(face.code)) continue;
    if (!shouldExposeDebitNoteReportFormatInCatalogue(face.code)) continue;
    if (!shouldExposeMawbDraftReportFormatInCatalogue(face.code)) continue;
    if (!shouldExposeCargoManifestReportFormatInCatalogue(face.code)) continue;
    if (!shouldExposeArrivalNoticeSeaMeasuredFaceInCatalogue(face.code)) continue;
    if (!shouldExposeDeliveryOrderMeasuredFaceInCatalogue(face.code)) continue;
    if (!shouldExposeHblMeasuredFaceInCatalogue(face.code)) continue;
    if (!shouldExposeWmsAsnFaceInCatalogue(face.code)) continue;
    if (!shouldExposeJobHouseRecordListFaceInCatalogue(face.code)) continue;
    const key = face.code.toUpperCase();
    if (byCode.has(key)) continue;
    const family = reportFamilyFromMeasured(face.family);
    byCode.set(key, {
      code: face.code,
      name: face.name || face.code,
      family: familyFromCode(face.code, family),
      contexts: contextsFromCode(face.code, contextsFromMeasured(face.family)),
      kind: `measured_${face.family}`,
    });
  }

  // Official Invoice Formats rows that have a pinned sample but no JSON shell.
  for (const row of FRESA_INVOICE_SECTION) {
    const key = row.code.toUpperCase();
    if (byCode.has(key)) continue;
    const reg = getRegistryByCode(row.code);
    byCode.set(key, {
      code: row.code,
      name: row.name,
      family: reg?.family || 'commercial',
      contexts: (reg?.contexts as ReportContext[] | undefined) || ['invoice'],
      kind: 'fresa_invoice_section',
    });
  }

  // Official Invoice Formats rows stay openable from an invoice, including
  // Outstanding Letter Format-5 whose registry contexts are gl/list.
  for (const row of FRESA_INVOICE_SECTION) {
    const existing = byCode.get(row.code.toUpperCase());
    if (!existing) continue;
    if (!existing.contexts.includes('invoice')) {
      existing.contexts = [...existing.contexts, 'invoice'];
    }
    existing.name = row.name;
  }

  const flowFirst = listFlowCatalogEntries().map((entry) => entry.code.toUpperCase());
  const pinFirst = [
    'HBL_KINGFISHER_WINGS',
    'HBL_KINGFISHER_WINGS_DRAFT_1_1',
    'HBL_CMA_CGM_SHIPPING_INSTRUCTIONS',
    'HBL_SEA_WAYBILL',
    'HAWB_KINGFISHER_WINGS',
  ];
  return [...byCode.values()].filter((row) => reportsCatalogCodeVisible({ code: row.code })).sort((a, b) => {
    const ap = pinFirst.indexOf(a.code.toUpperCase());
    const bp = pinFirst.indexOf(b.code.toUpperCase());
    if (ap >= 0 || bp >= 0) {
      if (ap < 0) return 1;
      if (bp < 0) return -1;
      return ap - bp;
    }
    const ai = flowFirst.indexOf(a.code.toUpperCase());
    const bi = flowFirst.indexOf(b.code.toUpperCase());
    if (ai >= 0 || bi >= 0) {
      if (ai < 0) return 1;
      if (bi < 0) return -1;
      return ai - bi;
    }
    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  });
}

/** Resolve a permanent JSON layout for any FRESA catalog / registry report code. */
export function resolveAnyFormatUiLayout(code: string): InvoiceFormatUiLayout | undefined {
  const needle = code.trim();
  if (!needle) return undefined;
  return (
    getInvoiceFormatUiLayout(needle) ??
    getAccountsFormatUiLayout(needle) ??
    getWmsFormatUiLayout(needle) ??
    getArrivalNoticeFormatUiLayout(needle) ??
    getDeliveryOrderFormatUiLayout(needle) ??
    getHawbFormatUiLayout(needle) ??
    getHblFormatUiLayout(needle) ??
    getOtherReportsFormatUiLayout(needle) ??
    getQuotationFormatUiLayout(needle) ??
    getOpsListFormatUiLayout(needle) ??
    getCommercialExtraFormatUiLayout(needle) ??
    getSeaDocsExtraFormatUiLayout(needle) ??
    getLeftoverFormatUiLayout(needle)
  );
}

export function hasAnyFormatUiLayout(code: string): boolean {
  return Boolean(resolveAnyFormatUiLayout(code));
}
