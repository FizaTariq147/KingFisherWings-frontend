import { useContext, useMemo, useState, type CSSProperties } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserCog,
  MessageSquare,
  Shapes,
  Plane,
  PlaneLanding,
  Ship,
  FileText,
  Wallet,
  DollarSign,
  Building2,
  UserCircle,
  Settings,
  BarChart3,
  Percent,
  Globe,
  Briefcase,
  Truck,
  Warehouse,
  ClipboardCheck,
  Bike,
  DoorOpen,
  Wrench,
  LogOut,
  Loader2,
  Search,
  ScanBarcode,
  CreditCard,
  Layers,
  Package,
  Link2,
  Activity,
  RotateCcw,
  type LucideIcon,
} from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { useAuthStore } from '@/store/authStore';
import { useSuperAdminAuthStore } from '@/features/superadmin/store/superAdminAuthStore';
import { AuthContext } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { useAppAutoAnimate } from '@/components/motion';
import {
  isOpsUnrestrictedRole,
  isTenantUserManagerRole,
  resolveAuthRoleSlug,
  TENANT_USER_MANAGER_ROLE_SLUGS,
} from '@/features/users/constants/userPermissions';
import {
  hasAnyOpsMatrixGrant,
  hasMatrixSubmoduleAccess,
} from '@/features/users/utils/matrixPermissionAccess';
import { DEPARTMENT_NAV } from '@/features/jobs/config/departmentNav';
import {
  deptAllowedByVisibleJobTypes,
  effectiveVisibleJobTypes,
} from '@/features/jobs/utils/deptAccessFromStaffGrants';
import type { PermissionKey } from '@/types/auth.types';
import { BrandLogo } from '@/features/branding/components/BrandLogo';
import { useBrandLogoUrl } from '@/features/branding/hooks/useBrandLogoUrl';
import { useShellLogout } from './useShellLogout';

interface NavIconStyle {
  bg: string;
  color: string;
}

interface NavItem {
  label: string;
  path: string;
  Icon: LucideIcon;
  permission: PermissionKey | null;
  permissionAny?: PermissionKey[];
  /**
   * Permission-matrix module key from GET /users/permission-matrix (e.g. `wms`, `hr`).
   * Checked against JWT keys like `wms_module.see` — not hardcoded role lists.
   */
  matrixModule?: string;
  /**
   * Ops department submodule (e.g. `air_export`) — requires
   * `operations_air_export.see`, not any `operations_*` grant.
   */
  matrixSubmodule?: string;
  /**
   * Alternate Super Admin `enabled_modules` keys — item shows if any key is enabled
   * (e.g. Shipments when either `shipments` or legacy `operations` is on).
   */
  enabledModuleAny?: string[];
  adminOnly?: boolean;
  iconStyle?: NavIconStyle;
  /** Highlight when pathname starts with this prefix (e.g. sub-routes). */
  activePrefix?: string;
  /** Department key for hub + ?dept= list scoping highlight. */
  deptKey?: string;
  /** Job list prefix highlighted with this department. */
  jobsPath?: string;
}

type NavGroupId = 'workspace' | 'operations' | 'business';

interface NavGroup {
  id: NavGroupId;
  title: string;
  /** Section label + top rule color (matches design snippet). */
  color: string;
  items: NavItem[];
}

const SECTION_COLORS = {
  workspace: '#FF751F',
  operations: '#67E8F9',
  business: '#A3E635',
  tenantAdmin: '#C4B5FD',
  platformAdmin: '#7DD3FC',
} as const;

function SidebarSectionLabel({ title, color }: { title: string; color: string }) {
  return (
    <div className="mx-4 mb-1.5 mt-2.5 flex items-center gap-2">
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      <p
        className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em]"
        style={{ color }}
      >
        {title}
      </p>
      <div className="h-px min-w-0 flex-1" style={{ backgroundColor: color }} />
    </div>
  );
}

const DEFAULT_ICON_STYLE: NavIconStyle = { bg: 'rgba(255, 117, 31, 0.18)', color: '#FF751F' };

function accentTint(color: string, alpha: number): string {
  const hex = color.replace('#', '');
  if (hex.length !== 6) return color;
  const r = Number.parseInt(hex.slice(0, 2), 16);
  const g = Number.parseInt(hex.slice(2, 4), 16);
  const b = Number.parseInt(hex.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function navStyle(color: string): NavIconStyle {
  return { color, bg: accentTint(color, 0.2) };
}

/** One unique accent per nav path — no shared icon colors */
const SIDEBAR_ICON_STYLES: Record<string, NavIconStyle> = {
  '/dashboard': navStyle('#FF751F'),
  '/customers': navStyle('#E879F9'),
  '/vendors': navStyle('#D97706'),
  '/quotations': navStyle('#818CF8'),
  '/management': navStyle('#84CC16'),
  '/jobs/air-export': navStyle('#60A5FA'),
  '/jobs/air-import': navStyle('#38BDF8'),
  '/jobs/sea-export': navStyle('#1E3A8A'),
  '/jobs/sea-import': navStyle('#14B8A6'),
  '/jobs/consolidation': navStyle('#0EA5E9'),
  '/jobs/road-freight': navStyle('#F97316'),
  '/jobs/courier': navStyle('#EA580C'),
  '/jobs/door-to-door-air': navStyle('#0284C7'),
  '/jobs/door-to-door-sea': navStyle('#0D9488'),
  '/customs-clearance': navStyle('#0F766E'),
  '/operations/shipments': navStyle('#2DD4BF'),
  '/sales/enquiries': navStyle('#A78BFA'),
  '/documentation': navStyle('#FACC15'),
  '/finance': navStyle('#059669'),
  '/accounts': navStyle('#22D3EE'),
  '/nvocc': navStyle('#9333EA'),
  '/hr': navStyle('#DB2777'),
  '/reports': navStyle('#DC2626'),
  '/sales': navStyle('#F43F5E'),
  '/settings': navStyle('#64748B'),
  '/masters': navStyle('#A855F7'),
  '/warehouse': navStyle('#0D9488'),
  '/organization': navStyle('#06B6D4'),
  '/parties': navStyle('#CA8A04'),
  '/admin/users': navStyle('#C026D3'),
  '/jobs/reopen-requests': navStyle('#0D9488'),
  '/admin/integrations/quote-requests': navStyle('#7C3AED'),
  '/superadmin/dashboard': navStyle('#0284C7'),
  '/superadmin/companies': navStyle('#B45309'),
  '/superadmin/tenants': navStyle('#4ADE80'),
  '/superadmin/billing': navStyle('#F59E0B'),
  '/superadmin/billing/plans': navStyle('#EAB308'),
  '/superadmin/tech-logs': navStyle('#DC2626'),
  '/settings/billing': navStyle('#10B981'),
};

function productBadge(product?: string): string {
  if (!product) return 'GOLD';
  if (product.includes('Gold')) return 'GOLD';
  if (product.includes('Global')) return 'GLOBAL';
  if (product.includes('Analytics')) return 'ANALYTICS';
  return 'APP';
}

function iconStyleFor(path: string, itemStyle?: NavIconStyle): NavIconStyle {
  return itemStyle ?? SIDEBAR_ICON_STYLES[path] ?? DEFAULT_ICON_STYLE;
}

function SidebarNavIcon({
  path,
  Icon,
  itemStyle,
  active = false,
  size = 'md',
}: {
  path: string;
  Icon: LucideIcon;
  itemStyle?: NavIconStyle;
  active?: boolean;
  size?: 'sm' | 'md';
}) {
  const style = iconStyleFor(path, itemStyle);
  const box = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
  const iconSize = size === 'sm' ? 14 : 16;
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center rounded-lg transition-colors duration-200', box)}
      style={{
        background: active ? accentTint(style.color, 0.28) : style.bg,
        boxShadow: active ? `inset 0 0 0 1px ${accentTint(style.color, 0.45)}` : undefined,
      }}
    >
      <Icon size={iconSize} style={{ color: style.color }} strokeWidth={2.1} aria-hidden="true" />
    </span>
  );
}

function SidebarNavLink({
  path,
  label,
  Icon,
  iconStyle,
  collapsed,
  onNavigate,
  resolveActive,
}: {
  path: string;
  label: string;
  Icon: LucideIcon;
  iconStyle?: NavIconStyle;
  collapsed: boolean;
  onNavigate?: () => void;
  resolveActive?: (isActive: boolean) => boolean;
}) {
  const accent = iconStyleFor(path, iconStyle);

  return (
    <NavLink
      to={path}
      title={collapsed ? label : undefined}
      onClick={onNavigate}
      className={({ isActive }) => {
        const active = resolveActive ? resolveActive(isActive) : isActive;
        return cn(
          'group flex items-center gap-2.5 py-2 text-[13px] transition-all duration-200',
          collapsed
            ? 'mx-2 justify-center rounded-lg px-0'
            : 'mx-2 rounded-lg border-l-[3px] pl-2.5 pr-3',
          active
            ? 'font-medium text-[var(--color-sidebar-text)]'
            : cn(
                'text-[color:var(--color-sidebar-muted)] hover:text-[var(--color-sidebar-text)]',
                collapsed
                  ? 'hover:[background-color:color-mix(in_srgb,var(--nav-accent)_14%,transparent)]'
                  : 'border-transparent hover:[border-left-color:var(--nav-accent)] hover:[background-color:color-mix(in_srgb,var(--nav-accent)_12%,transparent)]',
              ),
        );
      }}
      style={({ isActive }) => {
        const active = resolveActive ? resolveActive(isActive) : isActive;
        const baseStyle = { '--nav-accent': accent.color } as CSSProperties;

        if (active) {
          return collapsed
            ? { ...baseStyle, backgroundColor: accentTint(accent.color, 0.18) }
            : {
                ...baseStyle,
                borderLeftColor: accent.color,
                backgroundColor: accentTint(accent.color, 0.14),
              };
        }

        if (collapsed) return baseStyle;
        return { ...baseStyle, borderLeftColor: 'transparent' };
      }}
    >
      {({ isActive }) => {
        const active = resolveActive ? resolveActive(isActive) : isActive;
        return (
          <>
            <SidebarNavIcon
              path={path}
              Icon={Icon}
              itemStyle={iconStyle}
              active={active}
            />
            {!collapsed && <span className="min-w-0 truncate leading-snug">{label}</span>}
          </>
        );
      }}
    </NavLink>
  );
}

function isDepartmentNavActive(
  item: NavItem,
  pathname: string,
  search: string,
  isActive: boolean,
): boolean {
  if (isActive) return true;
  if (item.activePrefix && pathname.startsWith(item.activePrefix)) return true;
  if (item.jobsPath && pathname.startsWith(item.jobsPath)) return true;
  if (
    item.deptKey === 'customs-clearance' &&
    pathname.startsWith('/customs-clearance')
  ) {
    return true;
  }
  if (item.deptKey && new URLSearchParams(search).get('dept') === item.deptKey) {
    return true;
  }
  return false;
}

function SidebarBrand({
  collapsed,
  product,
}: {
  collapsed: boolean;
  product?: string;
}) {
  // Org profile logo_url → same asset invoices embed via fetchOrganizationLogoBytes.
  const logoSrc = useBrandLogoUrl();
  if (collapsed) {
    return (
      <div className="flex justify-center border-b border-[color:var(--color-sidebar-border)] px-2 py-3">
        <BrandLogo
          logoUrl={logoSrc}
          alt="Company logo"
          className="h-9 w-9 rounded-lg object-contain"
        />
      </div>
    );
  }

  return (
    <div className="border-b border-[color:var(--color-sidebar-border)] px-4 py-4">
      <div className="flex items-start gap-3">
        <BrandLogo
          logoUrl={logoSrc}
          alt="Company logo"
          className="h-10 w-10 shrink-0 rounded-xl bg-[var(--color-sidebar-panel)] object-contain p-1 ring-1 ring-[color:var(--color-sidebar-border)]"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-semibold text-[var(--color-sidebar-text)]">
              FreightNest
            </p>
            <span className="shrink-0 rounded bg-[var(--color-secondary)] px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-white">
              {productBadge(product)}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-[color:var(--color-sidebar-faint)]">
            Freight operations workspace
          </p>
        </div>
      </div>
    </div>
  );
}

const DEPT_ICONS: Record<string, LucideIcon> = {
  'air-export': Plane,
  'air-import': PlaneLanding,
  'sea-export': Ship,
  'sea-import': Ship,
  consolidation: Layers,
  'road-freight': Truck,
  courier: Bike,
  'door-to-door': DoorOpen,
  'customs-clearance': ClipboardCheck,
  'service-job': Wrench,
  nvocc: Building2,
};

const DEPT_ICON_STYLE: Record<string, NavIconStyle> = {
  // Same accent for Air Export / Air Import so they read as one air family.
  'air-export': navStyle('#60A5FA'),
  'air-import': navStyle('#60A5FA'),
  'sea-export': navStyle('#2DD4BF'),
  'sea-import': navStyle('#2DD4BF'),
  consolidation: navStyle('#0EA5E9'),
  'road-freight': navStyle('#F59E0B'),
  courier: navStyle('#EA580C'),
  'door-to-door': navStyle('#0284C7'),
  'customs-clearance': navStyle('#0F766E'),
  'service-job': navStyle('#64748B'),
  nvocc: navStyle('#9333EA'),
};

const DEPT_PERMISSION: Record<
  string,
  {
    permission: PermissionKey;
    permissionAny?: PermissionKey[];
    matrixModule?: string;
    /** Specific ops submodule — Air Export must not unlock Sea / Road / Customs. */
    matrixSubmodule?: string;
  }
> = {
  'air-export': {
    permission: 'menu_jobs_air_export',
    matrixModule: 'operations',
    matrixSubmodule: 'air_export',
  },
  'air-import': {
    permission: 'menu_jobs_air_export',
    matrixModule: 'operations',
    matrixSubmodule: 'air_import',
  },
  'sea-export': {
    permission: 'menu_jobs_sea_export',
    matrixModule: 'operations',
    matrixSubmodule: 'sea_export',
  },
  'sea-import': {
    permission: 'menu_jobs_sea_import',
    matrixModule: 'operations',
    matrixSubmodule: 'sea_import',
  },
  consolidation: {
    permission: 'menu_jobs_sea_export',
    permissionAny: ['menu_jobs_sea_export', 'menu_jobs_sea_import'],
    matrixModule: 'operations',
    matrixSubmodule: 'sea_export',
  },
  'road-freight': {
    permission: 'menu_jobs_air_export',
    matrixModule: 'operations',
    matrixSubmodule: 'road_freight',
  },
  courier: {
    permission: 'menu_jobs_air_export',
    matrixModule: 'operations',
    matrixSubmodule: 'courier',
  },
  'door-to-door': {
    permission: 'menu_jobs_air_export',
    permissionAny: ['menu_jobs_air_export', 'menu_jobs_sea_export'],
    matrixModule: 'operations',
    matrixSubmodule: 'door_to_door',
  },
  'customs-clearance': {
    permission: 'menu_documentation',
    permissionAny: ['menu_documentation'],
    matrixModule: 'operations',
    matrixSubmodule: 'customs_clearance',
  },
  'service-job': {
    permission: 'menu_jobs_air_export',
    matrixModule: 'operations',
    matrixSubmodule: 'service_job',
  },
  nvocc: { permission: 'menu_nvocc', matrixModule: 'nvocc' },
};


const DEPARTMENT_NAV_ITEMS: NavItem[] = DEPARTMENT_NAV.map((dept) => {
  const perm = DEPT_PERMISSION[dept.key];
  return {
    label: dept.label,
    path: dept.hubPath,
    Icon: DEPT_ICONS[dept.key] ?? Package,
    iconStyle: DEPT_ICON_STYLE[dept.key],
    permission: perm?.permission ?? 'menu_jobs_air_export',
    permissionAny: perm?.permissionAny,
    matrixModule: perm?.matrixModule,
    matrixSubmodule: perm?.matrixSubmodule,
    activePrefix: dept.hubPath,
    deptKey: dept.useNativeMenu ? undefined : dept.key,
    jobsPath: dept.useNativeMenu ? undefined : dept.jobsPath,
  };
});

/**
 * matrixModule = Super Admin `enabled_modules` key (backend-validated).
 * Valid: operations, sales, finance, masters, admin, hr, wms, transport,
 * nvocc, documentation, support, logistics.
 */
const WORKSPACE_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', Icon: LayoutDashboard, permission: 'menu_dashboard' },
  {
    label: 'Customer Services',
    path: '/customers',
    Icon: Users,
    permission: 'menu_customers',
    matrixModule: 'support',
  },
  {
    label: 'Parties',
    path: '/parties',
    Icon: Briefcase,
    permission: 'menu_customers',
    matrixModule: 'parties',
    enabledModuleAny: ['parties', 'support'],
    activePrefix: '/parties',
  },
  {
    label: 'Vendor Services',
    path: '/vendors',
    Icon: Truck,
    permission: 'menu_vendors',
    matrixModule: 'vendor',
    enabledModuleAny: ['vendor', 'masters'],
  },
  {
    label: 'Quotations',
    path: '/quotations',
    Icon: MessageSquare,
    permission: 'menu_quotations',
    matrixModule: 'sales',
  },
  {
    label: 'Management',
    path: '/management',
    Icon: Shapes,
    permission: 'menu_management' as PermissionKey,
    matrixModule: 'admin',
  },
];

const OPERATIONS_EXTRA_NAV_ITEMS: NavItem[] = [
  {
    label: 'Documentation',
    path: '/documentation',
    Icon: FileText,
    permission: 'menu_documentation',
    matrixModule: 'documentation',
  },
  {
    label: 'Transport',
    path: '/operations/transport-requests',
    Icon: Truck,
    // BE Guards use transport.view — do not reuse menu_documentation (that leaked the item to docs staff).
    permission: 'transport.view',
    permissionAny: [
      'transport.view',
      'transport.manage',
      'transport.read',
      'transport.see',
      'menu_transport',
    ],
    matrixModule: 'transport',
  },
  {
    label: 'Assigned jobs',
    path: '/jobs/all',
    Icon: ClipboardCheck,
    // Transport handoff-only assignee queue (jobs.transport.handoff) — no ops_*.see grants.
    permission: 'jobs.transport.handoff',
    permissionAny: ['jobs.transport.handoff', 'transport.handoff'],
    matrixModule: 'transport',
  },
  {
    label: 'Ops reports',
    path: '/operations/reports',
    Icon: FileText,
    permission: 'menu_documentation',
    permissionAny: [
      'menu_documentation',
      'menu_finance',
      'menu_jobs_sea_export',
      'menu_jobs_sea_import',
      'menu_jobs_air_export',
    ],
    matrixModule: 'operations',
    enabledModuleAny: ['shipments', 'operations', 'finance'],
  },
  {
    label: 'All Shipments',
    path: '/operations/shipments',
    Icon: Package,
    permission: 'shipments.view',
    permissionAny: [
      'shipments.view',
      'shipments.create',
      'shipments.update',
      'shipments.generate',
      'shipments.manage',
      'menu_documentation',
      'menu_jobs_sea_export',
      'menu_jobs_sea_import',
      'menu_jobs_air_export',
    ],
    matrixModule: 'shipments',
    enabledModuleAny: ['shipments', 'operations'],
  },
  {
    label: 'Barcode scan',
    path: '/jobs/barcode-scan',
    Icon: ScanBarcode,
    permission: 'menu_jobs_air_export',
    permissionAny: [
      'menu_jobs_air_export',
      'menu_jobs_sea_export',
      'menu_jobs_sea_import',
      'menu_documentation',
    ],
    matrixModule: 'operations',
  },
];

const BUSINESS_NAV_ITEMS: NavItem[] = [
  {
    label: 'Finance',
    path: '/finance',
    Icon: Wallet,
    permission: 'menu_finance',
    matrixModule: 'finance',
  },
  {
    label: 'Accounts',
    path: '/accounts',
    Icon: DollarSign,
    // Accounts is not Finance: invoice access (menu_finance) must not unlock GL/AR-AP.
    permission: 'menu_accounts',
    matrixModule: 'accounts',
    // Tenant feature flag only (Super Admin enabled_modules) — not a staff grant.
    enabledModuleAny: ['finance'],
  },
  {
    label: 'HR',
    path: '/hr',
    Icon: UserCircle,
    permission: 'menu_hr',
    matrixModule: 'hr',
    activePrefix: '/hr',
  },
  {
    label: 'Warehouse',
    path: '/warehouse',
    Icon: Warehouse,
    permission: 'menu_warehouse',
    matrixModule: 'wms',
    activePrefix: '/warehouse',
  },
  {
    label: 'Reports',
    path: '/reports/dashboard',
    Icon: BarChart3,
    permission: 'menu_reports',
    activePrefix: '/reports',
  },
  {
    label: 'Sales',
    path: '/sales',
    Icon: Percent,
    permission: 'menu_sales' as PermissionKey,
    matrixModule: 'sales',
  },
  { label: 'Settings', path: '/settings', Icon: Settings, permission: 'menu_settings' },
];

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'workspace',
    title: 'Workspace',
    color: SECTION_COLORS.workspace,
    items: WORKSPACE_NAV_ITEMS,
  },
  {
    id: 'operations',
    title: 'Operations',
    color: SECTION_COLORS.operations,
    items: [...DEPARTMENT_NAV_ITEMS, ...OPERATIONS_EXTRA_NAV_ITEMS],
  },
  {
    id: 'business',
    title: 'Business',
    color: SECTION_COLORS.business,
    items: BUSINESS_NAV_ITEMS,
  },
];

const ADMIN_MASTERS_NAV_ITEM: NavItem = {
  label: 'Masters',
  path: '/masters',
  Icon: Settings,
  permission: null,
  adminOnly: true,
};

const ADMIN_USERS_NAV_ITEM: NavItem = {
  label: 'Users',
  path: '/admin/users',
  Icon: UserCog,
  permission: null,
  adminOnly: true,
};

const ADMIN_ORGANIZATION_NAV_ITEM: NavItem = {
  label: 'Organization',
  path: '/organization',
  Icon: Building2,
  permission: null,
  adminOnly: true,
};

const ADMIN_BILLING_NAV_ITEM: NavItem = {
  label: 'Billing Plans',
  path: '/settings/billing',
  Icon: CreditCard,
  permission: null,
  adminOnly: true,
  activePrefix: '/settings/billing',
};

const ADMIN_QUOTE_REQUESTS_NAV_ITEM: NavItem = {
  label: 'Quote Requests',
  path: '/admin/integrations/quote-requests',
  Icon: Link2,
  permission: null,
  adminOnly: true,
  activePrefix: '/admin/integrations/quote-requests',
};

/** Tenant Admin only — approve/reject staff reopen requests (not Branch Manager). */
const ADMIN_REOPEN_REQUESTS_NAV_ITEM: NavItem = {
  label: 'Reopen requests',
  path: '/jobs/reopen-requests',
  Icon: RotateCcw,
  permission: null,
  adminOnly: true,
  activePrefix: '/jobs/reopen-requests',
};

const SUPER_ADMIN_NAV_ITEMS: NavItem[] = [
  { label: 'Platform', path: '/superadmin/dashboard', Icon: Globe, permission: null },
  { label: 'Companies', path: '/superadmin/companies', Icon: Briefcase, permission: null },
  { label: 'Tenants', path: '/superadmin/tenants', Icon: Building2, permission: null },
  { label: 'Billing', path: '/superadmin/billing', Icon: CreditCard, permission: null, activePrefix: '/superadmin/billing' },
  { label: 'Billing Plans', path: '/superadmin/billing/plans', Icon: Layers, permission: null },
  {
    label: 'Tech Logs',
    path: '/superadmin/tech-logs',
    Icon: Activity,
    permission: null,
    activePrefix: '/superadmin/tech-logs',
  },
];

interface SidebarProps {
  mobile?: boolean;
  onNavigate?: () => void;
}

export function Sidebar({ mobile = false, onNavigate }: SidebarProps) {
  const { sidebarCollapsed } = useUIStore();
  const collapsed = mobile ? false : sidebarCollapsed;
  const location = useLocation();
  const navigate = useNavigate();
  const isSuperAdminArea = location.pathname.startsWith('/superadmin');
  const [moduleQuery, setModuleQuery] = useState('');

  const authCtx = useContext(AuthContext);
  const storeUser = useAuthStore((s) => s.user);
  const isSuperAdmin = useSuperAdminAuthStore((s) => s.isAuthenticated);
  const { handleLogout, loggingOut } = useShellLogout(onNavigate);

  const user = authCtx?.user ?? storeUser;

  const roleSlug =
    resolveAuthRoleSlug(authCtx?.user?.role) || resolveAuthRoleSlug(storeUser?.role);

  const isTenantAdmin =
    isTenantUserManagerRole(roleSlug) ||
    (authCtx ? TENANT_USER_MANAGER_ROLE_SLUGS.some((s) => authCtx.hasRole(s)) : false);
  /** Tenant admin + branch manager — not limited by ops matrix (matches BE). */
  const isOpsUnrestricted =
    Boolean(authCtx?.user?.unrestrictedOps) ||
    isOpsUnrestrictedRole(roleSlug) ||
    isTenantAdmin;

  const visibleGroups = useMemo(() => {
    if (isSuperAdminArea) return [];
    return NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        // Super Admin Features → enabled_modules (applies to Tenant Admin too).
        const enabledKeys =
          item.enabledModuleAny?.length
            ? item.enabledModuleAny
            : item.matrixModule
              ? [item.matrixModule]
              : [];
        if (
          enabledKeys.length > 0 &&
          authCtx &&
          !enabledKeys.some((key) => authCtx.hasEnabledModule(key))
        ) {
          return false;
        }
        if (isTenantAdmin) return true;

        // Ops departments: require the matching submodule family (air / sea / …).
        // Do NOT treat any `operations_*` grant as access to every department.
        // Air export and air import are independent matrix submodules.
        // Matrix grant unlocks the dept; visible_job_types further scopes when set
        // (empty [] with matrix grants derives tokens from those grants).
        if (item.matrixModule && item.matrixSubmodule) {
          // Tenant admin / branch manager / unrestricted_ops: every ops department.
          if (
            isOpsUnrestricted &&
            (item.matrixModule === 'operations' || item.matrixModule === 'nvocc')
          ) {
            return true;
          }
          const perms = authCtx?.user?.permissions ?? [];
          const matrixOk =
            hasMatrixSubmoduleAccess(
              perms,
              item.matrixModule,
              item.matrixSubmodule,
              'see',
            ) ||
            (item.deptKey === 'courier' &&
              hasMatrixSubmoduleAccess(perms, 'operations', 'road_freight', 'see')) ||
            (item.deptKey === 'door-to-door' &&
              (hasMatrixSubmoduleAccess(perms, 'operations', 'air_export', 'see') ||
                hasMatrixSubmoduleAccess(perms, 'operations', 'sea_export', 'see')));
          if (matrixOk) {
            if (authCtx?.user?.unrestrictedOps) return true;
            const effectiveVisible = effectiveVisibleJobTypes(
              authCtx?.user?.visibleJobTypes,
              perms,
            );
            return deptAllowedByVisibleJobTypes(item.deptKey, effectiveVisible);
          }
          // Legacy staff (no ops matrix keys) — fall back to coarse menu_* only.
          if (!hasAnyOpsMatrixGrant(perms)) {
            if (
              !isOpsUnrestricted &&
              !deptAllowedByVisibleJobTypes(
                item.deptKey,
                effectiveVisibleJobTypes(authCtx?.user?.visibleJobTypes, perms),
              )
            ) {
              return false;
            }
            if (item.permissionAny?.length) {
              return item.permissionAny.some((p) => authCtx?.hasPermission(p) ?? false);
            }
            if (item.permission) return authCtx?.hasPermission(item.permission) ?? false;
          }
          return false;
        }

        // Staff visibility: matrixModule / menu_* only.
        // enabledModuleAny is the Super Admin tenant feature gate above — never a staff grant
        // (otherwise Finance matrix see would show Accounts and hit /403).
        if (item.matrixModule) {
          if (authCtx?.hasMatrixModule(item.matrixModule, 'see')) return true;
        }
        if (!item.permission && !item.permissionAny && !item.matrixModule) return true;
        if (item.permissionAny?.length) {
          return item.permissionAny.some((p) => authCtx?.hasPermission(p) ?? false);
        }
        if (!item.permission) return false;
        return authCtx?.hasPermission(item.permission) ?? false;
      }),
    })).filter((group) => group.items.length > 0);
  }, [authCtx, isSuperAdminArea, isTenantAdmin]);

  const flatNavItems = useMemo(() => {
    const items: NavItem[] = [];
    for (const g of visibleGroups) {
      for (const item of g.items) items.push(item);
    }
    return items;
  }, [visibleGroups]);

  const moduleMatches = useMemo(() => {
    const q = moduleQuery.trim().toLowerCase();
    if (!q) return [];
    return flatNavItems.filter((item) => item.label.toLowerCase().includes(q)).slice(0, 6);
  }, [flatNavItems, moduleQuery]);

  const showTenantAdminNav = !isSuperAdminArea && isTenantAdmin;
  const showPlatformNav = isSuperAdminArea && isSuperAdmin;

  const displayName = user?.name ?? 'User';
  const roleName =
    (user as { role?: { name?: string } | string } | null)?.role &&
    typeof (user as { role?: unknown }).role === 'object'
      ? ((user as { role: { name?: string } }).role.name ?? '')
      : typeof (user as { role?: string } | null)?.role === 'string'
        ? String((user as { role: string }).role)
        : '';
  const product = (user as { product?: string } | null)?.product ?? 'KingFisher Tech Gold';

  const [navRef] = useAppAutoAnimate();

  const jumpToModule = (path: string) => {
    setModuleQuery('');
    onNavigate?.();
    navigate(path);
  };

  return (
    <aside
      className={cn(
        'flex h-full flex-col md:h-screen shrink-0 transition-all duration-300',
        collapsed ? 'w-[72px]' : 'w-[min(272px,85vw)] md:w-[272px]',
      )}
      style={{ background: 'var(--color-sidebar-bg)', color: 'var(--color-sidebar-text)' }}
    >
      <SidebarBrand collapsed={collapsed} product={product} />
      {!collapsed && (
        <div className="border-b border-[color:var(--color-sidebar-border)] px-4 pb-4">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--color-sidebar-faint)]"
            />
            <input
              value={moduleQuery}
              onChange={(e) => setModuleQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && moduleMatches[0]) jumpToModule(moduleMatches[0].path);
                if (e.key === 'Escape') setModuleQuery('');
              }}
              placeholder="Jump to module"
              className="h-9 w-full rounded-lg border border-[color:var(--color-sidebar-border)] bg-[var(--color-sidebar-input-bg)] pl-8 pr-3 text-xs text-[var(--color-sidebar-text)] outline-none placeholder:text-[color:var(--color-sidebar-faint)] focus:border-[color:var(--color-sidebar-muted)]"
            />
            {moduleMatches.length > 0 ? (
              <ul className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-[color:var(--color-sidebar-border)] bg-[var(--color-sidebar-panel)] shadow-lg">
                {moduleMatches.map((item) => (
                  <li key={item.path}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-[color:var(--color-sidebar-muted)] hover:bg-[var(--color-sidebar-hover-bg)] hover:text-[var(--color-sidebar-text)]"
                      onClick={() => jumpToModule(item.path)}
                    >
                      <SidebarNavIcon path={item.path} Icon={item.Icon} size="sm" />
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      )}

      <nav
        ref={navRef}
        className="flex-1 overflow-y-auto py-3 scrollbar-none app-nav-stagger"
        aria-label="Main navigation"
      >
        {visibleGroups.map((group) => (
          <div key={group.id} className="mb-2">
            {!collapsed && <SidebarSectionLabel title={group.title} color={group.color} />}
            {group.items.map((item) => (
              <SidebarNavLink
                key={item.path}
                path={item.path}
                label={item.label}
                Icon={item.Icon}
                iconStyle={item.iconStyle}
                collapsed={collapsed}
                onNavigate={onNavigate}
                resolveActive={(isActive) =>
                  isDepartmentNavActive(item, location.pathname, location.search, isActive)
                }
              />
            ))}
          </div>
        ))}

        {showTenantAdminNav && (
          <div className="mb-2">
            {!collapsed && (
              <SidebarSectionLabel title="Tenant Admin" color={SECTION_COLORS.tenantAdmin} />
            )}
            {[
              ADMIN_MASTERS_NAV_ITEM,
              ADMIN_ORGANIZATION_NAV_ITEM,
              ADMIN_USERS_NAV_ITEM,
              ADMIN_REOPEN_REQUESTS_NAV_ITEM,
              ADMIN_QUOTE_REQUESTS_NAV_ITEM,
              ADMIN_BILLING_NAV_ITEM,
            ].map(
              (item) => (
                <SidebarNavLink
                  key={item.path}
                  path={item.path}
                  label={item.label}
                  Icon={item.Icon}
                  iconStyle={item.iconStyle}
                  collapsed={collapsed}
                  onNavigate={onNavigate}
                  resolveActive={(isActive) =>
                    isActive ||
                    Boolean(item.activePrefix && location.pathname.startsWith(item.activePrefix)) ||
                    (item.path === '/organization' && location.pathname.startsWith('/organization'))
                  }
                />
              ),
            )}
          </div>
        )}

        {showPlatformNav && (
          <div className="mb-2">
            {!collapsed && (
              <SidebarSectionLabel title="Platform Admin" color={SECTION_COLORS.platformAdmin} />
            )}
            {SUPER_ADMIN_NAV_ITEMS.map((item) => (
              <SidebarNavLink
                key={item.path}
                path={item.path}
                label={item.label}
                Icon={item.Icon}
                iconStyle={item.iconStyle}
                collapsed={collapsed}
                onNavigate={onNavigate}
                resolveActive={(isActive) =>
                  isActive ||
                  Boolean(item.activePrefix && location.pathname.startsWith(item.activePrefix!))
                }
              />
            ))}
          </div>
        )}
      </nav>

      {user && (
        <div className="border-t border-[color:var(--color-sidebar-border)] p-3">
          {!collapsed ? (
            <>
              <div className="mb-3 flex items-center gap-2.5 rounded-xl bg-[var(--color-sidebar-hover-bg)] px-3 py-2.5">
                <div className="relative shrink-0">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-sidebar-input-bg)] text-sm font-semibold text-[var(--color-sidebar-text)] ring-1 ring-[color:var(--color-sidebar-border)]">
                    {displayName[0]?.toUpperCase() ?? 'U'}
                  </div>
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[var(--color-sidebar-bg)] bg-[var(--color-success-500)]" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[var(--color-sidebar-text)]">
                    {displayName}
                  </p>
                  <p className="truncate text-[10px] uppercase tracking-wide text-[color:var(--color-sidebar-faint)]">
                    {roleName || 'Staff user'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={loggingOut}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[color:var(--color-sidebar-border)] text-sm font-medium text-[color:var(--color-sidebar-muted)] transition-colors hover:bg-[var(--color-sidebar-hover-bg)] hover:text-[var(--color-sidebar-text)] disabled:opacity-60"
              >
                {loggingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
                {loggingOut ? 'Signing out…' : 'Logout'}
              </button>
            </>
          ) : (
            <button
              type="button"
              title="Logout"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg text-[color:var(--color-sidebar-muted)] hover:bg-[var(--color-sidebar-hover-bg)]"
            >
              {loggingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
            </button>
          )}
        </div>
      )}
    </aside>
  );
}
