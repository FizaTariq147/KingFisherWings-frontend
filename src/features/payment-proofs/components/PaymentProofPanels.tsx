import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { getVerificationGateMessage } from '@/features/party-verification/utils/normalizePartyVerification';
import { openVerificationGateIfNeeded } from '@/features/party-verification/utils/openVerificationGate';
import { pickValidatedUploadFile, PAYMENT_PROOF_UPLOAD_OPTIONS } from '@/lib/fileUploadValidation';
import type {
  PaymentProof,
  RecordPortalInvoicePaymentDto,
  UploadPaymentProofDto,
} from '../types/paymentProof.types';
import { Badge } from '@/components/ui/Badge';
import { PaymentProofOpenButton } from './PaymentProofOpenButton';
import type { PaymentProofViewer } from '../utils/openPaymentProofFile';

function handleProofVerificationError(err: unknown): boolean {
  const gateMsg = getVerificationGateMessage(err);
  if (!gateMsg) return false;
  const audience = /vendor portal/i.test(gateMsg) ? 'vendor' : 'portal';
  openVerificationGateIfNeeded(err, audience);
  return true;
}

interface PaymentProofUploadFormProps {
  onUpload: (file: File, dto: UploadPaymentProofDto) => Promise<void>;
  disabled?: boolean;
  /** Prefill currency from the open invoice when known. */
  currencyCode?: string;
  /** Remaining balance still due — amount claimed cannot exceed this. */
  remainingAmount?: number;
}

function todayLocalYmd(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Classic proof upload (file required) — staff AP / legacy portal proof-only path. */
export function PaymentProofUploadForm({
  onUpload,
  disabled,
  currencyCode,
  remainingAmount,
}: PaymentProofUploadFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  // Paid amount is user-entered (partial OK); remaining is only a ceiling hint.
  const [amount, setAmount] = useState(() =>
    remainingAmount != null && Number.isFinite(remainingAmount) && remainingAmount > 0
      ? String(Math.round(remainingAmount * 100) / 100)
      : '',
  );
  const [paymentDate, setPaymentDate] = useState(todayLocalYmd);
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const clearFile = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  /** Open the file picker so a selected proof can be replaced in place. */
  const replaceFile = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const submit = async () => {
    if (!file) {
      setError('Choose a file to upload.');
      return;
    }
    setError(null);
    setMessage(null);
    setPending(true);
    try {
      // Allow "1,000.50" style input from copy/paste.
      const amountRaw = amount.trim().replace(/,/g, '');
      if (!amountRaw) {
        setError('Enter the amount paid for this proof.');
        setPending(false);
        return;
      }
      const amountValue = Number(amountRaw);
      if (!Number.isFinite(amountValue) || amountValue <= 0) {
        setError('Amount must be a positive number.');
        setPending(false);
        return;
      }
      if (
        remainingAmount != null &&
        Number.isFinite(remainingAmount) &&
        amountValue > remainingAmount + 0.0001
      ) {
        setError(
          `Amount cannot exceed the remaining balance (${remainingAmount}).`,
        );
        setPending(false);
        return;
      }
      const dateValue = paymentDate.trim();
      if (!dateValue || !/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
        setError('Payment date is required (YYYY-MM-DD).');
        setPending(false);
        return;
      }
      const dto: UploadPaymentProofDto = {
        amount: amountValue,
        payment_date: dateValue,
        ...(reference.trim() ? { reference: reference.trim() } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      };
      await onUpload(file, dto);
      setMessage(
        remainingAmount != null && amountValue < remainingAmount
          ? `Proof uploaded for ${amountValue}. Remaining due will show as ${(remainingAmount - amountValue).toLocaleString()}.`
          : 'Payment proof uploaded.',
      );
      clearFile();
      setAmount('');
      setPaymentDate(todayLocalYmd());
      setReference('');
      setNotes('');
    } catch (err) {
      if (handleProofVerificationError(err)) {
        setError(null);
      } else {
        setError(err instanceof Error ? err.message : 'Upload failed.');
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="space-y-3 rounded-md border border-[var(--color-neutral-200)] p-3">
      <p className="text-sm font-medium text-[var(--color-neutral-800)]">Upload payment proof</p>
      {remainingAmount != null && Number.isFinite(remainingAmount) ? (
        <p className="text-xs text-[var(--color-neutral-500)]">
          Remaining balance: {remainingAmount.toLocaleString()}
          {currencyCode ? ` ${currencyCode}` : ''}. Enter the amount you paid
          (partial payments are allowed).
        </p>
      ) : null}
      <label className="block text-sm">
        <span className="mb-1 block text-xs font-medium text-[var(--color-neutral-600)]">
          Proof file *
        </span>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
          className="block w-full text-sm text-[var(--color-neutral-700)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--color-neutral-100)] file:px-3 file:py-1.5 file:text-sm"
          onChange={(e) => {
            const { file: picked, error: fileError } = pickValidatedUploadFile(
              e.target.files,
              PAYMENT_PROOF_UPLOAD_OPTIONS,
            );
            if (picked) {
              setFile(picked);
              setError(null);
              // Keep input replaceable (same path can be re-chosen after Change file).
              e.target.value = '';
              return;
            }
            if (fileError) setError(fileError);
          }}
        />
      </label>
      {file ? (
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-neutral-700)]">
          <span>
            Selected: <span className="font-medium">{file.name}</span>
          </span>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={disabled || pending}
            onClick={replaceFile}
          >
            Change file
          </Button>
        </div>
      ) : (
        <p className="text-xs text-[var(--color-neutral-400)]">No file chosen</p>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        <Input
          label="Paid amount"
          placeholder="e.g. 100.00"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
        <Input
          label="Payment date"
          type="date"
          value={paymentDate}
          onChange={(e) => setPaymentDate(e.target.value)}
          required
        />
        <Input
          placeholder="Bank reference"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          className="sm:col-span-2"
        />
        <Input
          label="Notes"
          placeholder="Shown with this proof on the invoice and on AR/AP statements"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="sm:col-span-2"
        />
      </div>
      {error ? <p className="text-xs text-[var(--color-danger-600)]">{error}</p> : null}
      {message ? <p className="text-xs text-[var(--color-success-700)]">{message}</p> : null}
      <Button
        type="button"
        size="sm"
        disabled={disabled || pending || !file || !amount.trim() || !paymentDate.trim()}
        onClick={() => void submit()}
      >
        {pending ? 'Uploading…' : 'Upload proof'}
      </Button>
    </div>
  );
}

interface PortalInvoicePaymentFormProps {
  onRecord: (file: File, dto: RecordPortalInvoicePaymentDto) => Promise<void>;
  disabled?: boolean;
  currencyCode?: string;
  remainingAmount?: number;
}

/**
 * Portal customer payment: POST …/payments posts RECEIPT immediately.
 * Proof file is required. Without proof use POST …/payment-proofs (stays unpaid until staff mark-paid).
 */
export function PortalInvoicePaymentForm({
  onRecord,
  disabled,
  currencyCode,
  remainingAmount,
}: PortalInvoicePaymentFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async () => {
    setError(null);
    setMessage(null);
    if (!file) {
      setError('A payment proof file is required to record payment.');
      return;
    }
    const amountRaw = amount.trim();
    if (!amountRaw) {
      setError('Enter the amount paid.');
      return;
    }
    const amountValue = Number(amountRaw);
    if (!Number.isFinite(amountValue) || amountValue <= 0) {
      setError('Amount must be a positive number.');
      return;
    }
    if (
      remainingAmount != null &&
      Number.isFinite(remainingAmount) &&
      amountValue > remainingAmount + 0.0001
    ) {
      setError(`Amount cannot exceed the remaining balance (${remainingAmount}).`);
      return;
    }
    if (!paymentDate.trim()) {
      setError('Payment date is required.');
      return;
    }
    setPending(true);
    try {
      await onRecord(file, {
        amount: amountValue,
        payment_date: paymentDate.trim(),
        ...(reference.trim() ? { reference: reference.trim() } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      const remainingAfter =
        remainingAmount != null && Number.isFinite(remainingAmount)
          ? Math.max(0, remainingAmount - amountValue)
          : null;
      setMessage(
        remainingAfter != null
          ? `Payment recorded for ${amountValue.toLocaleString()}. Balance due is now ${remainingAfter.toLocaleString()}${currencyCode ? ` ${currencyCode}` : ''}.`
          : 'Payment recorded. Balance due has been updated.',
      );
      setFile(null);
      setAmount('');
      setPaymentDate('');
      setReference('');
      setNotes('');
    } catch (err) {
      if (handleProofVerificationError(err)) {
        setError(null);
      } else {
        setError(err instanceof Error ? err.message : 'Could not record payment.');
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="space-y-3 rounded-md border border-[var(--color-neutral-200)] p-3">
      <p className="text-sm font-medium text-[var(--color-neutral-800)]">Record payment</p>
      <p className="text-xs text-[var(--color-neutral-500)]">
        Posts a RECEIPT and updates the invoice balance immediately
        {remainingAmount != null && Number.isFinite(remainingAmount)
          ? ` (remaining ${remainingAmount.toLocaleString()}${currencyCode ? ` ${currencyCode}` : ''})`
          : ''}
        . A bank slip / receipt file is required. To upload proof only (no balance change), use
        Upload proof above.
      </p>
      <Input
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.webp"
        onChange={(e) => {
          const { file: picked, error: fileError } = pickValidatedUploadFile(
            e.target.files,
            PAYMENT_PROOF_UPLOAD_OPTIONS,
          );
          setFile(picked);
          setError(fileError ?? null);
          e.target.value = '';
        }}
      />
      {file ? (
        <p className="text-xs text-[var(--color-neutral-500)]">Attached: {file.name}</p>
      ) : (
        <p className="text-xs text-[var(--color-danger-600)]">Proof file required</p>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        <Input
          label="Amount paid"
          placeholder="e.g. 100.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
        <Input
          label="Payment date"
          type="date"
          value={paymentDate}
          onChange={(e) => setPaymentDate(e.target.value)}
          required
        />
        <Input
          placeholder="Bank reference"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          className="sm:col-span-2"
        />
        <Input
          label="Notes"
          placeholder="Shown on customer statement Description"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="sm:col-span-2"
        />
      </div>
      {error ? <p className="text-xs text-[var(--color-danger-600)]">{error}</p> : null}
      {message ? <p className="text-xs text-[var(--color-success-700)]">{message}</p> : null}
      <Button
        type="button"
        size="sm"
        disabled={disabled || pending || !file}
        onClick={() => void submit()}
      >
        {pending ? 'Recording…' : 'Record payment'}
      </Button>
    </div>
  );
}

export function PaymentProofList({
  proofs,
  onSendEmail,
  onDownload,
  downloadingProofId,
  sendingProofId,
  viewer = 'portal',
}: {
  proofs: PaymentProof[];
  onSendEmail?: (proof: PaymentProof) => void;
  /** Explicit download (e.g. portal invoice proof file API). When omitted, open/view uses stored file URL. */
  onDownload?: (proof: PaymentProof) => void;
  downloadingProofId?: string | null;
  sendingProofId?: string | null;
  /** Auth context for opening stored files (portal customer vs vendor vs staff). */
  viewer?: PaymentProofViewer;
}) {
  if (proofs.length === 0) {
    return <p className="text-sm text-[var(--color-neutral-400)]">No payment proofs yet.</p>;
  }
  return (
    <div className="space-y-2">
      {proofs.map((proof) => (
        <div
          key={proof.id}
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--color-neutral-100)] px-3 py-2 text-sm"
        >
          <div className="min-w-0">
            <p className="font-medium">{proof.fileName || proof.reference || 'Proof'}</p>
            <p className="text-xs text-[var(--color-neutral-500)]">
              {[proof.paymentDate, proof.amount != null ? String(proof.amount) : null]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {proof.status ? (
              <Badge variant="neutral" dot={false}>
                {proof.status.replaceAll('_', ' ')}
              </Badge>
            ) : null}
            {onDownload ? (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={downloadingProofId === proof.id}
                onClick={() => onDownload(proof)}
              >
                {downloadingProofId === proof.id ? 'Downloading…' : 'Download'}
              </Button>
            ) : (
              <PaymentProofOpenButton proof={proof} viewer={viewer} showDownload />
            )}
            {onSendEmail ? (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={sendingProofId === proof.id}
                onClick={() => onSendEmail(proof)}
              >
                {sendingProofId === proof.id ? 'Sending…' : 'Email'}
              </Button>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}
