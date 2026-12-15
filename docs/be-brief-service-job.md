# Backend requirement: Service Job module (`job_type = SERVICE_JOB`)

**Status:** BE fulfilled on live API (`ServiceJobDetailsDto`, `service_job_details` on Create/UpdateJobDto, `is_reimbursable` on charge DTOs). FE integrated against https://kingfisherwings-backend.onrender.com/docs  
**Priority:** Done (ops create/list/costing + reimbursable flag)  
**Product:** FreightNest / KingFisher - Jobs / Quotations / Job Costing / AR-AP  
**Related FE:**

| Area | Path / note |
|------|-------------|
| Enum | OpenAPI + FE `JOB_TYPES` include `SERVICE_JOB` |
| Segment / routes | `/jobs/service-job`, `/departments/service-job` |
| Form | `ServiceJobDetailsFields` -> nested `service_job_details` (sanitized to OpenAPI shape on create) |
| Costing | `is_reimbursable` on composite charge create + grid badge |
| Brief | this file |

---

## Problem

Quotations and masters already list **Service Job**, but there is no first-class ops module for local services (customs-only, haulage, warehousing VAS, documentation/fumigation). Staff should create lightweight jobs that:

- Skip international flight/vessel schedules
- Capture category-specific operational fields
- Book vendor costs + customer billing on the **same** job ledger as Air/Sea/D2D
- Support pass-through / reimbursable charges (duty, port charges)

Today create often strips to header-only fields, and nested service details have nowhere durable to land.

---

## Product summary (what to implement)

### Numbering

- Auto-generate **Service Job No** e.g. `SRV-2026-0001` (prefix `SRV`, year, sequence).
- Expose as `job_number` on the job (same field as other jobs).
- Sequence must be tenant-scoped and concurrency-safe.

### Unified job ledger

- Store rows in the **same** `jobs` table with `job_type = 'SERVICE_JOB'`.
- Reuse existing job costing, purchase invoices, sale invoices, documents, attachments, and P&L.
- Do **not** require origin/dest ports, ETD/ETA, containers, or vessel/flight for create/update.

### Workflow (state machine)

Map to status codes (preferred) or document equivalents:

| Stage | Suggested `status` | Trigger |
|-------|--------------------|---------|
| 1. Open / Draft | `OPEN` (or `DRAFT` if catalog has it) | Job created |
| 2. In Progress | `IN_PROGRESS` | Vendor assigned / GD filed / cargo in warehouse / truck dispatched |
| 3. Service Completed | `COMPLETED` | Proof of execution uploaded (POD, OOC, certificate) — lock ops edits |
| 4. Billed / Invoiced | keep `COMPLETED` + flags / or catalog `BILLED` | Customer invoice posted |
| 5. Closed | `CLOSED` | Invoice settled / paid — archive from active dashboards |

**Requirements:**

- Status transitions validated server-side.
- Completing service should notify billing (event / in-app notification) when ready to invoice.
- Closing should be blocked until open AR is settled (or force with Tenant Admin + audit).

---

## API requirements

### R1 — Accept `SERVICE_JOB` on create/update (no freight fields required)

`POST /jobs` / `PATCH /jobs/:id` with:

```json
{
  "job_type": "SERVICE_JOB",
  "shipper_id": "<customer uuid>",
  "billing_party_id": "<customer uuid>",
  "branch_id": "<uuid>",
  "salesperson_id": "<uuid>",
  "ops_user_id": "<uuid>",
  "client_reference_no": "PO-123",
  "client_reference_type": "PO_NUMBER",
  "commodity": "…",
  "hs_code": "…",
  "pieces": 10,
  "gross_weight": 100,
  "volume_cbm": 2.5,
  "notes": "…",
  "customer_remarks": "…",
  "service_job_details": { }
}
```

**Must not 400/500** when ports / ETD / ETA / containers are omitted.

### R2 — Persist nested `service_job_details`

JSON / JSONB column (or 1:1 `job_service_details` table) with category-driven fields:

#### Shared

| Field | Type | Notes |
|-------|------|--------|
| `service_category` | enum string | See categories below |
| `job_date` | date | |
| `linked_freight_job_id` | uuid nullable | FK → jobs (Air/Sea/D2D) |

#### Categories (`service_category`)

1. `CUSTOMS_CLEARANCE_ONLY`  
   - `clearance_type`: `IMPORT_CLEARANCE` \| `EXPORT_CLEARANCE` \| `TRANSIT_BONDED`  
   - `port_location` (string / master code)  
   - `carrier_document_ref`  
   - `customs_gd_number`  
   - `gd_filing_date`, `clearance_date`  
   - `clearing_agent_vendor_id` (party vendor)

2. `LOCAL_TRANSPORT_HAULAGE`  
   - pickup: `pickup_address`, `pickup_city`, `pickup_contact`  
   - drop-off: `dropoff_address`, `dropoff_city`, `dropoff_contact`  
   - `vehicle_type`, `container_numbers`  
   - `transporter_vendor_id`, `vehicle_reg_no`, `driver_contact`  
   - `pickup_date`, `delivery_date`

3. `WAREHOUSING_VAS`  
   - `warehouse_facility`  
   - `storage_in_date`, `expected_out_date`  
   - `space_volume`, `space_unit` (`CBM` \| `SQ_FT` \| `PALLET_POSITIONS`)  
   - `warehouse_tasks[]` (`PALLETIZING`, `SHRINK_WRAPPING`, `LABELING_BARCODING`, `RE_PACKING`, `CROSS_DOCKING`, `LOADING_UNLOADING_LABOR`)

4. `DOCUMENTATION_INSPECTION_FUMIGATION`  
   - `document_certificate_type`  
   - `issuing_authority`, `issuing_vendor_id`  
   - `certificate_reference`  
   - `submission_date`, `issue_date`

#### Cargo helper on details

| Field | Type |
|-------|------|
| `package_type` | `CARTONS` \| `PALLETS` \| `CONTAINERS` \| `LOOSE` |

Return `service_job_details` on `GET /jobs/:id`, detail, list (summary: category + job_date).

### R3 — List / filter

- `GET /jobs?job_type=SERVICE_JOB` returns Service Jobs.
- Optional filters: `service_category`, `branch_id`, status, date range on `job_date`.
- Department hub `/jobs/service-job` uses this filter.

### R4 — Documents

Reuse job documents / attachments for GD copy, Gate Pass, POD, certificates, vendor receipts.  
No new document types required initially; allow `OTHER` + existing types.

### R5 — Reimbursable charge lines (`is_reimbursable`)

On job charge (sale/cost composite):

| Field | Type | Behavior |
|-------|------|----------|
| `is_reimbursable` | boolean | Pass-through (duty, port terminal, etc.) |

Invoice PDF / UI should separate:

- Reimbursable / tax-exempt pass-through receipts  
- Taxable service fees  

P&L: revenue − costs still includes both; reporting should be able to split reimbursable vs margin.

Accept on:

- `POST /jobs/:id/charges`  
- `POST /jobs/:id/charges/composite`  
- PATCH sale/cost side DTOs  

Return on charge GET/list.

### R6 — Workflow hooks (recommended)

| Event | Behavior |
|-------|----------|
| First cost vendor / transporter / broker assigned | Suggest / auto `IN_PROGRESS` |
| Document purpose POD / certificate uploaded | Allow / suggest `COMPLETED` (Service Completed) |
| Sale invoice posted | Mark billed (flag or status) |
| AR settled | Auto `CLOSED` (or queue for ops confirm) |

### R7 — Permissions / matrix

- Grant Service Job under operations matrix submodule `service_job` (FE already keys sidebar on this).
- Until matrix seed exists, Tenant Admin + `menu_jobs_air_export` (or dedicated `menu_jobs_service`) may access.
- Document which permission pack includes Service Job create/list/costing.

### R8 — Quotation → Job

`POST` convert quotation with `job_type=SERVICE_JOB` must create a Service Job (not map to Air/Sea).  
Carry customer, branch, salesperson, commodity/weights when present; ignore meaningless port fields.

### R9 — OpenAPI

Update CreateJobDto / UpdateJobDto / JobResponse:

- Confirm `SERVICE_JOB` in job_type enums (already present in generated schema).
- Add `service_job_details` schema.
- Add `is_reimbursable` on charge DTOs.
- Document that ports/ETD are not required for `SERVICE_JOB`.

---

## Suggested DB sketch

```text
jobs
  … existing columns …
  job_type = 'SERVICE_JOB'
  client_reference_no / client_reference_type (if not already)
  job_number = 'SRV-YYYY-####'

job_service_details (1:1 job_id PK/FK)
  service_category
  job_date
  linked_freight_job_id (FK jobs NULL)
  … category columns or JSONB payload …

job_charges / charge sides
  is_reimbursable boolean default false
```

JSONB-only for details is acceptable for v1 if indexed on `service_category`.

---

## Acceptance criteria

1. Create Service Job without ports/ETD → 201 with `job_number` like `SRV-2026-0001`.  
2. Round-trip `service_job_details` on GET.  
3. List filter `job_type=SERVICE_JOB` works.  
4. Costing + sale/purchase invoices attach to the same job id.  
5. Charge with `is_reimbursable=true` persists and appears on invoice/P&L split.  
6. Status path Open → In Progress → Completed → Closed works with locks after Completed.  
7. Quotation Service Job converts to `SERVICE_JOB` (not Air/Sea).

---

## Out of scope (v1)

- Full volumetric warehouse billing engine  
- Automatic WeBOC integration  
- Separate Service Job mobile app  

---

## FE already done (for BE alignment)

- `SERVICE_JOB` in wizard / quotation / tariffs / CRM  
- Segment `service-job`, department hub, routes  
- `ServiceJobDetailsFields` UI (all four categories + cargo)  
- Payload sends `service_job_details` + client reference + cargo  
- Overview reads nested details when present  

**FE integration (post-BE):** payload sanitizes `service_job_details` (incl. `container_numbers` string[] + `space_volume` string), strips freight-only fields for `SERVICE_JOB` only, charge UI sends/reads `is_reimbursable`. Other job types unchanged (service bag deleted on non-SERVICE creates).
