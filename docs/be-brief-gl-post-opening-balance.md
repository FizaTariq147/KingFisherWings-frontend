# Backend requirement: `gl.post` for party AR/AP opening balance

**Status:** Backend fulfilled (live OpenAPI) — authorized by `gl.post` **or** `gl.view_aging` **or** Tenant Admin **or** `can_see_ar_ap` **or** side `can_see_*` flags. FE integrated (DTO: boolean `link_coa`, `narration`). Staff should **re-login** after permission/flag changes.  
**Priority:** Was high; keep for regression  
**Product:** FreightNest / KingFisher — GL party opening balance  
**Previous live error (should be resolved after re-login):**

```text
Missing required permission(s): gl.post.
```

**Related APIs:**

| Method | Path |
|--------|------|
| POST | `/gl/ap/opening-balance` |
| POST | `/gl/ar/opening-balance` |

(Optional same gate: `POST /gl/accounts/{id}/opening-balance`.)

---

## Problem

Tenant Admin grants staff Vendor/AP access via UserResponse flags (`can_see_purchase_invoices` / `can_see_cost` / `can_see_ar_ap`). Staff can:

1. Open Accounts → AP Aging / open items / vendor statement  
2. Click **Opening balance** on the AP statement  

`POST /gl/ap/opening-balance` then returns **403** because the Nest guard requires **`gl.post`**, which is **not** on CreateUserDto / UserResponse and is **not** implied by `can_see_*` flags (unlike aging, which now documents `can_see_*` authorization).

`gl.post` does not appear in live OpenAPI path descriptions for opening-balance (unlike `/gl/ap/aging`, which documents flag-based auth).

---

## Requirements

### R1 — Prefer same auth model as aging (recommended)

Authorize `POST /gl/ar/opening-balance` and `POST /gl/ap/opening-balance` when **any** of:

| Auth | AR opening balance | AP opening balance |
|------|--------------------|--------------------|
| `gl.post` | Yes | Yes |
| Tenant Admin / unrestricted | Yes | Yes |
| `can_see_ar_ap` | Yes | Yes |
| `can_see_sale_invoices` / `can_see_sales` | Yes | No |
| `can_see_purchase_invoices` / `can_see_cost` | No | Yes |

Do **not** require `gl.manage_coa` for party opening balance.

Document this on the OpenAPI operations (same style as aging `description`).

### R2 — Or seed `gl.post` onto roles that post opening balances

If the guard stays permission-key-only:

1. Add `gl.post` to the permission catalog.  
2. When creating/updating users with finance / AR-AP / purchase or sale invoice flags that should post opening balances, attach `gl.post` to their role JWT.  
3. `POST /tenants/{id}/sync-permissions` must include `gl.post` for TENANT_ADMIN and intended staff roles.  
4. Staff must **sign out and sign back in** after sync.

### R3 — Clear 403 message

If denied, respond with which grant is missing and that `can_see_purchase_invoices` alone does not currently imply `gl.post` (until R1).

---

## Acceptance checklist

- [ ] Staff with only `can_see_purchase_invoices` (or `can_see_cost`) → `POST /gl/ap/opening-balance` → **201** (if R1) **or** role JWT includes `gl.post` after sync (if R2)  
- [ ] Same staff → `POST /gl/ar/opening-balance` → **403** (AP-only)  
- [ ] Staff without flags and without `gl.post` → **403**  
- [ ] Tenant Admin → both AR and AP opening balance → **201**  
- [ ] OpenAPI description lists the auth rules  

---

## Frontend alignment

| Concern | FE behavior |
|---------|-------------|
| Opening balance button | Enabled when JWT has `gl.post` / `gl.manage_vouchers` / Tenant Admin; otherwise disabled with tip |
| 403 copy | Points at this brief — BE must grant `gl.post` or honor `can_see_*` |
| Cannot mint JWT | FE cannot invent `gl.post`; R1 or R2 required |

---

## Suggested BE ticket title

`GL: authorize /gl/ar|ap/opening-balance via can_see_* flags (or seed gl.post)`
