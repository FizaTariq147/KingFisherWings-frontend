/** A small freight forwarder behind the list endpoints. Names and numbers are invented for the tests. */
type Row = Record<string, unknown>;
export const uuid = (kind: number, n: number) => `${String(kind).repeat(8)}-1111-4111-8111-${String(n).padStart(12, '0')}`;
export const BRANCH = uuid(9, 1);
export const OTHER_BRANCH = uuid(9, 2);
const LONG = 'Sample Global Industrial Machinery Manufacturing and Trading Company Private Limited ENDOFNAME';
const PORTS: Row[] = [['AEJEA', 'JEBEL ALI, UNITED ARAB EMIRATES'], ['PKKHI', 'KARACHI, PAKISTAN'], ['CNSHA', 'SHANGHAI, CHINA'], ['NLRTM', 'ROTTERDAM, NETHERLANDS'], ['AEDXB', 'DUBAI INTERNATIONAL AIRPORT']].map(([code, name], i) => ({ id: uuid(7, i), code, name }));
const PARTIES: Row[] = [LONG, 'Northwind Foods LLC', 'شركة الخليج للتجارة', 'Blue Dune Retail', 'Harbour Agents BV', 'Desert Star Textiles'].map((name, i) => ({ id: uuid(6, i), name, phone: `+971 4 555 010${i}`, email: `desk${i}@example.com`, vat_number: '100000000000003', addresses: [{ address_line1: `Office ${100 + i}, Sample Tower, Long Industrial Road`, address_line2: 'Business District', city: 'Sample City', country_code: 'AE', is_default: true }] }));

export type Shape = {
  type?: string; status?: string; atd?: string | null; ata?: string | null; etd?: string; eta?: string; onboard?: string | null; hbl?: string | null; bl?: string | null; dg?: boolean; agent?: boolean; sales?: boolean; pay?: string; mrn?: string | null;
  linked?: boolean; branch?: string; date?: string; client?: number; sale?: number; cost?: number; invoice?: boolean; purchase?: boolean; can?: string; manifest?: boolean; unpack?: string; stuffed?: string; doStatus?: string; delivered?: string; shipStatus?: string; boxes?: number;
};
export class FakeApi {
  shipments: Row[] = []; jobs: Row[] = []; charges = new Map<string, Row[]>(); milestones = new Map<string, Row[]>(); documents = new Map<string, Row[]>(); boxes = new Map<string, Row[]>();
  deliveries: Row[] = []; invoices: Row[] = []; purchases: Row[] = []; receipts: Row[] = []; quotations: Row[] = []; requests: Row[] = []; summary: Row[] = [];
  calls: Array<{ url: string; params?: Row }> = [];
  /** Removes a field from every shipment and job, as an API that does not send it. */
  hidden: string[] = [];
  failing?: RegExp;

  add(n: number, q: Shape = {}): void {
    const type = q.type ?? 'SEA_FCL_EXPORT';
    const out = /EXPORT/.test(type);
    const [sid, jid] = [uuid(1, n), uuid(2, n)];
    const linked = q.linked !== false;
    const common = {
      job_type: type, branch_id: q.branch ?? BRANCH, origin_port_id: uuid(7, out ? (/AIR/.test(type) ? 4 : 0) : 2), dest_port_id: uuid(7, out ? 1 : 0), pieces: 10 + n, gross_weight: 1500.5 + n, volume_cbm: 12.345,
      etd: q.etd ?? '2026-11-10', eta: q.eta ?? '2026-11-25', atd: q.atd ?? null, ata: q.ata ?? null, vessel_name: 'MV SAMPLE STAR', voyage_number: '987W', commodity: 'SPARE PARTS\nFOR MACHINES', incoterms: 'FOB', is_dg: q.dg ?? false,
    };
    this.shipments.push({
      id: sid, shipment_number: `SHP/26/${String(n).padStart(5, '0')}`, status: q.shipStatus ?? 'CONFIRMED', shipment_date: q.date ?? '2026-11-05', created_at: '2026-11-04T08:00:00Z', customer_id: uuid(6, q.client ?? n % 4), shipper_id: uuid(6, 1), consignee_id: uuid(6, 2), notify_party_id: uuid(6, 3),
      delivery_agent_id: q.agent ? uuid(6, 4) : null, salesperson_id: q.sales === false ? null : uuid(5, 1), salesperson: q.sales === false ? null : { first_name: 'Amna', last_name: 'Khan' }, onboard_date: q.onboard ?? null, hbl_number: q.hbl === undefined ? `HBL${n}` : q.hbl, bl_status: q.bl === undefined ? 'DRAFT' : q.bl,
      freight_payment_type: q.pay ?? 'PREPAID', job_id: linked ? jid : null, created_by: { email: 'ops@example.com' }, is_cross_trade: false, carrier_name: 'SAMPLE LINE', ...common,
    });
    const line = { description: 'OCEAN FREIGHT', quantity: 2, currency_code: 'USD', exchange_rate: 3.6725 };
    this.charges.set(sid, [...Array.from({ length: q.sale ?? 1 }, () => ({ ...line, unit_price: 1000, is_cost: false })), ...Array.from({ length: q.cost ?? 1 }, () => ({ ...line, unit_price: 800, is_cost: true }))]);
    if (!linked) return;
    this.jobs.push({
      id: jid, job_number: `JOB/${out ? 'FE' : 'FI'}/11/26/${String(n).padStart(5, '0')}`, status: q.status ?? 'OPEN', job_date: q.date ?? '2026-11-06', shipment_id: sid, client_id: uuid(6, q.client ?? n % 4), salesperson_id: q.sales === false ? null : uuid(5, 1), salesperson_name: q.sales === false ? null : 'Amna Khan',
      has_sale_invoice: Boolean(q.invoice), has_purchase_invoice: Boolean(q.purchase), closed_at: q.status === 'CLOSED' ? '2026-12-01T00:00:00Z' : null, ...common, sea_fcl_details: { mbl_number: `MBL${n}`, customs_entry_number: q.mrn ?? null, shipping_line_name: 'SAMPLE LINE' },
    });
    const steps: Row[] = [{ milestone_key: 'BOOKING_CONFIRMED', is_completed: true, actual_date: '2026-11-05' }];
    if (q.can) steps.push({ milestone_key: 'CAN_SENT', actual_date: q.can, is_completed: true });
    if (q.unpack) steps.push({ milestone_key: 'CFS_DEVANNING_COMPLETED', actual_date: q.unpack, is_completed: true });
    if (q.stuffed) steps.push({ milestone_key: 'CFS_STUFFING_COMPLETED', actual_date: q.stuffed, is_completed: true });
    this.milestones.set(jid, steps);
    this.documents.set(jid, q.manifest ? [{ document_type: 'CARGO_MANIFEST', status: 'READY', created_at: '2026-11-11T00:00:00Z' }] : []);
    this.boxes.set(jid, Array.from({ length: q.boxes ?? 1 }, (_, i) => ({ id: `${jid}-${i}`, container_kind: 'ACTUAL', container_number: `TCNU${String(n).padStart(4, '0')}${String(i).padStart(3, '0')}`, gross_weight: 9000 + i, cbm: 20.5, container_type_id: uuid(8, 1), gate_in_at: '2026-11-08T10:00:00Z' })));
    if (q.doStatus || !out) this.deliveries.push({ job_id: jid, do_status: q.doStatus ?? null, do_number: q.doStatus ? `DO${n}` : null, do_date: q.doStatus ? '2026-11-27' : null, cargo_delivered_date: q.delivered ?? null });
    if (q.invoice) this.invoices.push({ id: uuid(3, n), job_id: jid, invoice_number: `INV/26/${n}`, invoice_type: 'INVOICE', status: 'POSTED', invoice_date: q.date ?? '2026-11-12', posted_at: '2026-11-13T00:00:00Z', total_amount: 1000 + n, exchange_rate: 3.6725, currency_code: 'USD', created_by: { email: 'accounts@example.com' } });
    if (q.purchase) this.purchases.push({ id: uuid(4, n), job_id: jid, invoice_number: `PI/26/${n}`, status: 'POSTED' });
  }

  get = async (url: string, cfg?: { params?: Row }): Promise<{ data: unknown }> => {
    const p = cfg?.params ?? {};
    this.calls.push({ url, params: p });
    if (this.failing?.test(url)) throw Object.assign(new Error('Request failed with status code 403'), { response: { data: { message: 'Forbidden resource' } } });
    const strip = (r: Row): Row => Object.fromEntries(Object.entries(r).filter(([k]) => !this.hidden.includes(k)).map(([k, v]) => [k, v && typeof v === 'object' && !Array.isArray(v) ? strip(v as Row) : v]));
    const page = (rows: Row[]) => {
      const [n, limit] = [Number(p.page ?? 1), Number(p.limit ?? 20)];
      return { data: { data: rows.slice((n - 1) * limit, n * limit).map(strip), meta: { page: n, limit, total: rows.length, totalPages: Math.max(1, Math.ceil(rows.length / limit)) } } };
    };
    const within = (k: string) => (r: Row) => (!p.from_date || String(r[k]) >= String(p.from_date)) && (!p.to_date || String(r[k]) <= String(p.to_date));
    const one = (map: Map<string, Row[]>) => ({ data: { data: map.get(url.split('/')[2]!) ?? [] } });
    if (url === '/shipments') return page(this.shipments.filter((s) => !p.customer_id || s.customer_id === p.customer_id));
    if (/^\/jobs\/[^/]+\/shipments$/.test(url)) return { data: { data: this.shipments.filter((s) => s.job_id === url.split('/')[2]).map((s) => ({ id: s.id, shipment_number: s.shipment_number, status: s.status })) } };
    if (url === '/jobs') return page(this.jobs.filter((j) => (!p.branch_id || j.branch_id === p.branch_id) && (!p.status || j.status === p.status)));
    if (url === '/operations/import-cargo-delivery') return page(this.deliveries);
    if (url === '/operations/job-list-summary') return page(this.summary.filter(within('job_date')));
    if (url === '/invoices') return page(this.invoices.filter(within('invoice_date')));
    if (/purchase/.test(url)) return page(this.purchases);
    if (url === '/quotations') return page(this.quotations.filter(within('quotation_date')));
    if (/payment-requests/.test(url)) return page(this.requests);
    if (/payments$/.test(url)) return { data: { data: this.receipts.filter(within('payment_date')).map(strip) } };
    if (/charges$/.test(url)) return one(this.charges);
    if (/milestones$/.test(url)) return one(this.milestones);
    if (/documents$/.test(url)) return one(this.documents);
    if (/containers$/.test(url)) return one(this.boxes);
    const single = [...this.shipments, ...this.jobs].find((r) => r.id === url.split('/')[2]);
    if (single) return { data: { data: strip(single) } };
    throw new Error(`Unexpected request ${url}`);
  };

  master = {
    list: async (path: string) => ({ items: /ports/.test(path) ? PORTS : /container-types/.test(path) ? [{ id: uuid(8, 1), code: '40HC', teu: 2 }] : [], meta: { page: 1, limit: 100, total: 1, totalPages: 1 } }),
    getById: async (path: string, id: string) => (/ports/.test(path) ? PORTS.find((q) => q.id === id) : undefined),
  };
  party = { list: async () => ({ parties: PARTIES, meta: { totalPages: 1 } }), getById: async (id: string) => PARTIES.find((q) => q.id === id) };
}

/** One shipment for every situation the lists look for. The number is the shipment's. */
export function sampleApi(): FakeApi {
  const a = new FakeApi();
  a.add(1, { status: 'COMPLETED', bl: 'ORIGINAL', atd: '2026-11-10', onboard: '2026-11-10', manifest: true, stuffed: '2026-11-08', invoice: true, purchase: true });
  a.add(2, { status: 'CLOSED', bl: 'SURRENDERED', atd: '2026-11-10', onboard: '2026-11-10', manifest: true, stuffed: '2026-11-08', invoice: true, purchase: true, branch: OTHER_BRANCH });
  a.add(3, { status: 'CANCELLED', shipStatus: 'CANCELLED' });
  // Sailed, but not on board, no BL, not stuffed and not invoiced.
  a.add(4, { atd: '2026-11-10', agent: true });
  // Waiting for its sailing.
  a.add(5, { type: 'SEA_LCL_EXPORT', etd: '2027-01-10', eta: '2027-01-25', bl: null, pay: 'COLLECT', sale: 0, hbl: null });
  // A booking without a job.
  a.add(6, { type: 'AIR_EXPORT', linked: false, etd: '2027-01-05', eta: '2027-01-06', bl: null, sale: 0, dg: true, sales: false });
  a.add(7, { type: 'SEA_FCL_IMPORT', ata: '2026-11-24', can: '2026-11-22', doStatus: 'ISSUED', agent: true, mrn: 'MRN1', invoice: true, purchase: true, unpack: '2026-11-28', boxes: 2 });
  // Arrived: no notice, no delivery order, not unpacked.
  a.add(8, { type: 'SEA_LCL_IMPORT', ata: '2026-11-24', agent: true, cost: 0 });
  // Due, but no arrival entered.
  a.add(9, { type: 'SEA_FCL_IMPORT', eta: '2026-11-20' });
  a.add(10, { type: 'SEA_FCL_IMPORT', status: 'DELIVERED', ata: '2026-11-20', can: '2026-11-18', doStatus: 'DELIVERED', delivered: '2026-11-30', mrn: 'MRN2', invoice: true, purchase: true, unpack: '2026-11-29' });
  // The only shipment of a client, long ago.
  a.add(11, { date: '2026-05-01', client: 5, atd: '2026-05-10', onboard: '2026-05-10', etd: '2026-05-10', eta: '2026-05-25', bl: 'SEAWAY', manifest: true, stuffed: '2026-05-08', invoice: true, purchase: true });
  const receipt = { direction: 'RECEIPT', status: 'POSTED', created_by: { email: 'cashier@example.com' } };
  a.receipts = [
    { ...receipt, id: uuid(3, 101), payment_number: 'RV/26/1', payment_method: 'CASH', payment_date: '2026-11-20', posted_at: '2026-11-21T00:00:00Z', amount: 9440, exchange_rate: 3.6725, currency_code: 'USD' },
    { ...receipt, id: uuid(3, 102), payment_number: 'RV/26/2', payment_method: 'CHEQUE', cheque_number: '879888', payment_date: '2026-11-22', amount: 116219.95, exchange_rate: 1, currency_code: 'AED' },
    { ...receipt, id: uuid(3, 103), payment_number: 'RV/26/3', payment_method: 'CASH', status: 'CANCELLED', payment_date: '2026-11-22', amount: 5 },
  ];
  a.quotations = [
    { id: uuid(3, 201), quotation_number: 'QUO/26/1', quotation_date: '2026-11-02', job_type: 'SEA_FCL_EXPORT', customer_name: LONG, origin_port_id: uuid(7, 0), dest_port_id: uuid(7, 1), valid_from: '2026-11-02', valid_until: '2026-12-02', status: 'CONVERTED', job_number: 'JOB/FE/11/26/00001' },
    { id: uuid(3, 202), quotation_number: 'QUO/26/2', quotation_date: '2026-11-03', job_type: 'AIR_EXPORT', customer_name: 'Blue Dune Retail', origin_port_code: 'AEDXB', dest_port_code: 'PKKHI', status: 'SENT' },
  ];
  a.requests = [{ id: uuid(3, 301), request_number: 'PR/26/1', created_at: '2026-11-15T00:00:00Z', party_id: uuid(6, 1), amount: 2300, currency_code: 'AED', status: 'PENDING', job_id: uuid(2, 4), remarks: 'Terminal handling' }];
  a.summary = [{ job_id: uuid(2, 1), job_date: '2026-11-06', provisional_revenue: 10000, provisional_cost: 7500, actual_revenue: 9000, actual_cost: 8000 }, { job_id: uuid(2, 7), job_date: '2026-11-06' }];
  return a;
}
