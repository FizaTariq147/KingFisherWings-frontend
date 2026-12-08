import { useEffect, useState } from 'react';
import { publicTrackService } from '../services/publicTrack.service';
import type { PublicTrackResult } from '../types/publicTrack.types';
import type { LiveTrackingCard } from '../types/liveTracking.types';

function vesselQuery(result: PublicTrackResult): string | undefined {
  return (
    result.liveTracking?.imo ||
    result.liveTracking?.vesselName ||
    result.route?.firstLeg?.imo ||
    result.route?.firstLeg?.vessel ||
    result.route?.legs?.find((l) => l.imo)?.imo ||
    result.route?.legs?.find((l) => l.vessel)?.vessel ||
    result.route?.portOfCall?.find((p) => p.vesselName)?.vesselName ||
    undefined
  );
}

function flightQuery(result: PublicTrackResult): string | undefined {
  return (
    result.liveTracking?.flightNumber ||
    result.flightNumber ||
    result.arrivalFlightNumber ||
    result.route?.firstLeg?.flightNumber ||
    result.route?.legs?.find((l) => l.flightNumber)?.flightNumber ||
    result.route?.portOfCall?.find((p) => p.flightNumber)?.flightNumber ||
    undefined
  );
}

/**
 * Poll public live flight/vessel APIs so the map pin stays live when the
 * tracking body has a vessel/flight name but no (or stale) coordinates.
 */
export function useLiveTrackEnrichment(
  result: PublicTrackResult | null | undefined,
  opts?: { tenantSlug?: string; enabled?: boolean; intervalMs?: number },
): PublicTrackResult | null | undefined {
  const enabled = opts?.enabled !== false;
  const intervalMs = opts?.intervalMs ?? 30_000;
  const [liveCard, setLiveCard] = useState<LiveTrackingCard | null>(null);

  useEffect(() => {
    if (!enabled || !result) {
      setLiveCard(null);
      return;
    }

    let cancelled = false;

    const refresh = async () => {
      const flight = flightQuery(result);
      const vessel = vesselQuery(result);
      try {
        let card: LiveTrackingCard | null = null;
        if (flight) {
          card = await publicTrackService.liveFlight(flight, opts?.tenantSlug);
        } else if (vessel) {
          card = await publicTrackService.liveVessel(vessel, opts?.tenantSlug);
        }
        if (!cancelled && card) setLiveCard(card);
      } catch {
        /* keep previous live card */
      }
    };

    // Always try once — even if coords exist, refresh for fresher AIS/flight.
    void refresh();
    const id = window.setInterval(() => void refresh(), intervalMs);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [
    enabled,
    intervalMs,
    opts?.tenantSlug,
    result?.reference,
    result?.flightNumber,
    result?.arrivalFlightNumber,
    result?.liveTracking?.flightNumber,
    result?.liveTracking?.vesselName,
    result?.liveTracking?.imo,
    result?.route?.firstLeg?.vessel,
    result?.route?.firstLeg?.imo,
    result?.route?.firstLeg?.flightNumber,
  ]);

  if (!result) return result;
  if (!liveCard) return result;

  const lat = liveCard.lat ?? result.currentLat ?? result.liveTracking?.lat;
  const lng = liveCard.lng ?? result.currentLng ?? result.liveTracking?.lng;

  // If enrichment added no coords, still merge card meta onto the existing result.
  if (lat == null || lng == null) {
    return {
      ...result,
      liveTracking: result.liveTracking
        ? { ...result.liveTracking, ...liveCard }
        : liveCard,
    };
  }

  return {
    ...result,
    currentLat: lat,
    currentLng: lng,
    liveTracking: {
      ...(result.liveTracking ?? {}),
      ...liveCard,
      lat,
      lng,
    },
  };
}
