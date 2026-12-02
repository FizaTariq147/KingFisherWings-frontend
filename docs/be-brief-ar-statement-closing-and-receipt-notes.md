# BE brief: AR customer statement — closing balance + receipt notes

## Context

Customer statement `GET /gl/ar/statement/:partyId` showed closing ≠ last Balance column.

**Example — ABDO OTHMAN TRADING LLC (as of 2026-12-02)**

| Source | Amount (AED) |
|--------|----------------|
| Line running balance (correct) | **114,193** = 120,193 + 29,000 − 15,000 − 20,000 |
| API-style open (wrong on UI) | **127,193** = invoice_balance 99,193 + pending_costing 28,000 |

Header must show **114,193**, not invoice remaining + pending.

Also: when staff upload payment proof with **notes** (mark-paid / proof), RECEIPT rows still showed Description **Receipt** instead of those notes.

## FE (done)

- Closing / open balance on the statement UI is derived from statement **lines** (recomputed running balance), not from drifted API `open_balance` / `closing_balance`.
- Pending uninvoiced sale charges remain in **`pending_costing`** / pending job charges table — not added into closing.
- Description prefers payment-proof **notes** over generic `"Receipt"` when the API includes notes on the line or nested `payment_proof`.

## Backend must still fix

### 1) Closing balance must equal the ledger grid

`closing_balance` / `open_balance` on `GET /gl/ar/statement/:partyId` should be:

```
opening_balance (if not already a line)
+ Σ line.debit − Σ line.credit
```

Do **not** fold `pending_costing` into `closing_balance`. Keep pending as a separate field (FE already shows it).

Acceptance: last Balance column and `closing_balance` / `open_balance` match (e.g. ABDO **114,193.00**, not **127,193.00**).

### 2) RECEIPT lines must carry payment-proof notes

When a RECEIPT is created from mark-paid / payment proof with `notes`:

- Persist notes on the payment / receipt
- Return them on each statement line as one of:
  - `notes` / `remarks` / `narration`, or
  - `description` = the notes text (not the literal `"Receipt"`), or
  - nested `payment_proof.notes`

Acceptance: Description column shows the typed proof notes for `PAY/RCPT/...` rows.

## Out of scope

AP statement can use the same rules when touching vendor statement (`GET /gl/ap/statement/:partyId`).
