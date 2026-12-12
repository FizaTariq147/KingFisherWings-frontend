import {
  createContext, useCallback, useEffect,
  useMemo, useRef, useState, type ReactNode,
} from 'react'
import { authService } from '@/features/auth/services/auth.service'
import { pickMustChangePassword, hasMustChangePasswordFlag } from '@/features/auth/utils/normalizeAuthResponse'
import {
  clearMustChangePasswordClearedMark,
  hasMustChangePasswordCleared,
  resolveMustChangePassword,
} from '@/features/auth/utils/mustChangePasswordGate'
import {
  companyIdFromAccessToken,
  enabledModulesFromAccessToken,
  normalizePermissionKeys,
  permissionsFromAccessToken,
  resolveCompanyIdFromUserLike,
  resolveSessionTenantIdFromAuth,
  resolveTenantIdFromUserLike,
  tenantIdFromAccessToken,
} from '@/lib/tenantFromAuth'
import {
  isTenantUserManagerRole,
  hasStaffAccessFlags,
  menuKeysFromStaffAccess,
  mergeStaffPermissions,
  resolveAuthRoleSlug,
} from '@/features/users/constants/userPermissions'
import {
  hasMatrixModuleAccess,
  menuKeysFromMatrixPermissions,
  type MatrixAccessLevel,
} from '@/features/users/utils/matrixPermissionAccess'
import {
  isModuleEnabled,
  pickEnabledModulesFromRecord,
  sessionAllowsTenantModule,
} from '@/features/tenants/utils/isModuleEnabled'
import { bootstrapLocaleSession, clearLocaleSession } from '@/features/locale/bootstrap/localeBootstrap'
import { pickPreferredCountryCode } from '@/store/locale/localeSlice'
import { isIdleTimeoutAuthError, useAuthStore } from '@/store/authStore'
import { warehouseSummaryFromRecord } from '@/features/wms/utils/normalizeWms'
import type { AuthUser, PermissionKey, Role } from '@/types/auth.types'

type MeMatrixGrant = NonNullable<AuthUser['permissionMatrix']>[number]

/** null = unrestricted; [] = none; string[] = scoped; undefined = omitted from /me. */
function pickJobTypeScopeFromRecord(
  record: Record<string, unknown>,
  snake: string,
  camel: string,
): string[] | null | undefined {
  const raw = record[snake] ?? record[camel]
  if (raw === null) return null
  if (raw === undefined) return undefined
  if (!Array.isArray(raw)) return undefined
  return raw
    .map((v) => (typeof v === 'string' ? v.trim() : ''))
    .filter(Boolean)
}

function pickVisibleJobTypesFromRecord(
  record: Record<string, unknown>,
): string[] | null | undefined {
  return pickJobTypeScopeFromRecord(record, 'visible_job_types', 'visibleJobTypes')
}

function pickWritableJobTypesFromRecord(
  record: Record<string, unknown>,
): string[] | null | undefined {
  return pickJobTypeScopeFromRecord(record, 'writable_job_types', 'writableJobTypes')
}

function pickUnrestrictedOpsFromRecord(
  record: Record<string, unknown>,
): boolean | undefined {
  if (typeof record.unrestricted_ops === 'boolean') return record.unrestricted_ops
  if (typeof record.unrestrictedOps === 'boolean') return record.unrestrictedOps
  return undefined
}

function pickCanGrantPortalAccessFromRecord(
  record: Record<string, unknown>,
): boolean | undefined {
  if (typeof record.can_grant_portal_access === 'boolean') {
    return record.can_grant_portal_access
  }
  if (typeof record.canGrantPortalAccess === 'boolean') {
    return record.canGrantPortalAccess
  }
  return undefined
}

/** Idle timeout minutes from GET /auth/me (`idle_timeout_minutes` / camelCase). */
function pickIdleTimeoutMinutesFromRecord(
  record: Record<string, unknown>,
): number | undefined {
  const raw = record.idle_timeout_minutes ?? record.idleTimeoutMinutes
  const n = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN
  if (!Number.isFinite(n) || n <= 0) return undefined
  return Math.round(n)
}

function parseMeAccess(raw: unknown): MeMatrixGrant['access'] | null {
  if (typeof raw !== 'string') return null
  const v = raw.trim().toLowerCase()
  if (v === 'none' || v === 'read' || v === 'write') return v
  if (v === 'read_write' || v === 'read-write' || v === 'full') return 'write'
  if (v === 'view' || v === 'readonly') return 'read'
  return null
}

/** Effective matrix summary + synthetic JWT-style keys from GET /auth/me. */
function extractMePermissionMatrix(record: Record<string, unknown>): {
  summary: MeMatrixGrant[]
  keys: string[]
} {
  const summary: MeMatrixGrant[] = []
  const keys: string[] = []

  const pushGrant = (module: string, submodule: string, access: MeMatrixGrant['access']) => {
    if (!module || !submodule) return
    summary.push({ module, submodule, access })
    if (access === 'none') return
    const modKey = module.trim().toLowerCase().replace(/[\s-]+/g, '_')
    const subKey = submodule.trim().toLowerCase().replace(/[\s-]+/g, '_')
    const levels =
      access === 'write' ? (['see', 'read', 'write'] as const) : (['see', 'read'] as const)
    for (const level of levels) {
      if (subKey === 'module') {
        keys.push(`${modKey}_module.${level}`)
      } else {
        keys.push(`${modKey}_${subKey}.${level}`)
      }
    }
    // Classic bridge-style hints (BE also puts these on JWT after re-login)
    if (access === 'read' || access === 'write') {
      keys.push(`${modKey}.view`)
      keys.push(`${modKey}.read`)
    }
    if (access === 'write') {
      keys.push(`${modKey}.write`)
      keys.push(`${modKey}.manage`)
    }
    // Shipments API guards: view | create | update | generate (not operations.view).
    // Matrix may nest under operations/sales → shipments, or a top-level shipments module.
    const isShipmentsModule = modKey === 'shipments'
    const isShipmentsSub =
      (modKey === 'operations' || modKey === 'sales') &&
      (subKey === 'shipments' || subKey === 'shipment' || subKey === 'booking')
    if (isShipmentsModule || isShipmentsSub) {
      if (access === 'read' || access === 'write') keys.push('shipments.view')
      if (access === 'write') {
        keys.push('shipments.create')
        keys.push('shipments.update')
        keys.push('shipments.generate')
        keys.push('shipments.manage')
      }
    }
  }

  const root =
    record.permission_matrix ??
    record.permissionMatrix ??
    record.effective_access ??
    record.access_summary

  const asObj = root && typeof root === 'object' && !Array.isArray(root)
    ? (root as Record<string, unknown>)
    : null

  const list: unknown[] =
    (Array.isArray(root) && root) ||
    (Array.isArray(asObj?.grants) && (asObj!.grants as unknown[])) ||
    (Array.isArray(asObj?.permission_grants) && (asObj!.permission_grants as unknown[])) ||
    (Array.isArray(asObj?.tree) && (asObj!.tree as unknown[])) ||
    (Array.isArray(asObj?.modules) && (asObj!.modules as unknown[])) ||
    []

  for (const row of list) {
    if (!row || typeof row !== 'object') continue
    const r = row as Record<string, unknown>
    const module =
      typeof r.module === 'string'
        ? r.module
        : typeof r.key === 'string'
          ? r.key
          : ''
    const nested =
      (Array.isArray(r.submodules) && r.submodules) ||
      (Array.isArray(r.children) && r.children) ||
      []

    if (nested.length) {
      for (const sub of nested) {
        if (!sub || typeof sub !== 'object') continue
        const s = sub as Record<string, unknown>
        const submodule =
          typeof s.submodule === 'string'
            ? s.submodule
            : typeof s.key === 'string'
              ? s.key
              : ''
        const access =
          parseMeAccess(s.access) ??
          (s.write === true ? 'write' : s.read === true || s.see === true ? 'read' : 'none')
        pushGrant(module, submodule, access)
      }
      continue
    }

    const submodule = typeof r.submodule === 'string' ? r.submodule : ''
    const access =
      parseMeAccess(r.access) ??
      (r.write === true ? 'write' : r.read === true || r.see === true ? 'read' : 'none')
    if (module && submodule) pushGrant(module, submodule, access)
  }

  return { summary, keys: [...new Set(keys)] }
}

function pickWarehouseSummariesFromMe(record: Record<string, unknown>): {
  warehouseId?: string
  assignedWarehouse?: AuthUser['assignedWarehouse']
  allowedWarehouses?: AuthUser['allowedWarehouses']
} {
  const allowedKeys = [
    'warehouses',
    'allowed_warehouses',
    'allowedWarehouses',
    'scoped_warehouses',
    'scopedWarehouses',
  ] as const

  const allowedWarehouses: NonNullable<AuthUser['allowedWarehouses']> = []
  const seen = new Set<string>()

  const push = (raw: unknown) => {
    const row = warehouseSummaryFromRecord(raw)
    if (!row || seen.has(row.id)) return
    seen.add(row.id)
    allowedWarehouses.push(row)
  }

  for (const key of allowedKeys) {
    const list = record[key]
    if (!Array.isArray(list)) continue
    for (const row of list) push(row)
  }

  for (const key of ['warehouse', 'assigned_warehouse', 'assignedWarehouse', 'default_warehouse', 'defaultWarehouse'] as const) {
    push(record[key])
  }

  const idCandidates = [
    record.warehouse_id,
    record.default_warehouse_id,
    record.warehouseId,
    record.defaultWarehouseId,
    record.assigned_warehouse_id,
  ]
  let warehouseId: string | undefined
  for (const c of idCandidates) {
    if (typeof c === 'string' && /^[0-9a-f-]{36}$/i.test(c.trim())) {
      warehouseId = c.trim()
      break
    }
  }

  const assignedWarehouse =
    allowedWarehouses.find((w) => w.id === warehouseId) ??
    allowedWarehouses[0] ??
    (warehouseId ? { id: warehouseId } : undefined)

  if (assignedWarehouse && !warehouseId) {
    warehouseId = assignedWarehouse.id
  }

  return {
    ...(warehouseId ? { warehouseId } : {}),
    ...(assignedWarehouse ? { assignedWarehouse } : {}),
    ...(allowedWarehouses.length ? { allowedWarehouses } : {}),
  }
}

function authMeErrorStatus(err: unknown): number | undefined {
  return (err as { response?: { status?: number } })?.response?.status
}

function authMeErrorMessage(err: unknown): string {
  const data = (err as { response?: { data?: { message?: unknown } } })?.response?.data
  if (!data || typeof data !== 'object') return ''
  const message = (data as { message?: unknown }).message
  if (typeof message === 'string') return message
  if (Array.isArray(message) && typeof message[0] === 'string') return message[0]
  return ''
}

function isSubscriptionBlockedError(err: unknown): boolean {
  const status = authMeErrorStatus(err)
  const message = authMeErrorMessage(err).toLowerCase()
  return status === 403 && message.includes('subscription')
}

export interface AuthContextValue {
  user:             AuthUser | null
  isAuthenticated:  boolean
  isLoading:        boolean
  hasPermission:    (...keys: PermissionKey[]) => boolean
  hasAnyPermission: (...keys: PermissionKey[]) => boolean
  /** Access from JWT matrix keys (`{module}_module.see|read|write`, `{module}.view`, …). */
  hasMatrixModule:  (moduleKey: string, level?: MatrixAccessLevel) => boolean
  /**
   * Tenant `enabled_modules` allow-list from /auth/me (Super Admin Features).
   * Explicit list is authoritative. When omitted, falls back to session grants
   * so Super Admin–disabled modules (keys stripped from the login token) stay hidden.
   * Applies to Tenant Admin too.
   */
  hasEnabledModule: (moduleKey: string) => boolean
  hasRole:          (roleSlug: string) => boolean
  logout:           () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

const DEV_BYPASS_AUTH = import.meta.env.DEV && import.meta.env.VITE_BYPASS_AUTH === 'true'

const DEV_TENANT_ID = '00000000-0000-4000-8000-000000000001'

const MOCK_USER: AuthUser = {
  id:          'dev-user-1',
  name:        'Dev User',
  email:       'dev@kingfisherwings.com',
  tenantId:    DEV_TENANT_ID,
  companyId:   undefined,
  role:        { id: 'dev-role', name: 'Admin', slug: 'admin' },
  permissions: [] as PermissionKey[],
  product:     'KingFisher Tech Gold',
}

/** Parse optional boolean user flags from /auth/me (snake or camel). */
function pickOptionalBool(
  record: Record<string, unknown>,
  ...keys: string[]
): boolean | undefined {
  for (const key of keys) {
    const v = record[key]
    if (v === true || v === 'true' || v === 1 || v === '1') return true
    if (v === false || v === 'false' || v === 0 || v === '0') return false
  }
  return undefined
}

function normalizeAuthUser(raw: unknown, accessToken?: string | null): AuthUser | null {
  if (!raw || typeof raw !== 'object') return null
  let record = raw as Record<string, unknown>

  if (record.data && typeof record.data === 'object' && !Array.isArray(record.data)) {
    record = record.data as Record<string, unknown>
  } else if (record.user && typeof record.user === 'object') {
    record = record.user as Record<string, unknown>
  }

  const id = typeof record.id === 'string' ? record.id : ''
  const email = typeof record.email === 'string' ? record.email : ''
  if (!id && !email) return null

  const roleRaw = record.role
  let role: Role = { id: '', name: '', slug: '' }
  if (typeof roleRaw === 'string') {
    role = { id: roleRaw, name: roleRaw, slug: roleRaw }
  } else if (roleRaw && typeof roleRaw === 'object') {
    const r = roleRaw as Record<string, unknown>
    role = {
      id: typeof r.id === 'string' ? r.id : '',
      name: typeof r.name === 'string' ? r.name : String(r.slug ?? ''),
      slug: typeof r.slug === 'string' ? r.slug : String(r.name ?? ''),
    }
  }

  const first =
    typeof record.first_name === 'string'
      ? record.first_name
      : typeof record.firstName === 'string'
        ? record.firstName
        : ''
  const last =
    typeof record.last_name === 'string'
      ? record.last_name
      : typeof record.lastName === 'string'
        ? record.lastName
        : ''
  const name =
    typeof record.name === 'string' && record.name
      ? record.name
      : [first, last].filter(Boolean).join(' ') || email

  const tenantId =
    resolveTenantIdFromUserLike(record) ||
    tenantIdFromAccessToken(accessToken) ||
    (() => {
      const slug = (role.slug || role.name || '').toLowerCase().replace(/-/g, '_')
      if (
        id &&
        /^[0-9a-f-]{36}$/i.test(id) &&
        (slug.includes('tenant_admin') || slug === 'tenant' || slug.includes('tenant_owner'))
      ) {
        return id
      }
      return ''
    })()

  const companyId =
    resolveCompanyIdFromUserLike(record) ||
    companyIdFromAccessToken(accessToken) ||
    undefined

  const fromMe = normalizePermissionKeys(record.permissions)
  const fromJwt = permissionsFromAccessToken(accessToken)
  const fromStaffFlags = menuKeysFromStaffAccess(record)
  const matrixFromMe = extractMePermissionMatrix(record)
  const matrixMenuBridge = menuKeysFromMatrixPermissions([
    ...fromMe,
    ...fromJwt,
    ...matrixFromMe.keys,
  ])
  const isTenantAdmin =
    isTenantUserManagerRole(role.slug) || isTenantUserManagerRole(role.name)

  // Staff: Tenant Admin functional/visibility flags own coarse `menu_*` when present on
  // /auth/me, but matrix grants (operations_air_export.see → menu_jobs_*) still open routes.
  // JWT role menus alone must not re-open Finance/Ops the admin turned off.
  const permissions = mergeStaffPermissions({
    fromMe: [
      ...fromMe,
      ...normalizePermissionKeys(matrixFromMe.keys),
      ...matrixMenuBridge,
    ],
    fromJwt,
    fromStaffFlags,
    staffFlagsPresent: hasStaffAccessFlags(record),
    isTenantAdmin,
  })

  // undefined = /me omitted the flag (keep login-session value); boolean = trust /me
  const mustChangePassword = hasMustChangePasswordFlag(record)
    ? pickMustChangePassword(record)
    : undefined

  const warehouseFromMe = pickWarehouseSummariesFromMe(record)
  const enabledModules =
    pickEnabledModulesFromRecord(record) ?? enabledModulesFromAccessToken(accessToken)
  const visibleJobTypes = pickVisibleJobTypesFromRecord(record)
  const writableJobTypes = pickWritableJobTypesFromRecord(record)
  const unrestrictedOps = pickUnrestrictedOpsFromRecord(record)
  const canGrantPortalAccess = pickCanGrantPortalAccessFromRecord(record)
  const idleTimeoutMinutes = pickIdleTimeoutMinutesFromRecord(record)
  const canSeeSales = pickOptionalBool(record, 'can_see_sales', 'canSeeSales')
  const canSeeCost = pickOptionalBool(record, 'can_see_cost', 'canSeeCost')
  const canSeeSaleInvoices = pickOptionalBool(
    record,
    'can_see_sale_invoices',
    'canSeeSaleInvoices',
  )
  const canSeePurchaseInvoices = pickOptionalBool(
    record,
    'can_see_purchase_invoices',
    'canSeePurchaseInvoices',
  )
  const canSeeArAp = pickOptionalBool(record, 'can_see_ar_ap', 'canSeeArAp')
  const canSeePayments = pickOptionalBool(record, 'can_see_payments', 'canSeePayments')
  const canSeeBankBalances = pickOptionalBool(
    record,
    'can_see_bank_balances',
    'canSeeBankBalances',
  )

  return {
    id: id || email,
    name,
    email,
    tenantId,
    companyId: companyId || undefined,
    ...warehouseFromMe,
    role,
    permissions,
    product: (record.product as AuthUser['product']) || 'KingFisher Tech Gold',
    mustChangePassword,
    ...(matrixFromMe.summary.length ? { permissionMatrix: matrixFromMe.summary } : {}),
    ...(enabledModules ? { enabledModules } : {}),
    ...(visibleJobTypes !== undefined ? { visibleJobTypes } : {}),
    ...(writableJobTypes !== undefined ? { writableJobTypes } : {}),
    ...(unrestrictedOps !== undefined ? { unrestrictedOps } : {}),
    ...(canGrantPortalAccess !== undefined ? { canGrantPortalAccess } : {}),
    ...(idleTimeoutMinutes !== undefined ? { idleTimeoutMinutes } : {}),
    ...(canSeeSales !== undefined ? { canSeeSales } : {}),
    ...(canSeeCost !== undefined ? { canSeeCost } : {}),
    ...(canSeeSaleInvoices !== undefined ? { canSeeSaleInvoices } : {}),
    ...(canSeePurchaseInvoices !== undefined ? { canSeePurchaseInvoices } : {}),
    ...(canSeeArAp !== undefined ? { canSeeArAp } : {}),
    ...(canSeePayments !== undefined ? { canSeePayments } : {}),
    ...(canSeeBankBalances !== undefined ? { canSeeBankBalances } : {}),
  }
}

/** Hydrate AuthContext from Zustand immediately after login (before /auth/me returns). */
function seedUserFromAuthStore(accessToken: string): AuthUser | null {
  const storeUser = useAuthStore.getState().user
  if (!storeUser) return null

  const roleSlug = resolveAuthRoleSlug(storeUser.role)
  const fromJwt = permissionsFromAccessToken(accessToken)
  const isTenantAdmin = isTenantUserManagerRole(roleSlug)
  const fromStaffFlags = menuKeysFromStaffAccess({ role: roleSlug })
  const permissions = mergeStaffPermissions({
    fromMe: [],
    fromJwt,
    fromStaffFlags,
    // Only treat role-derived menus as authoritative when they actually grant keys
    // (e.g. WAREHOUSE_STAFF → menu_warehouse). Otherwise keep JWT menus until /me.
    staffFlagsPresent: fromStaffFlags.length > 0,
    isTenantAdmin,
  })

  const id = storeUser.id || storeUser.email
  if (!id) return null

  const enabledModules = enabledModulesFromAccessToken(accessToken)

  return {
    id,
    name: storeUser.name || storeUser.email,
    email: storeUser.email,
    tenantId:
      storeUser.tenantId ||
      tenantIdFromAccessToken(accessToken) ||
      resolveSessionTenantIdFromAuth({
        accessToken,
        user: { id, role: roleSlug, tenantId: storeUser.tenantId },
      }) ||
      '',
    companyId: storeUser.companyId || companyIdFromAccessToken(accessToken) || undefined,
    role: {
      id: roleSlug,
      name: storeUser.role || roleSlug,
      slug: roleSlug,
    },
    permissions,
    product: storeUser.product,
    mustChangePassword: storeUser.mustChangePassword,
    ...(enabledModules ? { enabledModules } : {}),
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const accessToken = useAuthStore((s) => s.accessToken)
  const storeLogout = useAuthStore((s) => s.logout)
  const patchSessionUser = useAuthStore((s) => s.patchSessionUser)
  const setIdleTimeoutMinutes = useAuthStore((s) => s.setIdleTimeoutMinutes)
  const setSubscriptionBlocked = useAuthStore((s) => s.setSubscriptionBlocked)
  const [user, setUser]       = useState<AuthUser | null>(DEV_BYPASS_AUTH ? MOCK_USER : null)
  const [isLoading, setLoading] = useState(!DEV_BYPASS_AUTH)
  const lastAccessTokenRef    = useRef<string | null>(null)

  useEffect(() => {
    if (DEV_BYPASS_AUTH) {
      bootstrapLocaleSession('AE')
      return
    }

    if (!accessToken) {
      lastAccessTokenRef.current = null
      setUser(null)
      setLoading(false)
      setSubscriptionBlocked(null)
      clearLocaleSession()
      return
    }

    const seeded = seedUserFromAuthStore(accessToken)
    if (seeded) setUser(seeded)

    if (lastAccessTokenRef.current === accessToken) {
      return
    }
    // Silent JWT refresh already had a token + seeded user — revalidate /me in
    // the background. Do NOT flip isLoading (AuthLoadingGate would unmount the
    // router and wipe in-progress form data). Idle 20‑min logout is unchanged.
    const isSilentTokenRefresh =
      Boolean(lastAccessTokenRef.current) && Boolean(seeded)
    lastAccessTokenRef.current = accessToken

    if (!isSilentTokenRefresh) {
      setLoading(true)
    }
    authService
      .me()
      .then((data) => {
        const normalized = normalizeAuthUser(data, accessToken)
        if (!normalized) {
          setUser(null)
          void storeLogout()
          return
        }
        if (!normalized.tenantId) {
          normalized.tenantId =
            tenantIdFromAccessToken(accessToken) ||
            resolveSessionTenantIdFromAuth({
              accessToken,
              user: {
                id: normalized.id,
                role: normalized.role.slug || normalized.role.name,
                tenantId: normalized.tenantId,
              },
            })
        }
        if (!normalized.companyId) {
          normalized.companyId = companyIdFromAccessToken(accessToken) || undefined
        }
        setUser(normalized)
        setSubscriptionBlocked(null)
        // Keep Zustand in sync so services (user.service) can resolve tenant without AuthContext.
        // Never overwrite a known tenantId with an empty /me payload.
        // Preserve mustChangePassword from login when /me omits the flag.
        // After a successful Set password, never re-force from stale /me or re-login.
        const authSnap = useAuthStore.getState()
        const apiMustChange = normalized.mustChangePassword
        const clearedLocally = hasMustChangePasswordCleared(
          normalized.id,
          normalized.tenantId,
        )
        const nextMustChange = resolveMustChangePassword({
          principalId: normalized.id,
          apiFlag: apiMustChange,
          priorFlag: Boolean(authSnap.user?.mustChangePassword),
          sessionSatisfied:
            Boolean(authSnap.mustChangePasswordSatisfied) || clearedLocally,
        })
        normalized.mustChangePassword = nextMustChange
        // API explicitly cleared the flag — drop durable override.
        if (apiMustChange === false) {
          clearMustChangePasswordClearedMark(normalized.id)
          clearMustChangePasswordClearedMark(normalized.tenantId)
        }
        patchSessionUser({
          id: normalized.id,
          name: normalized.name,
          email: normalized.email,
          role: normalized.role.slug || normalized.role.name || 'TENANT_ADMIN',
          ...(normalized.tenantId ? { tenantId: normalized.tenantId } : {}),
          ...(normalized.companyId ? { companyId: normalized.companyId } : {}),
          mustChangePassword: nextMustChange,
        })
        if (!nextMustChange) {
          useAuthStore.setState({ mustChangePasswordSatisfied: true })
        }
        if (normalized.idleTimeoutMinutes != null) {
          setIdleTimeoutMinutes(normalized.idleTimeoutMinutes)
        }
        bootstrapLocaleSession(pickPreferredCountryCode(data))
      })
      .catch((err) => {
        const seeded = seedUserFromAuthStore(accessToken)
        const status = authMeErrorStatus(err)

        if (isSubscriptionBlockedError(err)) {
          setSubscriptionBlocked(authMeErrorMessage(err) || 'Tenant subscription has expired.')
          if (seeded) setUser(seeded)
          return
        }

        setSubscriptionBlocked(null)

        // Invalid session — sign out. Otherwise keep the login payload so navigation works.
        // Skip if axios already soft-cleared (IDLE_TIMEOUT / refresh failure).
        if (status === 401 || !seeded) {
          setUser(null)
          if (useAuthStore.getState().isAuthenticated) {
            const data = (err as { response?: { data?: unknown } })?.response?.data
            if (isIdleTimeoutAuthError(data)) {
              useAuthStore.getState().forceLogoutDueToInactivity()
            } else {
              void storeLogout()
            }
          }
          return
        }

        setUser(seeded)
      })
      .finally(() => setLoading(false))
  }, [accessToken, storeLogout, patchSessionUser, setIdleTimeoutMinutes, setSubscriptionBlocked])

  const hasPermission    = useCallback((...keys: PermissionKey[]) => {
    if (DEV_BYPASS_AUTH) return true
    if (!user) return false
    // Tenant Admin is the workspace owner — full ERP menus (Quotations, Tariffs, etc.).
    // Staff are gated by menu_* keys from JWT /auth/me (+ visibility flags mapped into menus).
    if (isTenantUserManagerRole(user.role.slug) || isTenantUserManagerRole(user.role.name)) {
      return true
    }
    if (user.permissions.length === 0) return false
    return keys.every((k) => user.permissions.includes(k))
  }, [user])

  const hasAnyPermission = useCallback((...keys: PermissionKey[]) => {
    if (DEV_BYPASS_AUTH) return true
    if (!user) return false
    if (isTenantUserManagerRole(user.role.slug) || isTenantUserManagerRole(user.role.name)) {
      return true
    }
    if (user.permissions.length === 0) return false
    return keys.some((k) => user.permissions.includes(k))
  }, [user])

  const hasEnabledModule = useCallback(
    (moduleKey: string) => {
      if (DEV_BYPASS_AUTH) return true
      if (!user) return false
      const key = moduleKey.trim().toLowerCase()
      // TENANT_ADMIN always keeps parties + vendor services (BE keys: parties, vendor).
      if (
        (isTenantUserManagerRole(user.role.slug) || isTenantUserManagerRole(user.role.name)) &&
        (key === 'vendor' ||
          key === 'vendors' ||
          key === 'support' ||
          key === 'parties')
      ) {
        return true
      }
      // Explicit Super Admin Features allow-list wins when present on the session.
      if (user.enabledModules != null && user.enabledModules.length > 0) {
        return isModuleEnabled(user.enabledModules, moduleKey)
      }
      // Allow-list omitted: infer from the login token (not FE staff-flag menu bridges),
      // so SA-disabled modules whose keys were stripped from the JWT stay hidden.
      const jwtPerms = permissionsFromAccessToken(accessToken)
      const grantPerms = jwtPerms.length > 0 ? jwtPerms : user.permissions
      if (grantPerms.length > 0) {
        return sessionAllowsTenantModule(grantPerms, moduleKey)
      }
      return true
    },
    [user, accessToken],
  )

  const hasMatrixModule = useCallback(
    (moduleKey: string, level: MatrixAccessLevel = 'see') => {
      if (DEV_BYPASS_AUTH) return true
      if (!user) return false
      if (!isModuleEnabled(user.enabledModules, moduleKey)) return false
      if (isTenantUserManagerRole(user.role.slug) || isTenantUserManagerRole(user.role.name)) {
        return true
      }
      return hasMatrixModuleAccess(user.permissions, moduleKey, level)
    },
    [user],
  )

  const hasRole = useCallback((slug: string) => {
    if (DEV_BYPASS_AUTH) return true
    if (!user?.role) return false
    const normalize = (v: string) => v.toLowerCase().replace(/-/g, '_')
    const target = normalize(slug)
    if (user.role.slug && normalize(user.role.slug) === target) return true
    if (user.role.name && normalize(user.role.name) === target) return true
    return false
  }, [user])

  const logout = useCallback(async () => {
    await storeLogout()
    setUser(null)
  }, [storeLogout])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    isAuthenticated: DEV_BYPASS_AUTH ? true : !!user,
    isLoading,
    hasPermission,
    hasAnyPermission,
    hasMatrixModule,
    hasEnabledModule,
    hasRole,
    logout,
  }), [user, isLoading, hasPermission, hasAnyPermission, hasMatrixModule, hasEnabledModule, hasRole, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
