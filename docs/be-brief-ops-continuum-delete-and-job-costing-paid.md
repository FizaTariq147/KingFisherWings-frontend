# Backend requirements: OPS continuum delete + Job costing Paid / Unpaid

**Status:** Backend fulfilled on live OpenAPI — FE integrated  
**Priority:** Was high; keep for regression  
**Product:** FreightNest / KingFisher — Ops Continuum + Job Costing  
**Live OpenAPI now includes:** `DELETE` ops attachments/links/references; sale/cost `payment_status` | `paid_amount` | `outstanding_amount`; `POST …/mark-paid` + `POST …/mark-unpaid`

---

## 1 — OPS Continuum: Delete Attachments

### Problem

Staff Delete on Continuum → Attachments calls:

```http
DELETE /ops/JOB/{jobId}/attachments/{attachmentId}
```

Live response:

```text
Cannot DELETE /ops/JOB/db8b7bb8-a096-483f-8270-d52fcaff14e3/attachments/fb25fd2d-e070-4f3c-a4e5-b9a09fe1dc1b — Not Found
```

OpenAPI today only exposes for attachments:

| Method | Path |
|--------|------|
| GET | `/ops/{entityType}/{entityId}/attachments` |
| POST | `/ops/{entityType}/{entityId}/attachments` |
| POST | `/ops/{entityType}/{entityId}/attachments/upload` |
| GET | `…/attachments/{attachmentId}/download` |
| GET | `…/attachments/{attachmentId}/download-url` |

**No DELETE** on `…/attachments/{attachmentId}`.

### Requirement R1 — Implement remove attachment

Mirror existing remove patterns already in OpenAPI:

- `DELETE /ops/{entityType}/{entityId}/tags/{tagId}`
- `DELETE /ops/{entityType}/{entityId}/comments/{commentId}`
- `DELETE /ops/{entityType}/{entityId}/follow-ups/{followUpId}`

Add:

```http
DELETE /ops/{entityType}/{entityId}/attachments/{attachmentId}
```

| Rule | Detail |
|------|--------|
| Auth | Same staff ACL as list/upload for that entity |
| Entity types | At least `JOB`, `SHIPMENT`, `ENQUIRY`, `QUOTE` (same as other continuum routes) |
| Success | `204` or `200` with empty/ack body |
| Missing id | `404` only when the attachment really does not exist |
| Soft vs hard | Soft-delete OK if list endpoints exclude deleted rows |
| Storage | Remove or orphan object storage key consistently with upload |

Register in OpenAPI as `removeAttachment` (or equivalent).

Frontend already calls this path; no FE change needed once BE lands.

---

## 2 — OPS Continuum: Delete Links

### Problem

Same gap for links. FE calls:

```http
DELETE /ops/{entityType}/{entityId}/links/{linkId}
```

OpenAPI today: `GET` + `POST` on `/ops/{entityType}/{entityId}/links` only.

### Requirement R2 — Implement remove link

```http
DELETE /ops/{entityType}/{entityId}/links/{linkId}
```

Same auth / entity-type / 204 rules as R1.

Also recommended (parity with FE continuum Delete on References):

```http
DELETE /ops/{entityType}/{entityId}/references/{referenceId}
```

(OpenAPI currently has references `GET`/`POST` only.)

---

## 3 — Job costing: Sale Paid / Cost Paid (auto + manual)

### Frontend behavior (already shipped)

Costing grid columns **Sale Paid** / **Cost Paid**:

- Auto badge: `Unpaid` | `Partially paid` | `Paid`
- **Paid** → modal → `POST /jobs/{id}/charges/{chargeId}/mark-paid` (multipart proof + `side`, `amount_claimed`, …) — **exists in OpenAPI**
- **Unpaid** → local UI override only until BE provides unmark

### Problem

`JobCostingSaleSideResponseDto` / `JobCostingCostSideResponseDto` (and grid line `sale` / `cost`) have **no** payment fields. After mark-paid or partial payment, the grid cannot show Paid / Partially paid / amounts from the API — FE falls back to Unpaid unless a local override exists.

### Requirement R3 — Payment fields on costing sale & cost sides

On each of `sale` and `cost` in `JobCostingGridLineDto` / list charges response, return:

| Field | Type | Values / meaning |
|-------|------|------------------|
| `payment_status` | string | `UNPAID` \| `PARTIALLY_PAID` \| `PAID` |
| `paid_amount` | number | Sum of applied receipts/payments for that side |
| `outstanding_amount` | number | `max(0, side_amount − paid_amount)` (include tax rules consistently with mark-paid) |
| `marked_paid` | boolean (optional) | `true` when PAYMENT_PROOF auto mark-paid succeeded |

Rules:

1. After successful `POST …/mark-paid` with `side=SALE|COST` and `amount_claimed`:
   - If `paid_amount >= side amount` (eps) → `PAID`
   - Else if `paid_amount > 0` → `PARTIALLY_PAID`
   - Else → `UNPAID`
2. Partial payments must keep cumulative `paid_amount` (not replace).
3. Same fields must appear on refresh of `GET /jobs/:id/charges` (or costing grid endpoint the FE uses).

### Requirement R4 — Unmark / set unpaid (manual Unpaid)

Add one of:

```http
POST /jobs/{id}/charges/{chargeId}/mark-unpaid
```

multipart or JSON body:

```json
{ "side": "SALE" | "COST", "notes": "optional" }
```

Or:

```http
PATCH /jobs/{id}/charges/{chargeId}/payment-status
{ "side": "SALE" | "COST", "payment_status": "UNPAID" }
```

Behavior:

- Clears or reverses applied charge-side payment state for that side (product-defined: void receipt vs reopen balance)
- Sets `payment_status=UNPAID`, `paid_amount=0`, `outstanding_amount=side amount`
- Staff ACL same as mark-paid

Without this, FE Unpaid is display-only and resets on refresh.

### Requirement R5 — Partial paid display data

When `payment_status=PARTIALLY_PAID`, FE shows **total** and **paid** in the Paid column. Both must be present:

- Total = side `amount` (or local amount the grid already uses)
- Paid = `paid_amount`

---

## 4 — Costing History

### Endpoint (exists)

```http
GET /jobs/{id}/charges/history
GET /jobs/{id}/charges/{chargeId}/history
```

### Problem

UI often renders empty (`—` / “No history”) even when the Lines column shows `history_count >= 1`.

### Requirement R6 — History payload contract

`GET /jobs/{id}/charges/history` must return a **list** of revision rows (array or `{ items: [...] }` / `{ history: [...] }`), not an empty object.

Suggested row fields (any stable subset is fine; document in OpenAPI):

| Field | Purpose |
|-------|---------|
| `charge_id` / `line_no` | Which costing line |
| `description` / `charge_code` | Label |
| `side` | `SALE` \| `COST` \| `CHARGE` |
| `field` / `action` / `event` | What changed |
| `old_value` / `new_value` | Diff |
| `amount` / `sale_amount` / `cost_amount` | Optional amounts |
| `changed_at` / `created_at` | When |
| `changed_by_name` | Who |

When `history_count > 0` on a grid line, job-level history (or per-charge history) must include at least that many rows for the job.

---

## Acceptance checklist

- [ ] `DELETE /ops/JOB/{id}/attachments/{attachmentId}` → 204; attachment gone from list
- [ ] `DELETE /ops/JOB/{id}/links/{linkId}` → 204; link gone from list
- [ ] (Recommended) `DELETE …/references/{referenceId}`
- [ ] Costing grid `sale` / `cost` include `payment_status`, `paid_amount`, `outstanding_amount`
- [ ] Partial mark-paid → `PARTIALLY_PAID` + correct `paid_amount` on next GET charges
- [ ] Full mark-paid → `PAID`
- [ ] Mark-unpaid (or equivalent) → `UNPAID` and FE Unpaid button persists after refresh
- [ ] `GET /jobs/{id}/charges/history` returns readable revision rows when `history_count > 0`

---

## Frontend paths (for BE alignment)

| Feature | Client call |
|---------|-------------|
| Delete attachment | `DELETE /ops/{type}/{id}/attachments/{attachmentId}` |
| Delete link | `DELETE /ops/{type}/{id}/links/{linkId}` |
| Mark paid | `POST /jobs/{id}/charges/{chargeId}/mark-paid` (multipart; already live) |
| Costing history | `GET /jobs/{id}/charges/history` |
| Charges grid | Existing job charges / costing list used by Job Costing panel |
