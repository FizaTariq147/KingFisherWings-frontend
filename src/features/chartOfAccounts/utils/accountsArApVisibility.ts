import type { AuthUser } from '@/types/auth.types';
import {
  isOpsUnrestrictedRole,
  isTenantUserManagerRole,
  resolveAuthRoleSlug,
} from '@/features/users/constants/userPermissions';

export type AccountsLedgerSide = 'ar' | 'ap' | 'both' | 'none';

type Actor = Pick<
  AuthUser,
  | 'role'
  | 'unrestrictedOps'
  | 'permissions'
  | 'canSeeSaleInvoices'
  | 'canSeePurchaseInvoices'
  | 'canSeeCost'
  | 'canSeeSales'
  | 'canSeeArAp'
  | 'canSeePayments'
  | 'canSeeBankBalances'
> | null | undefined;

function actorSeesAll(user: Actor): boolean {
  if (!user) return false;
  if (user.unrestrictedOps) return true;
  const slug = resolveAuthRoleSlug(user.role);
  return isTenantUserManagerRole(slug) || isOpsUnrestrictedRole(slug);
}

/**
 * Full GL suite (COA, vouchers, trial balance, MIS, accounts jobs, …).
 * Tenant Admin / unrestricted, or classic GL manage keys in the JWT/me pack.
 */
export function canSeeFullAccountsGl(user?: Actor): boolean {
  if (actorSeesAll(user)) return true;
  const perms = user?.permissions ?? [];
  // Do not treat gl.manage_payments as full COA — that only unlocks the Payments tile.
  return perms.includes('gl.manage_coa') || perms.includes('finance.accounts.view');
}

/**
 * POST /gl/ar|ap/opening-balance — live OpenAPI auth matches aging:
 * gl.post | gl.view_aging | Tenant Admin | can_see_ar_ap | side can_see_* flags.
 */
export function canPostPartyOpeningBalance(
  user?: Actor,
  side?: 'ar' | 'ap',
): boolean {
  if (actorSeesAll(user)) return true;
  const perms = user?.permissions ?? [];
  if (
    perms.includes('gl.post') ||
    perms.includes('gl.view_aging') ||
    perms.includes('gl.manage_vouchers') ||
    perms.includes('finance.accounts.view')
  ) {
    return true;
  }
  const { canSeeAr, canSeeAp } = resolveAccountsArApVisibility(user);
  if (side === 'ar') return canSeeAr;
  if (side === 'ap') return canSeeAp;
  return canSeeAr || canSeeAp;
}

function sideResult(
  canSeeAr: boolean,
  canSeeAp: boolean,
): { side: AccountsLedgerSide; canSeeAr: boolean; canSeeAp: boolean } {
  if (canSeeAr && canSeeAp) return { side: 'both', canSeeAr: true, canSeeAp: true };
  if (canSeeAp) return { side: 'ap', canSeeAr: false, canSeeAp: true };
  if (canSeeAr) return { side: 'ar', canSeeAr: true, canSeeAp: false };
  return { side: 'none', canSeeAr: false, canSeeAp: false };
}

/**
 * Which Accounts hub ledger tiles to show.
 * Driven by GET /auth/me flags from UserResponse — never hardcoded staff ids.
 *
 * - Vendor / AP staff (`can_see_purchase_invoices` / `can_see_cost`, no sale) → AP tiles only
 * - Customer / AR staff (`can_see_sale_invoices` / `can_see_sales`, no purchase) → AR tiles only
 * - `can_see_ar_ap` alone (no sale/purchase/cost scope) → both AR + AP aging/open items
 * - `can_see_payments` / `can_see_bank_balances` → payments / bank tiles (not full COA)
 *
 * Staff with only vendor/AP flags must NOT see Chart of Accounts, vouchers, etc.
 * (those APIs require gl.* and return “Missing required permission”).
 */
export function resolveAccountsArApVisibility(user?: Actor): {
  side: AccountsLedgerSide;
  canSeeAr: boolean;
  canSeeAp: boolean;
} {
  if (actorSeesAll(user)) {
    return { side: 'both', canSeeAr: true, canSeeAp: true };
  }

  const sale = user?.canSeeSaleInvoices;
  const purchase = user?.canSeePurchaseInvoices;
  const cost = user?.canSeeCost === true;
  const salesCost = user?.canSeeSales === true;
  const arAp = user?.canSeeArAp === true;

  const scopedAr = sale === true || (salesCost && sale !== false);
  const scopedAp = purchase === true || (cost && purchase !== false);
  const hasSideScope = scopedAr || scopedAp;

  // Explicit sale/purchase/cost scopes win — do not open the other ledger via can_see_ar_ap.
  // Example: purchase invoices only → Vendor AP Aging / open items, not AR or full GL.
  if (hasSideScope) {
    return sideResult(scopedAr, scopedAp);
  }

  // No sale/purchase/cost scope: can_see_ar_ap opens both aging reports.
  if (arAp) return { side: 'both', canSeeAr: true, canSeeAp: true };

  return { side: 'none', canSeeAr: false, canSeeAp: false };
}

const AR_TILE_IDS = new Set(['ar-aging', 'ar-open-items']);
const AP_TILE_IDS = new Set(['ap-aging', 'ap-open-items']);
const PAYMENT_TILE_IDS = new Set(['all-payments-ar-ap']);
const BANK_TILE_IDS = new Set([
  'all-cheques-pdc',
  'pdc-due-report',
  'bank-reconciliation',
]);
/** Full GL — needs gl.* / Tenant Admin; not opened by can_see_ar_ap or purchase alone. */
const FULL_GL_TILE_IDS = new Set([
  'accounts-jobs',
  'financial-reports',
  'mis-dashboard',
  'my-reports',
  'all-vouchers',
  'chart-of-accounts',
  'coa-tree',
  'trial-balance',
]);

/** Filter Accounts hub tiles by staff visibility flags (AP-only ≠ whole Accounts suite). */
export function filterAccountsMenuTiles<T extends { id: string }>(
  tiles: readonly T[],
  user?: Actor,
): T[] {
  const { canSeeAr, canSeeAp } = resolveAccountsArApVisibility(user);
  const fullGl = canSeeFullAccountsGl(user);
  const perms = user?.permissions ?? [];
  const payments =
    user?.canSeePayments === true ||
    perms.includes('gl.manage_payments') ||
    fullGl;
  const bank = user?.canSeeBankBalances === true || fullGl;

  return tiles.filter((tile) => {
    if (AR_TILE_IDS.has(tile.id)) return canSeeAr;
    if (AP_TILE_IDS.has(tile.id)) return canSeeAp;
    if (PAYMENT_TILE_IDS.has(tile.id)) return payments;
    if (BANK_TILE_IDS.has(tile.id)) return bank;
    if (FULL_GL_TILE_IDS.has(tile.id)) return fullGl;
    // Unknown tiles: only full GL / admin — never leak COA-style screens to AP-only staff.
    return fullGl;
  });
}
