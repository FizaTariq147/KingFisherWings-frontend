import { type ComponentType, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, LogIn, Moon, Package, Shield, Sun } from 'lucide-react'
import loginBg from '@/assets/login-bg.mp4'
import { BrandLogo } from '@/features/branding/components/BrandLogo'
import { useThemeStore } from '@/store/themeStore'

type HubIcon = ComponentType<{ size?: number; className?: string; strokeWidth?: number }>

function HubCard({
  icon: Icon,
  iconTone,
  title,
  description,
  to,
  onClick,
}: {
  icon: HubIcon
  iconTone: 'blue' | 'green' | 'purple'
  title: string
  description: string
  to?: string
  onClick?: () => void
}) {
  const iconToneClass =
    iconTone === 'blue'
      ? 'bg-[var(--dash-tone-info-bg)] text-[var(--dash-tone-info-text)]'
      : iconTone === 'green'
        ? 'bg-[var(--dash-tone-success-bg)] text-[var(--dash-tone-success-text)]'
        : 'bg-[var(--dash-tone-pink-bg)] text-[var(--dash-tone-pink-text)]'
  const className =
    'group flex w-full items-center gap-3 rounded-2xl border border-[var(--color-neutral-200)] bg-[color-mix(in_srgb,var(--color-surface)_92%,transparent)] px-4 py-3.5 text-left shadow-[0_8px_32px_rgba(10,41,66,0.12)] backdrop-blur-md transition hover:bg-[var(--color-surface)] hover:shadow-[0_12px_36px_rgba(10,41,66,0.18)]'
  const inner = (
    <>
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconToneClass}`}
      >
        <Icon size={18} strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-[var(--color-neutral-900)]">
          {title}
        </span>
        <span className="mt-0.5 block text-[12.5px] leading-snug text-[var(--color-neutral-500)]">
          {description}
        </span>
      </span>
      <ChevronRight
        size={18}
        className="shrink-0 text-[var(--color-neutral-400)] transition group-hover:translate-x-0.5 group-hover:text-[var(--color-neutral-600)]"
      />
    </>
  )

  if (to) {
    return (
      <Link to={to} className={className}>
        {inner}
      </Link>
    )
  }

  return (
    <button type="button" onClick={onClick} className={className}>
      {inner}
    </button>
  )
}

/** Shared video hub used by /login, /portal/login, and /vendor/login. */
export function AuthLandingShell({
  onAdminClick,
  children,
  videoOnly = false,
}: {
  onAdminClick: () => void
  children?: ReactNode
  /** Hide hub UI — video + overlay stay visible (e.g. while a login popup is open). */
  videoOnly?: boolean
}) {
  const colorScheme = useThemeStore((s) => s.colorScheme)
  const toggleColorScheme = useThemeStore((s) => s.toggleColorScheme)
  const isDark = colorScheme === 'dark'

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--color-bg)]">
      <video
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-center"
      >
        <source src={loginBg} type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-primary-700)_80%,transparent)_0%,color-mix(in_srgb,var(--color-primary-700)_60%,transparent)_45%,color-mix(in_srgb,var(--color-primary-700)_72%,transparent)_100%)]" />

      <button
        type="button"
        onClick={toggleColorScheme}
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        className="absolute right-4 top-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/25 text-white backdrop-blur-sm transition hover:bg-black/40"
      >
        {isDark ? <Sun size={16} strokeWidth={2.25} /> : <Moon size={16} strokeWidth={2.25} />}
      </button>

      {!videoOnly && (
        <main className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 py-10">
          <div className="w-full max-w-[440px]">
            <div className="mx-auto mb-4 flex w-fit items-center justify-center rounded-2xl border border-[var(--color-neutral-200)] bg-[var(--color-surface)] px-4 py-2.5 shadow-lg">
              <BrandLogo
                systemOnly
                alt="King Fisher Technologies"
                className="h-12 w-auto max-w-[220px] object-contain sm:h-14"
              />
            </div>
            <h1 className="text-center text-[22px] font-semibold tracking-tight text-white sm:text-[24px]">
              KingFisher Wings
            </h1>
            <p className="mt-1 mb-6 text-center text-[13px] text-white/75">
              Seamless logistics management for shipments, invoices, and operations
            </p>

            <div className="mx-auto flex max-w-[440px] flex-col gap-3">
              <HubCard
                icon={LogIn}
                iconTone="blue"
                title="Customer Login"
                description="Track your shipments, quotations, and invoices."
                to="/portal/login"
              />
              <HubCard
                icon={Package}
                iconTone="green"
                title="Vendor Login"
                description="Sign in for invoices, payments, and requests."
                to="/vendor/login"
              />
              <HubCard
                icon={Shield}
                iconTone="purple"
                title="Admin Login"
                description="Staff and Tenant Admin sign-in for the ERP."
                onClick={onAdminClick}
              />
            </div>
          </div>
        </main>
      )}

      {children}
    </div>
  )
}
