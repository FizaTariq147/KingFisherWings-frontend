import type { AuthUser } from '@/types/auth.types';
import {
  isOpsUnrestrictedRole,
  isTenantUserManagerRole,
  resolveAuthRoleSlug,
} from '@/features/users/constants/userPermissions';

export type AccountsLedgerSide = 'ar' | 'ap' | 'both';

type Actor = Pick<
  AuthUser,
  | 'role'
  | 'unrestrictedOps'
  | 'canSeeSaleInvoices'
  | 'canSeePurchaseInvoices'
  | 'canSeeCost'
  | 'canSeeSales'
> | null | undefined;

function actorSeesAll(user: Actor): boolean {
  if (!user) return false;
  if (user.unrestrictedOps) return true;
  const slug = resolveAuthRoleSlug(user.role);
  return isTenantUserManagerRole(slug) || isOpsUnrestrictedRole(slug);
}

/**
 * Which Accounts hub ledger tiles to show.
 * Purchase-invoice / cost-only staff → AP only; sale-invoice-only → AR only.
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

  // Legacy /auth/me omitted both invoice flags → keep both until BE sends them.
  if (sale === undefined && purchase === undefined) {
    if (cost && !salesCost) {
      return { side: 'ap', canSeeAr: false, canSeeAp: true };
    }
    if (salesCost && !cost) {
      return { side: 'ar', canSeeAr: true, canSeeAp: false };
    }
    return { side: 'both', canSeeAr: true, canSeeAp: true };
  }

  const wantAr = sale === true;
  const wantAp = purchase === true || (cost && sale !== true);

  if (wantAr && wantAp) return { side: 'both', canSeeAr: true, canSeeAp: true };
  if (wantAp && !wantAr) return { side: 'ap', canSeeAr: false, canSeeAp: true };
  if (wantAr && !wantAp) return { side: 'ar', canSeeAr: true, canSeeAp: false };
  return { side: 'both', canSeeAr: true, canSeeAp: true };
}

const AR_TILE_IDS = new Set(['ar-aging', 'ar-open-items']);
const AP_TILE_IDS = new Set(['ap-aging', 'ap-open-items']);

/** Filter Accounts hub tiles by AR/AP staff visibility. */
export function filterAccountsMenuTiles<T extends { id: string }>(
  tiles: readonly T[],
  user?: Actor,
): T[] {
  const { canSeeAr, canSeeAp } = resolveAccountsArApVisibility(user);
  return tiles.filter((tile) => {
    if (AR_TILE_IDS.has(tile.id)) return canSeeAr;
    if (AP_TILE_IDS.has(tile.id)) return canSeeAp;
    return true;
  });
}
