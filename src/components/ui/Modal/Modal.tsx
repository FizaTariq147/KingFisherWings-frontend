import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { appType } from '../../../lib/erpTypography';
import { Button } from '../Button';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full' | 'screen';
  /** Use `nested` when this dialog opens over another modal. */
  layer?: 'base' | 'nested';
  /** Override body padding/scroll (e.g. flush map layouts). */
  contentClassName?: string;
  /** Override dialog panel classes (width/height). */
  panelClassName?: string;
}

const sizeMap = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  /** Wide ERP calculator / costing dialogs (Fresa-style) */
  full: 'max-w-[min(96vw,72rem)]',
  /** Near-viewport dialogs (Show All edit, etc.) */
  screen: 'h-[calc(100vh-1rem)] max-h-[calc(100vh-1rem)] w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)]',
};

let openModalCount = 0;

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  layer = 'base',
  contentClassName,
  panelClassName,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    openModalCount += 1;
    document.body.style.overflow = 'hidden';
    return () => {
      openModalCount = Math.max(0, openModalCount - 1);
      if (openModalCount === 0) document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 flex items-center justify-center p-4',
        layer === 'nested' ? 'z-[70]' : 'z-50',
      )}
      role="presentation"
    >
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
            e.preventDefault();
            onClose();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label="Close dialog"
      />
      <div
        className={cn(
          'relative z-10 flex w-full flex-col overflow-hidden rounded-xl bg-[var(--color-bg,#FFFFFF)] text-[var(--color-neutral-800)] shadow-xl',
          size === 'screen'
            ? null
            : size === 'full'
              ? 'max-h-[min(94vh,56rem)]'
              : 'max-h-[min(88vh,40rem)]',
          sizeMap[size],
          panelClassName,
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-modal-title"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--color-neutral-200)] px-6 py-4">
          <h2 id="app-modal-title" className={appType.modalTitle}>
            {title}
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div
          className={cn(
            'min-h-0 flex-1 overflow-y-auto bg-[var(--color-bg,#FFFFFF)] px-6 py-4 text-[var(--color-neutral-800)]',
            contentClassName,
          )}
        >
          {children}
        </div>
        {footer ? (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[var(--color-neutral-200)] px-6 py-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}