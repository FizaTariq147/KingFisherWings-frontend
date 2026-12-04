import type { OfficialFaceFamily } from './officialFace.types';
import { MEASURED_OFFICIAL_FACES } from './measuredFaces.generated';

const FACES = MEASURED_OFFICIAL_FACES;

const BY_CODE = new Map(FACES.map((face) => [face.code.toUpperCase(), face]));

/**
 * Official HAWB codes are now promoted into measuredFaces (vector redraw from
 * pinned specs). html2canvas faces remain as fallback when a measured face is
 * missing or generation fails.
 */
export function listOfficialMeasuredFaces(): readonly OfficialMeasuredFace[] {
  return FACES;
}

export function getOfficialMeasuredFace(code: string): OfficialMeasuredFace | undefined {
  const needle = code.trim().toUpperCase();
  const hit = BY_CODE.get(needle);
  if (hit) return hit;
  // Collapsed measure duplicates (e.g. …_FORMAT_6_…_REF) resolve to the canonical face.
  if (/_REF$/i.test(needle)) {
    return BY_CODE.get(needle.replace(/_REF$/i, ''));
  }
  return undefined;
}

export function isOfficialMeasuredNativeCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  // Do not treat collapsed `_REF` measure duplicates as separate catalogue natives.
  if (/_REF$/i.test(needle) && !BY_CODE.has(needle)) return false;
  return BY_CODE.has(needle);
}

export function listOfficialMeasuredFacesByFamily(
  family: OfficialFaceFamily,
): OfficialMeasuredFace[] {
  return FACES.filter((face) => face.family === family);
}

export function officialMeasuredReferenceFiles(): string[] {
  return FACES.map((face) => face.referenceFile);
}
