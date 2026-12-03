# Backend requirement: AR aging Total must match statement closing balance

**Status:** Frontend workaround in place — backend fix still required  
**Priority:** High (receivables totals disagree across screens)  
**Product:** FreightNest / KingFisher GL AR  
**Related APIs:**
- `GET /gl/ar/aging`
- `GET /gl/ar/statement/:partyId`
- (same rules for AP when applicable: `GET /gl/ap/aging`, `GET /gl/ap/statement/:partyId`)

---

## Problem

For the same party and as-of date, **AR Aging Total** and **Customer statement Closing balance** do not match.

Aging (and statement `invoice_balance`) understate open AR by using stale invoice `balance_due` / “Remaining” figures. The statement **ledger** (posted invoices + receipts) is the correct open AR.

### Repro example — ABDO OTHMAN TRADING LLC (`ABDU001`)

**As of:** `2026-12-03`

**Statement lines (correct ledger):**

| Date       | Type             | Reference           | Debit     | Credit    | Balance   |
|------------|------------------|---------------------|-----------|-----------|-----------|
| 2026-11-18 | CUSTOMER_INVOICE | INV/11/26/00014     | 120,193   | —         | 120,193   |
| 2026-12-01 | CUSTOMER_INVOICE | INV/12/26/00029     | 29,000    | —         | 149,193   |
| 2026-12-01 | RECEIPT          | PAY/RCPT/12/26/00003| —         | 15,000    | 134,193   |
| 2026-12-02 | RECEIPT          | PAY/RCPT/12/26/00004| —         | 20,000    | **114,193** |

| Figure | Amount (AED) | Correct? |
|--------|----------------|----------|
| Statement closing = Σ(debit − credit) | **114,193** | **Yes** — required open AR |
| Aging Total / `invoice_balance` | **99,193** | **No** — understates by 15,000 |
| `invoice_balance` + `pending_costing` (99,193 + 28,000) | **127,193** | **No** — must never be used as closing / aging Total |

---

## Requirements

### R1 — Single source of truth for open AR

For a given `party_id`, `as_of`, and optional `company_id`:

```
GET /gl/ar/aging  → party.total
  MUST EQUAL
GET /gl/ar/statement/:partyId → closing_balance / open_balance
  MUST EQUAL
last running Balance on statement lines
  MUST EQUAL
Σ statement line.debit − Σ statement line.credit
  (plus opening_balance only if opening is not already a statement line)
```

**Correct value for ABDO as of 2026-12-03: AED 114,193.00**

### R2 — Do not use stale `balance_due` alone for aging

Aging buckets and party Total must reflect **posted AR open balance** consistent with the statement ledger (invoices at face + receipts applied), not an inconsistent “Remaining” on invoice text/fields that already disagrees with posted RECEIPT rows.

If invoice `balance_due` is used internally, it must be kept in sync with allocations/receipts so:

`Σ balance_due` (open invoices) = statement ledger closing.

### R3 — Pending costing is separate

- `pending_costing` / uninvoiced sale charges must **not** be added into:
  - aging Total
  - statement `closing_balance` / `open_balance`
- Keep pending as its own field (FE already shows it separately).

### R4 — Statement summary fields

On `GET /gl/ar/statement/:partyId`:

| Field | Rule |
|-------|------|
| `closing_balance` / `open_balance` | = last line Balance / ledger Σ (**114,193** for ABDO) |
| `invoice_balance` | Must not contradict open AR; if returned, it must align with ledger open (not 99,193 when ledger is 114,193) |
| `pending_costing` | Separate; not folded into closing |
| `paid` | Sum of receipts in scope (e.g. 35,000) |

### R5 — RECEIPT description / payment-proof notes

When a RECEIPT is created from mark-paid / payment proof with `notes`:

- Persist notes on the payment / receipt
- Return on each statement line as one of:
  - `notes` / `remarks` / `narration`, or
  - `description` = the notes text (not the literal `"Receipt"`), or
  - nested `payment_proof.notes`

---

## Acceptance criteria

1. ABDO as of `2026-12-03`: aging party **Total = 114,193.00** and statement **Closing = 114,193.00** (same buckets sum to that Total).
2. Aging Total ≠ 99,193; closing ≠ 127,193 (invoice + pending).
3. Changing as-of / company filter keeps aging Total and statement closing equal for the same filters.
4. RECEIPT rows show staff payment-proof notes in Description when notes were entered.
5. Same rules applied to AP aging + vendor statement when those endpoints are touched.

---

## Frontend workaround (temporary)

FE currently:

- Derives statement closing from statement **lines** (ledger).
- Overlays AR/AP aging party totals from each party’s statement closing so the UI shows **114,193** for ABDO.

This workaround adds N statement calls on aging load and should be **removed once backend satisfies R1–R4**.

---

## Out of scope for this ticket

- Changing aging bucket day boundaries (Current / 1–30 / etc.) beyond ensuring amounts sum to the correct open AR.
- Pending job-charge mark-paid UX (already on FE).
