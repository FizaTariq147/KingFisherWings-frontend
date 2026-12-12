# Backend requirement: `gl.view_aging` for AR/AP staff

**Status:** Backend fulfilled (live OpenAPI) — aging/open-items/statement authorize via `gl.view_aging` **or** Tenant Admin **or** `can_see_ar_ap` **or** side-specific `can_see_*` flags. FE Accounts tiles + re-login guidance aligned.  
**Priority:** Was critical; keep this brief for regression  
**Product:** FreightNest / KingFisher — GL AR/AP Aging & open items  
**Previous live error (should be resolved after staff re-login):**

```text
Missing required permission(s): gl.view_aging.
```

**Related APIs (all currently gated on `gl.view_aging`):**

| Method | Path |
|--------|------|
| GET | `/gl/ar/aging` |
| GET | `/gl/ap/aging` |
| GET | `/gl/ar/open-items` |
| GET | `/gl/ap/open-items` |
| GET | `/gl/ar/statement/:partyId` |
| GET | `/gl/ap/statement/:partyId` |

*(Confirm open-items/statement guards in Nest — if they share the same permission decorator as aging, include them in the same fix.)*

---

## Problem

Tenant Admin grants staff **Vendor / AP** access via UserResponse flags:

- `can_see_purchase_invoices` and/or `can_see_cost`
- optionally `can_see_ar_ap`

Frontend correctly:

1. Opens the **Accounts** menu (`menu_accounts`)
2. Shows **only** AP Aging + AP open items (not Chart of Accounts / vouchers)

But `GET /gl/ap/aging` (and siblings) return **403** because the JWT role pack does **not** include `gl.view_aging`.

So staff see the right tiles and then fail on open — product broken.

`gl.view_aging` is **not** listed next to `can_see_ar_ap` in CreateUserDto / UserResponse. Admins cannot toggle it on the user form; it only appears if the **role seed / permission matrix / sync** puts it on the JWT.

---

## Requirements

### R1 — Accept User visibility flags on aging guards (preferred)

For staff tokens, allow aging / open-items / statement when **any** of:

| Flag / permission | Effect |
|-------------------|--------|
| `gl.view_aging` | Both AR and AP (existing) |
| `can_see_ar_ap === true` | Both AR and AP |
| `can_see_purchase_invoices === true` or `can_see_cost === true` | **AP only** (`/gl/ap/*`) |
| `can_see_sale_invoices === true` or `can_see_sales === true` | **AR only** (`/gl/ar/*`) |
| Tenant Admin / unrestricted ops | Both |

Do **not** require `gl.manage_coa` or full finance role for read-only aging.

Pseudo:

```ts
// AP aging example
allow if
  has('gl.view_aging')
  || user.can_see_ar_ap
  || user.can_see_purchase_invoices
  || user.can_see_cost
  || isTenantAdmin(user);
```

### R2 — Or seed `gl.view_aging` onto roles that get AR/AP flags (alternative)

If guards stay permission-key-only:

1. Add `gl.view_aging` to the permission catalog.
2. On **Create/Update user** (or role sync), when any of these is true:

   - `can_see_ar_ap`
   - `can_see_purchase_invoices`
   - `can_see_cost`
   - `can_see_sale_invoices` (AR)

   → ensure the user’s effective role JWT includes `gl.view_aging`.

3. `POST /tenants/{id}/sync-permissions` must attach `gl.view_aging` to TENANT_ADMIN and to staff roles that are meant to use Accounts aging.
4. Document: after sync, staff must **sign out and sign back in** so the JWT refreshes.

### R3 — OpenAPI / catalog

- Register permission key `gl.view_aging` in the permissions list Super Admin syncs.
- Document on `/gl/ar/aging` and `/gl/ap/aging` that either `gl.view_aging` **or** the matching `can_see_*` flags authorize the call.

### R4 — Do not conflate with COA

`gl.view_aging` / `can_see_ar_ap` / purchase flags must **not** imply `gl.manage_coa` or `gl.view_coa`. Vendor AP staff should age payables without Chart of Accounts access.

---

## Acceptance checklist

- [ ] Staff with only `can_see_purchase_invoices` (sale invoices off) → `GET /gl/ap/aging` → **200**
- [ ] Same staff → `GET /gl/ar/aging` → **403** (or empty/forbidden) — AR stays closed
- [ ] Staff with only `can_see_ar_ap` → both AR and AP aging → **200**
- [ ] Staff without flags and without `gl.view_aging` → **403** with clear message
- [ ] Tenant Admin → both sides → **200**
- [ ] No COA/voucher access granted as a side effect of aging

---

## Frontend alignment (already shipped)

| Concern | FE behavior |
|---------|-------------|
| Accounts hub tiles | AP-only when purchase/cost without sale |
| Menu open | `menu_accounts` from purchase / cost / `can_see_ar_ap` / payments / bank |
| API 403 | Surface message that BE must grant `gl.view_aging` or honor `can_see_*` flags |

FE **cannot** mint `gl.view_aging` into a live JWT. Until R1 or R2 lands, Vendor AP tiles will keep failing on open.

---

## Suggested BE ticket title

`GL: honor can_see_ar_ap / purchase flags on /gl/ar|ap/aging (or seed gl.view_aging)`
