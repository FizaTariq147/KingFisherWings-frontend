import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { BrandLogo } from '@/features/branding/components/BrandLogo'

/** Centered sign-in popup over the landing hub — surfaces follow light/dark tokens. */
export function LoginPopupFrame({
  title,
  onClose,
  children,
  labelledBy,
  compact = false,
  logoUrl,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  labelledBy?: string
  compact?: boolean
  /** Tenant logo from ?tenant_slug= / embed; falls back to assets/logo.png */
  logoUrl?: string | null
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[color-mix(in_srgb,var(--color-primary-700)_54%,transparent)]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy ?? 'login-popup-title'}
        className={`relative z-10 w-full max-w-[560px] max-h-[92vh] overflow-y-auto rounded-2xl border border-[var(--color-neutral-200)] bg-[var(--color-surface)] text-[var(--color-neutral-800)] shadow-2xl sm:px-10 ${
          compact ? 'px-6 py-5' : 'px-6 py-7'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-full p-1.5 text-[var(--color-neutral-400)] transition hover:bg-[var(--color-neutral-100)] hover:text-[var(--color-neutral-700)]"
        >
          <X size={16} />
        </button>
        <div className={`flex justify-center ${compact ? 'mb-2' : 'mb-3'}`}>
          <BrandLogo
            logoUrl={logoUrl}
            systemOnly={!logoUrl}
            alt="King Fisher Technologies"
            className={compact ? 'h-10 w-auto max-w-[180px] object-contain' : 'h-12 w-auto max-w-[220px] object-contain'}
          />
        </div>
        <p
          id={labelledBy ?? 'login-popup-title'}
          className={`text-center text-[13.5px] font-medium text-[var(--color-neutral-500)] ${compact ? 'mb-3' : 'mb-5'}`}
        >
          {title}
        </p>
        {children}
      </div>
    </div>
  )
}

export const popupInputClass =
  'mt-1 h-10 w-full rounded-md border border-[var(--color-neutral-300)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-neutral-800)] outline-none placeholder:text-[var(--color-neutral-400)] focus:border-[var(--btn-primary-bg)] focus:ring-1 focus:ring-[var(--btn-primary-ring)] disabled:opacity-50'

export const popupLabelClass =
  'block text-[13px] font-medium text-[var(--color-neutral-700)]'

export const popupSubmitClass =
  'mt-2 h-11 w-full rounded-lg bg-[var(--btn-primary-bg)] text-sm font-semibold text-[var(--btn-primary-text)] transition hover:bg-[var(--btn-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60'
