// ── Permission keys — must match backend JWT payload exactly ──────────────
export type PermissionKey =
  | 'menu_dashboard'
  | 'menu_customers'
  | 'menu_quotations'
  | 'menu_jobs_air_export'
  | 'menu_jobs_sea_export'
  | 'menu_jobs_sea_import'
  | 'menu_documentation'
  | 'menu_finance'
  | 'menu_vendors'
  | 'menu_accounts'
  | 'menu_nvocc'
  | 'menu_hr'
  | 'menu_warehouse'
  | 'menu_masters'
  | 'menu_reports'
  | 'menu_settings'
  | 'menu_management'
  | 'menu_sales'
  // NVOCC action permissions (backend Guards)
  | 'nvocc.read'
  | 'nvocc.manage'
  // Documentation action permissions (backend Guards)
  | 'documentation.read'
  | 'documentation.manage'
  | 'documentation.edi.read'
  | 'documentation.edi.submit'
  | 'documentation.upload'
  | 'documentation.mpci'
  // GL action permissions (backend Guards)
  | 'gl.manage_coa'
  | 'gl.view_coa'
  | 'gl.manage_vouchers'
  | 'gl.view_vouchers'
  | 'gl.manage_payments'
  | 'gl.view_payments'
  | 'gl.manage_cheques'
  | 'gl.view_cheques'
  | 'gl.manage_bank_recon'
  | 'gl.view_aging'
  | 'gl.post'
  | 'gl.view_reports'
  | 'gl.view_mis'
  // Customer portal admin (Parties → )
  | 'portal.manage_users'
  | 'portal.manage_permissions'
  | 'quotations.service_catalog.manage'
  | 'quotations.negotiate'
  | 'invoices.review_payment_proofs'
  // Shipments (Fresa booking / HBL) — backend Guards on /shipments
  | 'shipments.view'
  | 'shipments.create'
  | 'shipments.update'
  | 'shipments.generate'
  | 'shipments.delete'
  | 'shipments.manage'
  /** Accounts aggregate jobs list — GET /jobs/accounts */
  | 'jobs.accounts.view'
  | 'finance.accounts.view'
  /**
   * Transport-only handoff assignee queue — GET /jobs scoped to ops_user_id=me.
   * Do not pair with operations_*.see job-type grants.
   */
  | 'jobs.transport.handoff'
  | 'transport.handoff'
  // Quote Requests Integration (website KFPP bridge)
  | 'integrations.quote_requests.view'
  | 'integrations.quote_requests.manage_connection'
  | 'integrations.quote_requests.sync'
  | 'integrations.quote_requests.update_status'
  | (string & {})

export interface Permission {
  key: PermissionKey
  label: string
}

export interface Role {
  id: string
  name: string
  slug: string
}

export interface AuthUser {
  id: string
  name: string
  email: string
  tenantId: string
  companyId?: string
  /**
   * Assigned / default warehouse from GET /auth/me when the API provides it
   * (warehouse_id, default_warehouse_id, etc.). Used to auto-fill WMS forms.
   */
  warehouseId?: string
  /** Nested warehouse row from GET /auth/me when the API embeds code/name. */
  assignedWarehouse?: {
    id: string
    code?: string
    name?: string
  }
  /** Optional scoped warehouse list from GET /auth/me for warehouse staff. */
  allowedWarehouses?: Array<{
    id: string
    code?: string
    name?: string
  }>
  role: Role
  permissions: PermissionKey[]
  product: 'KingFisher Tech Gold' | 'KingFisher Tech Global' | 'KingFisher Tech App' | 'KingFisher Tech Analytics'
  /** Staff with a temporary password must set their own before using the app. */
  mustChangePassword?: boolean
  /**
   * Optional effective matrix summary from GET /auth/me (access per module/submodule).
   * Bridged classic codes still live in `permissions` after re-login.
   */
  permissionMatrix?: Array<{
    module: string
    submodule: string
    access: 'none' | 'read' | 'write'
  }>
  /**
   * Tenant allow-list from GET /auth/me (Super Admin Features → enabled_modules).
   * When present, membership is required. When omitted, UI falls back to JWT grants
   * so Super Admin–disabled modules do not remain in the sidebar.
   */
  enabledModules?: string[]
  /**
   * Ops job-type scope from GET /auth/me / permission matrix.
   * null = unrestricted; [] = none; string[] = allowed job types.
   */
  visibleJobTypes?: string[] | null
  /**
   * Job types the user may create (write). Prefer over visibleJobTypes for create wizards.
   * null = unrestricted; [] = none; string[] = writable types.
   */
  writableJobTypes?: string[] | null
  /** When true, ops departments are not filtered by visible_job_types. */
  unrestrictedOps?: boolean
  /** Only TENANT_ADMIN may set party portal_access (from GET /auth/me). */
  canGrantPortalAccess?: boolean
  /** Idle logout window from GET /auth/me (`idle_timeout_minutes`). */
  idleTimeoutMinutes?: number
  /**
   * Job costing visibility from GET /auth/me (User.can_see_sales / can_see_cost).
   * Tenant Admin / unrestricted → treat as both in costing helpers.
   */
  canSeeSales?: boolean
  canSeeCost?: boolean
  /**
   * Staff invoice list/mutate side flags from GET /auth/me
   * (User.can_see_sale_invoices / can_see_purchase_invoices).
   * Independent of costing can_see_sales / can_see_cost. Legacy can_see_invoices is not the gate.
   */
  canSeeSaleInvoices?: boolean
  canSeePurchaseInvoices?: boolean
  /**
   * Accounts AR/AP aging visibility from GET /auth/me (`can_see_ar_ap`).
   * Opens Accounts hub + aging/open-items; scoped by sale vs purchase flags when set.
   */
  canSeeArAp?: boolean
  /** GET /auth/me `can_see_payments` — Payments (AR/AP) tile (not full COA). */
  canSeePayments?: boolean
  /** GET /auth/me `can_see_bank_balances` — Cheques / PDC / bank reconciliation tiles. */
  canSeeBankBalances?: boolean
}

// Decoded JWT payload shape from NestJS backend
export interface JWTPayload {
  sub: string
  email: string
  name: string
  tenantId: string
  companyId?: string
  roleId: string
  roleName: string
  roleSlug: string
  permissions: PermissionKey[]
  product: AuthUser['product']
  iat: number
  exp: number
}