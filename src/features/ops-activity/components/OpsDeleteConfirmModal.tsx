import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

export type OpsDeleteKind = 'attachment' | 'link' | 'reference';

const COPY: Record<
  OpsDeleteKind,
  { title: string; confirmLabel: string; description: (label: string) => string }
> = {
  attachment: {
    title: 'Delete attachment?',
    confirmLabel: 'Delete attachment',
    description: (label) =>
      `${label} will be removed from this continuum. Soft-deleted files no longer appear in the list.`,
  },
  link: {
    title: 'Delete link?',
    confirmLabel: 'Delete link',
    description: (label) =>
      `${label} will be removed from this continuum.`,
  },
  reference: {
    title: 'Delete reference?',
    confirmLabel: 'Delete reference',
    description: (label) =>
      `${label} will be removed from this continuum.`,
  },
};

type Props = {
  open: boolean;
  kind: OpsDeleteKind;
  /** Display name shown in the description (file name, link title, ref label). */
  label: string;
  isPending?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

/** System-style danger confirm — same pattern as Party / Job / session revoke popups. */
export function OpsDeleteConfirmModal({
  open,
  kind,
  label,
  isPending,
  onConfirm,
  onClose,
}: Props) {
  const cfg = COPY[kind];
  const display = label.trim() || 'This item';

  return (
    <Modal
      open={open}
      onClose={isPending ? () => {} : onClose}
      title={cfg.title}
      size="sm"
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : null}
            {isPending ? 'Deleting…' : cfg.confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          style={{ background: 'var(--color-danger-100)' }}
          aria-hidden
        >
          <AlertTriangle
            size={18}
            style={{ color: 'var(--color-danger-700)' }}
          />
        </div>
        <p className="text-sm text-[var(--color-neutral-600)] leading-relaxed">
          {cfg.description(display === '—' ? 'This item' : `“${display}”`)}
        </p>
      </div>
    </Modal>
  );
}
