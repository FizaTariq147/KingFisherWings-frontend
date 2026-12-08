import { useState, useRef, useEffect } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Eye, EyeOff, Loader2, AlertCircle,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { authService } from '@/features/auth/services/auth.service'
import { erpPostAuthPath } from '@/features/auth/utils/postLoginPath'
import { withAuthThrottleMessage } from '@/features/auth/utils/authThrottleMessage'
import { stripSensitiveSearchParams } from '@/lib/stripSensitiveSearchParams'
import {
  clearInviteTokenSession,
  readInviteTokenFromSearch,
} from '@/lib/inviteTokenSession'
import { wakeApi } from '@/lib/wakeApi'
import { AuthLandingShell } from '@/features/auth/components/AuthLandingShell'
import { AcceptInvitePopup } from '@/features/auth/components/AcceptInvitePopup'
import { LoginPopupFrame, popupInputClass, popupLabelClass, popupSubmitClass } from '@/features/auth/components/LoginPopupFrame'
import { LockedWorkspaceField } from '@/features/auth/components/LockedWorkspaceField'
import {
  readTenantSlugFromSearch,
  withTenantSlugQuery,
} from '@/features/auth/utils/tenantSlugFromQuery'
import { useApplyTheme } from '@/hooks/useApplyTheme'
import { cn } from '@/lib/utils'

function erpHomeFromAuthStore(): string {
  return erpPostAuthPath(useAuthStore.getState().user)
}

// ── Zod schemas — match Swagger LoginDto / TenantLoginDto ─────────────────
const tenantAdminSchema = z.object({
  tenant_slug: z.string().trim().min(1, 'Tenant slug is required'),
  password: z.string().min(1, 'Password is required'),
  remember_me: z.boolean().optional(),
})

const staffSchema = z.object({
  tenant_slug: z.string().trim().min(1, 'Tenant slug is required'),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  remember_me: z.boolean().optional(),
})

type StaffFormValues = z.infer<typeof staffSchema>
type TenantAdminFormValues = z.infer<typeof tenantAdminSchema>
type FormValues = {
  tenant_slug: string
  email?: string
  password: string
  remember_me?: boolean
}
type LoginMode = 'tenant_admin' | 'staff'

function defaultDeviceName(): string {
  return 'Web'
}

function isStaffLoginPath(pathname: string): boolean {
  return pathname === '/staff/login' || pathname === '/login/staff'
}

// ─────────────────────────────────────────────────────────────────────────
// LOGIN MODAL
// ─────────────────────────────────────────────────────────────────────────
function LoginModal({
  open,
  onClose,
  loginMode,
  onLoginModeChange,
  lockedTenantSlug,
  brandLogoUrl,
}: {
  open: boolean
  onClose: () => void
  loginMode: LoginMode
  onLoginModeChange: (mode: LoginMode) => void
  /** From ?tenant_slug= (WordPress portals) — prefill + hide/lock. */
  lockedTenantSlug?: string | null
  /** Tenant logo for popup chrome (embed); falls back to assets/logo.png */
  brandLogoUrl?: string | null
}) {
  const navigate = useNavigate()
  const { loginTenant, loginStaff, isLoading } = useAuthStore()
  const [showPw, setShowPw]   = useState(false)
  const [apiErr, setApiErr]   = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [agreed, setAgreed]   = useState(false)
  const [agreedTouched, setAgreedTouched] = useState(false)

  const [forgotOpen, setForgotOpen]     = useState(false)
  const [forgotSlug, setForgotSlug]     = useState('')
  const [forgotEmail, setForgotEmail]   = useState('')
  const [forgotErr, setForgotErr]       = useState<string | null>(null)
  const [forgotSending, setForgotSending] = useState(false)
  const [forgotSent, setForgotSent]     = useState(false)
  const forgotSlugRef = useRef<HTMLInputElement>(null)
  const forgotInputRef = useRef<HTMLInputElement>(null)
  const slugLocked = Boolean(lockedTenantSlug)

  const schema = loginMode === 'staff' ? staffSchema : tenantAdminSchema

  const { register, handleSubmit, formState: { errors }, watch, reset, setFocus, setValue } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      tenant_slug: lockedTenantSlug || '',
      email: '',
      password: '',
      remember_me: true,
    },
  })

  const slug = watch('tenant_slug')
  const email = watch('email')
  const pv = watch('password')
  useEffect(() => { if (apiErr) setApiErr(null) }, [slug, email, pv, loginMode]) // eslint-disable-line

  useEffect(() => {
    if (!open) return
    if (slugLocked) {
      setValue('tenant_slug', lockedTenantSlug || '', { shouldValidate: true })
      setTimeout(() => setFocus(loginMode === 'staff' ? 'email' : 'password'), 80)
    } else {
      setTimeout(() => setFocus('tenant_slug'), 80)
    }
  }, [open, slugLocked, lockedTenantSlug, loginMode, setFocus, setValue])

  useEffect(() => {
    if (!open) {
      reset({
        tenant_slug: lockedTenantSlug || '',
        email: '',
        password: '',
        remember_me: true,
      })
      setApiErr(null); setStatusMsg(null); setShowPw(false); setAgreed(false); setAgreedTouched(false)
      setForgotOpen(false); setForgotSlug(''); setForgotEmail(''); setForgotErr(null); setForgotSent(false)
    }
  }, [open, reset, lockedTenantSlug])

  useEffect(() => {
    // Clear credentials when switching Company Admin ↔ Staff; keep locked workspace slug.
    reset({
      tenant_slug: lockedTenantSlug || '',
      email: '',
      password: '',
      remember_me: true,
    })
    setApiErr(null)
    setStatusMsg(null)
    setShowPw(false)
  }, [loginMode, reset, lockedTenantSlug])

  useEffect(() => {
    if (forgotOpen) {
      const currentSlug = (watch('tenant_slug') || '').trim()
      const currentEmail = (watch('email') || '').trim()
      setForgotSlug(currentSlug)
      setForgotEmail(loginMode === 'staff' ? currentEmail : '')
      setForgotErr(null)
      setForgotSent(false)
      setTimeout(() => (currentSlug ? forgotInputRef : forgotSlugRef).current?.focus(), 80)
    }
  }, [forgotOpen]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (forgotOpen) setForgotOpen(false)
        else onClose()
      }
    }
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [open, onClose, forgotOpen])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  const onSubmit = async (v: FormValues) => {
    if (isLoading) return
    if (!agreed) { setAgreedTouched(true); return }
    setApiErr(null)

    const parsed =
      loginMode === 'staff' ? staffSchema.safeParse(v) : tenantAdminSchema.safeParse(v)
    if (!parsed.success) {
      const first = parsed.error.issues[0]?.message
      setApiErr(first || 'Please check your credentials.')
      return
    }

    const device_name = defaultDeviceName()
    setStatusMsg('Waking API (Render free tier can take up to ~90s)…')
    const awake = await wakeApi(90_000)
    setStatusMsg(awake ? 'Signing in…' : 'API still cold — signing in with retries…')

    if (loginMode === 'staff') {
      const values = parsed.data as StaffFormValues
      await loginStaff({
        tenant_slug: values.tenant_slug,
        email: values.email,
        password: values.password,
        ...(values.remember_me ? { remember_me: true } : {}),
        device_name,
      })
    } else {
      const values = parsed.data as TenantAdminFormValues
      await loginTenant({
        tenant_slug: values.tenant_slug,
        password: values.password,
        ...(values.remember_me ? { remember_me: true } : {}),
        device_name,
      })
    }
    setStatusMsg(null)
    const s = useAuthStore.getState()
    if (s.isAuthenticated) {
      onClose()
      navigate(erpHomeFromAuthStore())
    } else {
      setApiErr(s.error ?? 'Incorrect credentials. Please try again.')
    }
  }

  const handleForgotSend = async () => {
    const tenant_slug = forgotSlug.trim()
    const email = forgotEmail.trim().toLowerCase()
    if (tenant_slug.length < 2) {
      setForgotErr('Workspace username is required.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setForgotErr('Enter a valid staff email address.')
      return
    }
    setForgotErr(null)
    setForgotSending(true)
    try {
      await authService.forgotPassword({ tenant_slug, email })
      setForgotSent(true)
    } catch (err) {
      const ax = err as { response?: { data?: { message?: string | string[] } }; message?: string }
      const msg = ax.response?.data?.message
      const detail = Array.isArray(msg)
        ? String(msg[0] || '')
        : typeof msg === 'string'
          ? msg
          : ax.message || 'Could not send reset email.'
      setForgotErr(withAuthThrottleMessage(err, detail))
    } finally {
      setForgotSending(false)
    }
  }

  if (!open) return null

  return (
    <>
      <LoginPopupFrame title="Admin Sign In" onClose={onClose} compact logoUrl={brandLogoUrl}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-2.5">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--color-neutral-100)] p-0.5">
            <button
              type="button"
              onClick={() => onLoginModeChange('tenant_admin')}
              className={cn(
                'rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors',
                loginMode === 'tenant_admin'
                  ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                  : 'bg-transparent text-[var(--color-neutral-500)]',
              )}
            >
              Company Admin
            </button>
            <button
              type="button"
              onClick={() => onLoginModeChange('staff')}
              className={cn(
                'rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors',
                loginMode === 'staff'
                  ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                  : 'bg-transparent text-[var(--color-neutral-500)]',
              )}
            >
              Staff / User
            </button>
          </div>

          {slugLocked ? (
            <div>
              <input type="hidden" {...register('tenant_slug')} />
              <LockedWorkspaceField slug={lockedTenantSlug || ''} />
            </div>
          ) : (
            <div>
              <label htmlFor="kf-tenant-slug" className={popupLabelClass}>Username</label>
              <input
                id="kf-tenant-slug"
                type="text"
                autoComplete="off"
                placeholder="username"
                disabled={isLoading}
                aria-invalid={!!errors.tenant_slug}
                {...register('tenant_slug')}
                className={popupInputClass}
              />
              {errors.tenant_slug && (
                <p role="alert" className="mt-1 flex items-center gap-1 text-[11px] text-red-500">
                  <AlertCircle size={11} />{errors.tenant_slug.message}
                </p>
              )}
            </div>
          )}

          {loginMode === 'staff' && (
            <div>
              <label htmlFor="kf-email" className={popupLabelClass}>Email</label>
              <input
                id="kf-email"
                type="email"
                autoComplete="off"
                placeholder="user email"
                disabled={isLoading}
                aria-invalid={!!errors.email}
                {...register('email')}
                className={popupInputClass}
              />
              {errors.email && (
                <p role="alert" className="mt-1 flex items-center gap-1 text-[11px] text-red-500">
                  <AlertCircle size={11} />{errors.email.message}
                </p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="kf-pw" className={popupLabelClass}>Password</label>
            <div className="relative">
              <input
                id="kf-pw"
                type={showPw ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder={loginMode === 'staff' ? 'temporary password' : 'password'}
                disabled={isLoading}
                aria-invalid={!!errors.password}
                {...register('password')}
                className={`${popupInputClass} pr-10 [&::-ms-reveal]:hidden`}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-[calc(50%+2px)] -translate-y-1/2 text-[var(--color-neutral-400)] hover:text-[var(--color-neutral-600)]"
              >
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {errors.password && (
              <p role="alert" className="mt-1 flex items-center gap-1 text-[11px] text-red-500">
                <AlertCircle size={11} />{errors.password.message}
              </p>
            )}
            <button
              type="button"
              onClick={() => setForgotOpen(true)}
              className="mt-1 ml-auto block text-[12px] font-medium text-[var(--color-info-500)] hover:underline"
            >
              Forgot password?
            </button>
          </div>

          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              disabled={isLoading}
              className="h-4 w-4 rounded border-[var(--color-neutral-300)] accent-[var(--btn-primary-bg)]"
              {...register('remember_me')}
            />
            <span className="text-[12.5px] text-[var(--color-neutral-600)]">Remember me on this device</span>
          </label>

          <label className="flex items-start gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => { setAgreed(e.target.checked); setAgreedTouched(true) }}
              className="mt-0.5 h-4 w-4 rounded border-[var(--color-neutral-300)] accent-[var(--btn-primary-bg)]"
            />
            <span className="text-[12px] leading-snug text-[var(--color-neutral-600)]">
              I agree to the{' '}
              <Link
                to="/usage-policy"
                className="font-semibold text-[var(--color-neutral-900)] hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                usage policy
              </Link>
              {' '}and{' '}
              <Link
                to="/privacy-policy"
                className="font-semibold text-[var(--color-neutral-900)] hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                privacy policy
              </Link>
            </span>
          </label>
          {agreedTouched && !agreed && (
            <p role="alert" className="flex items-center gap-1 text-[11px] text-red-500">
              <AlertCircle size={11} />You must agree before continuing.
            </p>
          )}

          {statusMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-[var(--color-neutral-200)] bg-[var(--color-neutral-100)] px-3 py-2.5 text-[12px] text-[var(--color-neutral-600)]">
              <Loader2 size={14} className="mt-0.5 shrink-0 animate-spin" /><span>{statusMsg}</span>
            </div>
          )}
          {apiErr && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[var(--color-danger-100)] bg-[var(--color-danger-50)] px-3 py-2.5 text-[12px] text-[var(--color-danger-700)]"
            >
              <AlertCircle size={14} className="mt-0.5 shrink-0" /><span>{apiErr}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            aria-busy={isLoading}
            className={popupSubmitClass}
          >
            {isLoading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </LoginPopupFrame>

      {forgotOpen && (
        <LoginPopupFrame title="Forgot Password" onClose={() => setForgotOpen(false)} logoUrl={brandLogoUrl}>
          {forgotSent ? (
            <div className="rounded-lg border border-[var(--dash-tone-success-ring)] bg-[var(--dash-tone-success-bg)] px-3.5 py-3 text-[12.5px] text-[var(--dash-tone-success-text)]">
              If an account exists for that email, a reset link has been sent. Open the link to set a
              new password, then sign in.
            </div>
          ) : (
            <>
              <p className="mb-2 text-[12px] text-[var(--color-neutral-500)]">
                Staff password reset emails a link. Company Admin passwords are managed separately —
                contact platform support if you need that reset.
              </p>
              <label htmlFor="kf-forgot-slug" className={popupLabelClass}>Workspace username</label>
              <input
                id="kf-forgot-slug"
                ref={forgotSlugRef}
                type="text"
                autoComplete="organization"
                placeholder="username"
                value={forgotSlug}
                readOnly={slugLocked}
                disabled={forgotSending}
                onChange={(e) => setForgotSlug(e.target.value)}
                className={popupInputClass}
              />
              <label htmlFor="kf-forgot-email" className={`${popupLabelClass} mt-2.5`}>Email</label>
              <input
                id="kf-forgot-email"
                ref={forgotInputRef}
                type="email"
                placeholder="staff email"
                value={forgotEmail}
                disabled={forgotSending}
                onChange={(e) => setForgotEmail(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') void handleForgotSend() }}
                className={popupInputClass}
              />
              {forgotErr && (
                <p role="alert" className="mt-1.5 flex items-center gap-1 text-[11px] text-red-500">
                  <AlertCircle size={11} />{forgotErr}
                </p>
              )}
              <button
                type="button"
                onClick={() => void handleForgotSend()}
                disabled={forgotSending}
                className={`${popupSubmitClass} mt-4`}
              >
                {forgotSending ? 'Sending…' : 'Send reset link'}
              </button>
            </>
          )}
        </LoginPopupFrame>
      )}
    </>
  )
}

export default function LoginPage() {
  useApplyTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const staffPath = isStaffLoginPath(location.pathname)
  const lockedTenantSlug = readTenantSlugFromSearch(searchParams)
  const loginMode: LoginMode = staffPath ? 'staff' : 'tenant_admin'
  const [brandLogoUrl, setBrandLogoUrl] = useState<string | null>(null)
  const [inviteToken] = useState(() =>
    readInviteTokenFromSearch(window.location.search, 'staff'),
  )

  useEffect(() => {
    if (!lockedTenantSlug) {
      setBrandLogoUrl(null)
      return
    }
    let cancelled = false
    void import('@/features/public-track/services/publicTrack.service')
      .then(({ publicTrackService }) => publicTrackService.embed(lockedTenantSlug))
      .then((cfg) => {
        if (!cancelled && cfg.logoUrl) setBrandLogoUrl(cfg.logoUrl)
      })
      .catch(() => {
        if (!cancelled) setBrandLogoUrl(null)
      })
    return () => {
      cancelled = true
    }
  }, [lockedTenantSlug])
  /** ?admin=1 means Company Admin even when tenant_slug is present (after param is stripped). */
  const preferCompanyAdminRef = useRef(searchParams.get('admin') === '1')
  const [loginOpen, setLoginOpen] = useState(
    () =>
      staffPath ||
      Boolean(lockedTenantSlug) ||
      (searchParams.get('admin') === '1' && !inviteToken),
  )
  const [inviteOpen, setInviteOpen] = useState(() => Boolean(inviteToken))
  const [inviteDone, setInviteDone] = useState(false)

  useEffect(() => {
    if (inviteToken) {
      stripSensitiveSearchParams(searchParams, setSearchParams)
    }
  }, [inviteToken, searchParams, setSearchParams])

  useEffect(() => {
    if (isAuthenticated && !inviteToken) {
      navigate(erpHomeFromAuthStore(), { replace: true })
    }
  }, [isAuthenticated, inviteToken, navigate])

  useEffect(() => {
    if (searchParams.get('admin') === '1' && !inviteToken) {
      setLoginOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('admin')
      setSearchParams(next, { replace: true })
      // Company Admin deep-link — keep /login (preserve tenant_slug).
      if (staffPath) {
        navigate(withTenantSlugQuery('/login', lockedTenantSlug), { replace: true })
      }
    }
  }, [searchParams, setSearchParams, inviteToken, staffPath, navigate, lockedTenantSlug])

  useEffect(() => {
    // WordPress Employee: /login?tenant_slug=… → Staff sign-in with locked slug.
    // Company Admin deep-link (?admin=1) stays on /login with the same locked slug.
    if (inviteToken) return
    if (!lockedTenantSlug) return
    setLoginOpen(true)
    if (staffPath || preferCompanyAdminRef.current) return
    navigate(withTenantSlugQuery('/staff/login', lockedTenantSlug), { replace: true })
  }, [lockedTenantSlug, staffPath, inviteToken, navigate])

  useEffect(() => {
    // Visiting /staff/login opens Staff / User sign-in.
    if (staffPath && !inviteToken) setLoginOpen(true)
  }, [staffPath, inviteToken])

  const closeAdmin = () => {
    setLoginOpen(false)
    if (staffPath) {
      navigate(withTenantSlugQuery('/login', lockedTenantSlug), { replace: true })
    }
  }

  const onLoginModeChange = (mode: LoginMode) => {
    setLoginOpen(true)
    if (mode === 'staff') {
      if (!staffPath) {
        navigate(withTenantSlugQuery('/staff/login', lockedTenantSlug), { replace: true })
      }
      return
    }
    if (staffPath) {
      navigate(withTenantSlugQuery('/login', lockedTenantSlug), { replace: true })
    }
  }

  return (
    <AuthLandingShell
      onAdminClick={() => {
        if (staffPath) {
          navigate(withTenantSlugQuery('/login', lockedTenantSlug), { replace: true })
        }
        setLoginOpen(true)
      }}
      videoOnly={loginOpen || inviteOpen}
    >
      <LoginModal
        open={loginOpen}
        onClose={closeAdmin}
        loginMode={loginMode}
        onLoginModeChange={onLoginModeChange}
        lockedTenantSlug={lockedTenantSlug}
        brandLogoUrl={brandLogoUrl}
      />
      {inviteOpen && inviteToken && (
        <AcceptInvitePopup
          token={inviteToken}
          onClose={() => setInviteOpen(false)}
          onAccepted={() => {
            clearInviteTokenSession('staff')
            setInviteOpen(false)
            setInviteDone(true)
            navigate(withTenantSlugQuery('/staff/login', lockedTenantSlug), { replace: true })
            setLoginOpen(true)
          }}
        />
      )}
      {inviteDone && loginOpen && (
        <p className="sr-only">Invite accepted. Sign in with Staff / User.</p>
      )}
    </AuthLandingShell>
  )
}
