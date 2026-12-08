import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { usePublicTrackEmbed } from '../hooks/usePublicTrack';
import { PublicTrackTimeline } from '../components/PublicTrackTimeline';
import { TrackMapBackground } from '../components/TrackMapBackground';
import { TrackOverlayFrame } from '../components/TrackOverlayFrame';
import { useLiveTrackEnrichment } from '../hooks/useLiveTrackEnrichment';
import { publicTrackService } from '../services/publicTrack.service';
import type { PublicTrackResult } from '../types/publicTrack.types';
import {
  resolveRefFromLocation,
  resolveTenantSlugFromLocation,
} from '../utils/publicTrackContext';
import { isSafeHttpUrl } from '@/lib/safeHttpUrl';
import { toTrackResult } from '../utils/toTrackResult';

/**
 * Public Track & Trace — full-page map background + expandable left overlay.
 * Opened from login Track in a new tab (`/track?ref=…`).
 */
export default function PublicTrackPage() {
  const [searchParams] = useSearchParams();
  const initialTenant = useMemo(
    () => resolveTenantSlugFromLocation(searchParams.toString()),
    [searchParams],
  );
  const initialRef = useMemo(() => resolveRefFromLocation(searchParams.toString()), [searchParams]);

  const [ref, setRef] = useState(initialRef);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PublicTrackResult | null>(null);
  const [pending, setPending] = useState(false);
  const [autoRan, setAutoRan] = useState(false);

  const embed = usePublicTrackEmbed(initialTenant || undefined);

  const branding = embed.data;
  const resolvedTenant = branding?.tenantSlug || initialTenant || undefined;
  const canSearch = ref.trim().length >= 2;

  const clearResult = () => {
    setResult(null);
    setError(null);
  };

  const runLookup = async () => {
    setError(null);
    setPending(true);
    try {
      const raw = await publicTrackService.trackRaw(resolvedTenant, ref.trim());
      setResult(toTrackResult(raw, ref.trim()));
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Lookup failed.');
    } finally {
      setPending(false);
    }
  };

  useEffect(() => {
    if (autoRan || initialRef.trim().length < 2) return;
    setAutoRan(true);
    void runLookup();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- auto-run once when URL ref is present
  }, [autoRan, initialRef]);

  // Live refresh map + timeline (origin → destination + vessel pin).
  useEffect(() => {
    if (!result || ref.trim().length < 2) return;
    const refresh = () => {
      void (async () => {
        try {
          const raw = await publicTrackService.trackRaw(resolvedTenant, ref.trim());
          setResult(toTrackResult(raw, ref.trim()));
        } catch {
          /* keep last good result while polling */
        }
      })();
    };
    const id = window.setInterval(refresh, 15_000);
    return () => window.clearInterval(id);
  }, [result?.reference, ref, resolvedTenant]);

  const liveResult = useLiveTrackEnrichment(result, {
    tenantSlug: resolvedTenant,
    enabled: Boolean(result),
    intervalMs: 30_000,
  });
  const mapResult = liveResult ?? result;

  return (
    <div
      className="flex min-h-[100dvh] flex-col bg-[var(--fresa-page-bg,#F4F6F9)]"
      style={
        branding?.primaryColor
          ? { ['--color-primary' as string]: branding.primaryColor }
          : undefined
      }
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--fresa-border,#C9D3DF)] bg-white px-3 py-2 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          {branding?.logoUrl && isSafeHttpUrl(branding.logoUrl) ? (
            <img
              src={branding.logoUrl}
              alt={branding.companyName ?? 'Company logo'}
              className="h-7 w-auto object-contain"
            />
          ) : null}
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fresa-header-text,#0A2942)]">
            Track &amp; Trace
            {branding?.companyName ? (
              <span className="ms-2 font-medium normal-case tracking-normal text-[#64748b]">
                · {branding.companyName}
              </span>
            ) : null}
          </p>
        </div>
        {result ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => {
              clearResult();
              setRef('');
            }}
          >
            New search
          </Button>
        ) : null}
      </div>

      {/* Full-bleed map; expandable left panel; live route visible on the right */}
      <div className="kf-track-map relative min-h-0 flex-1 overflow-hidden bg-[#0B1220]">
        <TrackMapBackground result={mapResult} showLiveBadge={Boolean(mapResult)} />

        <TrackOverlayFrame>
          {mapResult ? (
            <PublicTrackTimeline
              variant="overlay"
              className="h-full min-h-0"
              result={mapResult}
              pdfSource={{
                kind: 'public',
                ref: mapResult.reference || ref.trim(),
                tenantSlug: resolvedTenant,
              }}
            />
          ) : (
            <div className="track-overlay-scrollbar h-full w-full overflow-y-auto rounded-2xl border border-[var(--track-panel-border,#D8DEE6)] bg-[color-mix(in_srgb,var(--track-panel-bg,#FFFFFF)_88%,transparent)] p-5 shadow-2xl backdrop-blur-md sm:p-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--color-primary-100,#DBEAFE)] text-[var(--color-primary,#2563EB)]">
                <Search size={18} aria-hidden="true" />
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-[var(--track-panel-navy,#0A2942)]">
                Find your shipment
              </h1>
              <p className="mt-1 text-sm text-[var(--track-panel-sub,#64748B)]">
                Search by job, shipment, container, BL, or AWB. Live origin → destination draws on the
                map.
              </p>
              {embed.isError ? (
                <p className="mt-3 text-xs text-neutral-500">
                  Using default branding — workspace could not be resolved from this domain.
                </p>
              ) : null}
              {error ? (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {error}
                </p>
              ) : null}
              <form
                className="mt-5 space-y-3"
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  void runLookup();
                }}
              >
                <Input
                  label="Reference"
                  required
                  value={ref}
                  onChange={(e) => setRef(e.target.value)}
                  placeholder="Job / shipment / container / BL / AWB"
                  hint="Enter the exact reference (e.g. MSCU1000001)"
                />
                <Button type="submit" className="w-full" disabled={pending || !canSearch}>
                  {pending ? 'Searching…' : 'Track'}
                </Button>
              </form>
            </div>
          )}
        </TrackOverlayFrame>
      </div>
    </div>
  );
}
