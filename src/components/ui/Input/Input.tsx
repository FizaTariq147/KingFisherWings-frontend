import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '../../../lib/utils';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, required, className, id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
    return (
      <div className="flex flex-col gap-1">
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs font-medium text-[var(--color-neutral-600)]"
          >
            {label}
            {required ? <span className="text-[var(--color-danger-500)]"> *</span> : null}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          className={cn(
            'h-9 w-full rounded-md border border-[var(--fresa-border,#C9D3DF)] bg-[var(--color-bg,#FFFFFF)] px-3 text-sm text-[var(--color-neutral-800)] placeholder:text-[var(--color-neutral-400)] transition-colors',
            'focus:outline-none focus:border-[var(--color-primary-500)] focus:ring-1 focus:ring-[var(--color-primary-500)]',
            error && 'border-[var(--color-danger-500)] focus:ring-[var(--color-danger-500)]',
            props.disabled && 'bg-[var(--color-neutral-50)] opacity-60 cursor-not-allowed',
            className
          )}
          {...props}
        />
        {error && (
          <p className="text-xs text-[var(--color-danger-500)]">{error}</p>
        )}
        {hint && !error && (
          <p className="text-xs text-[var(--color-neutral-400)]">{hint}</p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';