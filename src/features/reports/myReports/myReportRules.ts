/** Which records each MY REPORTS list holds. Layouts are in myReportLists.json. */
import { chargeCount, isExport, isImport, jobType, type FactKey, type Rec, type Value } from './myReportFacts';

export type Fact = (k: FactKey) => Value;
export type Extra = 'delivery' | 'milestones' | 'documents' | 'charges' | 'containers' | 'invoices' | 'purchases';
export type Rule = {
  from: 'shipment' | 'job' | 'container' | 'receipt' | 'invoice' | 'quotation' | 'request' | 'summary' | 'lost';
  /** Date that the From and To dates apply to. */
  day: FactKey;
  /** Asked of the job service, so only those jobs are read. */
  status?: string;
  /** Records worth reading further for; runs before `read` is loaded. */
  first?: (f: Fact, r: Rec) => boolean;
  read?: Extra[];
  /** Facts the rule depends on: when the API sends none of them the list is refused, not printed wrong. */
  needs?: Array<[FactKey, string]>;
  keep?: (f: Fact, r: Rec, today: string) => boolean;
  /** How the rule follows the available data where the reference names something the API does not record. */
  note?: string;
};

const none = (v: Value) => v == null || v === '' || v === false;
const past = (v: Value, today: string) => typeof v === 'string' && v <= today;
const collect = (f: Fact) => /COLLECT/.test(String(f('freightPay') ?? ''));
const prepaid = (f: Fact) => /PREPAID/.test(String(f('freightPay') ?? ''));
const arrived = (f: Fact, today: string) => !none(f('ata')) || past(f('eta'), today);
const issued = (f: Fact) => !none(f('doNo')) || !none(f('doDate')) || /ISSUED|DELIVERED/.test(String(f('doStatus') ?? ''));
const handedOver = (f: Fact) => !none(f('delivered')) || f('doStatus') === 'DELIVERED' || /^(DELIVERED|COMPLETED|CLOSED)$/.test(String(f('state') ?? ''));
const DO: Array<[FactKey, string]> = [['doStatus', 'delivery order status']];
const lcl = (r: Rec) => /LCL|FCL|CONSOL|NVOCC/.test(jobType(r));
const open = (f: Fact) => !/CLOSED|CANCELLED|COMPLETED/.test(String(f('state') ?? ''));

const noInvoice: Rule = { from: 'shipment', day: 'shipmentDate', read: ['invoices'], needs: [['hasInvoice', 'invoice flag of the job']], keep: (f) => none(f('jobLink')) || none(f('hasInvoice')) };
const noPurchase: Rule = { from: 'shipment', day: 'shipmentDate', first: (f) => none(f('jobLink')) || none(f('hasPurchase')), read: ['purchases', 'charges'], needs: [['hasPurchase', 'purchase invoice flag of the job']], keep: (_f, r) => (chargeCount(r, true) ?? 1) > 0, note: 'Amounts are the cost charges of the shipment. Shipments without a cost charge have nothing to be invoiced and are left out.' };

const RULES: Record<string, Rule> = {
  ACTIVITY_COMPLETED_JOBS_LIST: { from: 'job', status: 'COMPLETED', day: 'jobDate', keep: (f) => f('state') === 'COMPLETED' },
  AGENT_NOMINATION_SHIPMENTS_LIST: { from: 'shipment', day: 'shipmentDate', keep: (f) => !none(f('hasAgent')), note: 'The API has no nomination field: shipments that name a delivery agent.' },
  BILL_OF_LADING_IS_NOT_ISSUED_LIST: { from: 'shipment', day: 'shipmentDate', needs: [['blStatus', 'BL status']], keep: (f, r) => isExport(r) && !/^(ORIGINAL|SURRENDERED|TELEX RELEASE|SEAWAY)$/.test(String(f('blStatus') ?? '')) },
  CANCELLED_JOB_LIST: { from: 'job', status: 'CANCELLED', day: 'jobDate', keep: (f) => f('state') === 'CANCELLED' },
  CARGO_ARRIVAL_NOTICE_SENT_SHIPMENTS_LIST: { from: 'shipment', day: 'eta', first: (f, r) => isImport(r) && !none(f('jobLink')), read: ['milestones', 'documents'], needs: [['canDate', 'arrival notices of the job']], keep: (f) => !none(f('canDate')), note: 'Can Date is the day the arrival notice was sent, else the day it was generated.' },
  CASH_COLLECTION_REPORT_LIST: { from: 'receipt', day: 'voucherDate', keep: (f) => f('book') === 'CASH' },
  CHEQUE_COLLECTION_REPORT_LIST: { from: 'receipt', day: 'voucherDate', keep: (f) => /CHEQUE|PDC/.test(String(f('book') ?? '')) },
  CLIENT_LOST_REPORT_FOR_LAST_N_DAYS_LIST: { from: 'lost', day: 'shipmentDate', note: 'Clients with no shipment since From Date; without a From Date, for 90 days. The line shows their last shipment.' },
  CLOSED_JOB_LIST: { from: 'job', status: 'CLOSED', day: 'jobDate', keep: (f) => f('state') === 'CLOSED' },
  COLLECT_SHIPMENT_WITH_NO_COLLECT_CHARGES_LIST: { from: 'shipment', day: 'shipmentDate', first: collect, read: ['charges'], needs: [['freightPay', 'freight payment type']], keep: (_f, r) => chargeCount(r, false) === 0, note: 'Charges are not marked prepaid or collect: collect shipments with no sale charge.' },
  CONTAINER_LIST_BASED_ON_CARGO_UNPACK_DATE_LIST: { from: 'container', day: 'unpackDate', first: (_f, r) => isImport(r), read: ['milestones'], needs: [['unpackDate', 'cargo unpack date']], keep: (f) => !none(f('unpackDate')) },
  CONTAINER_SUMMARY_BASED_ON_CARRIER_LIST: { from: 'container', day: 'jobDate', keep: (f) => !none(f('containerNo')) },
  CREATED_INVOICE_LIST: { from: 'invoice', day: 'voucherDate', keep: (f) => f('status') !== 'CANCELLED' },
  CREATED_QUOTATIONS_LIST: { from: 'quotation', day: 'quoteDate' },
  DAILY_STATUS_REPORT_FORMAT_1_DSR_LIST: { from: 'shipment', day: 'shipmentDate', first: (_f, r) => isExport(r), read: ['milestones', 'documents', 'containers', 'invoices'] },
  DO_ISSUED_SHIPMENT_LIST: { from: 'shipment', day: 'doDate', first: (_f, r) => isImport(r), read: ['delivery'], needs: DO, keep: issued },
  EXPORT_CARGO_READY_BUT_NOT_STUFFED_LIST: { from: 'shipment', day: 'etd', first: (f, r) => isExport(r) && lcl(r) && none(f('atd')) && !none(f('jobLink')) && Number(f('weight') ?? 0) > 0, read: ['milestones'], needs: [['loadedDate', 'stuffing date']], keep: (f) => none(f('loadedDate')), note: 'Ready cargo is a booking with its weight entered and no departure.' },
  EXPORT_SHIPMENTS_DEPARTED_BUT_NOT_CONFIRMED_ON_BOARD_LIST: { from: 'shipment', day: 'etd', needs: [['onboard', 'on board date']], keep: (f, r, t) => isExport(r) && (!none(f('atd')) || past(f('etd'), t)) && none(f('onboard')) },
  JOB_ATA_IS_UPDATED_AND_CARGO_UNPACK_DATE_IS_NOT_ENTERED_LIST: { from: 'job', day: 'ata', first: (f, r) => isImport(r) && lcl(r) && !none(f('ata')), read: ['milestones'], needs: [['ata', 'ATA']], keep: (f) => none(f('unpackDate')) },
  JOB_ATA_NOT_UPDATED_LIST: { from: 'job', day: 'eta', needs: [['ata', 'ATA']], keep: (f, r, t) => isImport(r) && open(f) && past(f('eta'), t) && none(f('ata')) },
  JOB_ATA_UPDATED_ARRIVAL_NOTICE_NOT_SENT_LIST: { from: 'shipment', day: 'eta', first: (f, r) => isImport(r) && !none(f('ata')) && !none(f('jobLink')), read: ['milestones', 'documents'], needs: [['ata', 'ATA']], keep: (f) => none(f('canDate')) },
  JOB_LIST_SUMMARY: { from: 'summary', day: 'jobDate' },
  JOB_NOT_CLOSED_LIST: { from: 'job', day: 'jobDate', keep: (f) => !/CLOSED|CANCELLED/.test(String(f('state') ?? '')) },
  MANIFEST_NOT_SENT_TO_AGENT: { from: 'job', day: 'eta', first: (f, r) => isImport(r) && open(f), read: ['milestones', 'documents'], needs: [['manifestSent', 'manifests of the job']], keep: (f) => none(f('manifestSent')), note: 'A manifest counts as sent once it was generated or its pre-alert was sent.' },
  MRN_NUMBER_NOT_ENTERED_JOB_LIST_DUBAI: { from: 'job', day: 'jobDate', needs: [['mrn', 'customs entry number']], keep: (f) => open(f) && none(f('mrn')) && [f('pol'), f('pod')].some((p) => /^(AE)?(DXB|JEA|DWC|PRA)$/.test(String(p ?? ''))), note: 'The MRN is the customs entry number of the job.' },
  PAYMENT_REQUEST_LIST: { from: 'request', day: 'requestDate' },
  PENDING_JOBS_ATD_UPDATED_BUT_CONTAINER_LOADING_DATE_NOT_UPDATED_LIST: { from: 'container', day: 'atd', first: (f, r) => isExport(r) && !none(f('atd')), read: ['milestones'], needs: [['atd', 'ATD']], keep: (f) => none(f('loadedDate')) },
  PENDING_SHIPMENT_FOR_CARGO_DELIVERY_DO_ISSUED_LIST: { from: 'shipment', day: 'eta', first: (_f, r) => isImport(r), read: ['delivery'], needs: DO, keep: (f) => issued(f) && !handedOver(f) },
  PENDING_SHIPMENTS_FOR_CARGO_ARRIVAL_NOTICE_LIST: { from: 'shipment', day: 'eta', first: (f, r) => isImport(r) && !none(f('jobLink')) && !handedOver(f), read: ['milestones', 'documents'], needs: [['canDate', 'arrival notices of the job']], keep: (f) => none(f('canDate')) },
  PENDING_SHIPMENTS_FOR_CARGO_DELIVERY_LIST: { from: 'shipment', day: 'eta', first: (_f, r) => isImport(r), read: ['delivery', 'containers'], needs: DO, keep: (f, _r, t) => (arrived(f, t) || issued(f)) && !handedOver(f) },
  PENDING_SHIPMENTS_FOR_DELIVERY_ORDER_LIST: { from: 'shipment', day: 'eta', first: (_f, r) => isImport(r), read: ['delivery', 'containers'], needs: DO, keep: (f, _r, t) => arrived(f, t) && !issued(f) && !handedOver(f) },
  PENDING_SHIPMENTS_FOR_DRAFT_BL_LIST: { from: 'shipment', day: 'shipmentDate', needs: [['blStatus', 'BL status']], keep: (f, r) => isExport(r) && none(f('blStatus')) },
  PREPAID_SHIPMENT_WITH_NO_PREPAID_CHARGES_LIST: { from: 'shipment', day: 'shipmentDate', first: prepaid, read: ['charges'], needs: [['freightPay', 'freight payment type']], keep: (_f, r) => chargeCount(r, false) === 0, note: 'Charges are not marked prepaid or collect: prepaid shipments with no sale charge.' },
  SALESPERSON_NOMINATION_REPORT_LIST: { from: 'shipment', day: 'shipmentDate', keep: (f) => !none(f('hasSalesperson')), note: 'The API has no nomination field: shipments that name a salesperson.' },
  SHIPMENT_IS_NOT_LINKED_WITH_JOB_LIST: { from: 'shipment', day: 'shipmentDate', first: (f) => none(f('jobLink')), read: ['charges'] },
  SHIPMENT_STATUS_REPORT_LIST: { from: 'shipment', day: 'jobDate', first: (f) => !none(f('jobLink')), read: ['containers'] },
  SHIPMENT_WITH_NO_JOB_CS_LIST: { from: 'shipment', day: 'shipmentDate', keep: (f) => none(f('jobLink')) },
  SHIPMENTS_LIST_IMCO_LIST: { from: 'shipment', day: 'shipmentDate', needs: [['dangerous', 'dangerous goods flag']], keep: (f) => f('dangerous') === true },
  SHIPMENTS_WITH_NO_COST_CHARGES_LIST: { from: 'shipment', day: 'shipmentDate', read: ['charges'], keep: (_f, r) => chargeCount(r, true) === 0 },
  SHIPMENTS_WITH_NO_HBL_NUMBER_ENTERED_LIST: { from: 'shipment', day: 'shipmentDate', needs: [['hbl', 'HBL number']], keep: (f) => none(f('hbl')) },
  SHIPMENTS_WITH_NO_INVOICES_LIST: noInvoice,
  SHIPMENTS_WITH_NO_JOB_NUMBER_MAPPED_LIST: { from: 'shipment', day: 'shipmentDate', keep: (f) => none(f('jobLink')) },
  SHIPMENTS_WITH_NO_PURCHASE_INVOICES_LIST: noPurchase,
  SHIPMENTS_WITH_NO_SALESPERSON_ENTERED_LIST: { from: 'shipment', day: 'shipmentDate', keep: (f) => none(f('hasSalesperson')) },
  UNCOLLECTED_CARGO_FOR_AGENT_ROUTED_LIST: { from: 'shipment', day: 'eta', first: (f, r) => isImport(r) && !none(f('hasAgent')), read: ['delivery'], needs: DO, keep: (f, _r, t) => arrived(f, t) && !handedOver(f), note: 'Agent routed is a shipment that names a delivery agent.' },
};

/** Lists of the entries without a reference. Pending: neither delivered nor closed. */
export const PLAIN_LISTS: Record<'jobs' | 'pending', Rule> = {
  jobs: { from: 'job', day: 'jobDate' },
  pending: { from: 'shipment', day: 'shipmentDate', read: ['delivery'], keep: (f) => open(f) && !handedOver(f) },
};

export const listNameOf = (code: string) => code.trim().toUpperCase().replace(/_REPORT_FORM(AT)?$/, '');
export const ruleFor = (code: string): Rule | undefined => RULES[listNameOf(code)];
