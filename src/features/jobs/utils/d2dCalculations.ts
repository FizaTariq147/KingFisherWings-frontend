import type {
  D2dAirPackageLine,
  D2dContainerSizeType,
  D2dSeaContainerLine,
  D2dSeaPackageLine,
} from '../types/d2d.types';

/** IATA air volumetric divisor (cm³ → kg). */
export const AIR_VOLUMETRIC_DIVISOR = 6000;

export function airRowVolumetricKg(row: Pick<
  D2dAirPackageLine,
  'length_cm' | 'width_cm' | 'height_cm' | 'pieces'
>): number {
  const l = Number(row.length_cm) || 0;
  const w = Number(row.width_cm) || 0;
  const h = Number(row.height_cm) || 0;
  const pcs = Number(row.pieces) || 0;
  if (l <= 0 || w <= 0 || h <= 0 || pcs <= 0) return 0;
  return (l * w * h * pcs) / AIR_VOLUMETRIC_DIVISOR;
}

export function airRowGrossKg(row: Pick<
  D2dAirPackageLine,
  'pieces' | 'gross_wt_per_piece_kg'
>): number {
  return (Number(row.pieces) || 0) * (Number(row.gross_wt_per_piece_kg) || 0);
}

export function summarizeAirPackages(rows: D2dAirPackageLine[]) {
  let totalPieces = 0;
  let totalGross = 0;
  let totalVol = 0;
  for (const row of rows) {
    totalPieces += Number(row.pieces) || 0;
    totalGross += airRowGrossKg(row);
    totalVol += airRowVolumetricKg(row);
  }
  const chargeable = Math.max(totalGross, totalVol);
  return {
    totalPieces,
    totalGrossWeightKg: round3(totalGross),
    totalVolumetricWeightKg: round3(totalVol),
    chargeableWeightKg: round3(chargeable),
  };
}

export function seaRowCbm(row: Pick<
  D2dSeaPackageLine,
  'length_cm' | 'width_cm' | 'height_cm' | 'packages'
>): number {
  const l = Number(row.length_cm) || 0;
  const w = Number(row.width_cm) || 0;
  const h = Number(row.height_cm) || 0;
  const pkgs = Number(row.packages) || 0;
  if (l <= 0 || w <= 0 || h <= 0 || pkgs <= 0) return 0;
  return (l * w * h * pkgs) / 1_000_000;
}

export function summarizeSeaPackages(rows: D2dSeaPackageLine[]) {
  let totalPackages = 0;
  let totalCbm = 0;
  let totalGross = 0;
  for (const row of rows) {
    totalPackages += Number(row.packages) || 0;
    totalCbm += seaRowCbm(row);
    totalGross += Number(row.gross_weight_kg) || 0;
  }
  const weightTons = totalGross / 1000;
  const chargeableWm = Math.max(totalCbm, weightTons);
  return {
    totalPackages,
    totalCbm: round3(totalCbm),
    totalGrossWeightKg: round3(totalGross),
    chargeableRevenueTons: round3(chargeableWm),
  };
}

export function teusForSize(
  size: D2dContainerSizeType,
  qty = 1,
  teuPerUnit?: number | null,
): number {
  const n = Number(qty) || 0;
  if (teuPerUnit != null && Number.isFinite(Number(teuPerUnit))) {
    return Number(teuPerUnit) * n;
  }
  const s = String(size ?? '')
    .trim()
    .toUpperCase();
  switch (s) {
    case '20GP':
    case '20RF':
      return 1 * n;
    case '40GP':
    case '40HC':
    case '40RF':
    case 'OT':
    case 'FR':
      return 2 * n;
    case '45HC':
      return 2.25 * n;
    default:
      break;
  }
  if (s.startsWith('20')) return 1 * n;
  if (s.startsWith('45')) return 2.25 * n;
  if (s.startsWith('40') || s.includes('OT') || s.includes('FR') || s.includes('FLAT')) {
    return 2 * n;
  }
  return n;
}

export function isReeferSize(size: D2dContainerSizeType): boolean {
  const s = String(size ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (!s) return false;
  return (
    s.includes('RF') ||
    s.includes('REEFER') ||
    s.includes('RH') ||
    s.includes('RFR') ||
    s.includes('NOR')
  );
}

export function summarizeSeaContainers(
  rows: D2dSeaContainerLine[],
  teuByCode?: Map<string, number>,
) {
  let totalContainers = 0;
  let totalTeus = 0;
  let totalGross = 0;
  for (const row of rows) {
    const qty = Number(row.quantity) || 0;
    totalContainers += qty;
    const code = String(row.size_type ?? '')
      .trim()
      .toUpperCase();
    const teu = teuByCode?.get(code) ?? teuByCode?.get(String(row.size_type ?? '').trim());
    totalTeus += teusForSize(row.size_type, qty, teu);
    totalGross += (Number(row.estimated_cargo_weight_kg) || 0) * qty;
  }
  return {
    totalContainers,
    totalTeus: round3(totalTeus),
    totalGrossCargoWeightKg: round3(totalGross),
  };
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function newLocalId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
