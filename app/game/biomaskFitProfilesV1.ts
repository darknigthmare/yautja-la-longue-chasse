import type { HunterAppearance, HunterBodyMorphId, HunterHeadStyleId } from "./types";
import type { HunterLayerPlacement } from "./hunterHeadArtV62";
import type { AffineMatrix } from "./hunterRig";
import catalogue from "./data/biomaskFitCatalogueV1.json" with { type: "json" };

/** Local corrections in the 256 × 384 rig, before the animated head matrix.
 * Depth is a 2D layer offset. A different shell profile still needs dedicated art. */
export interface BiomaskFitSettingsV1 {
  offsetX: number;
  offsetY: number;
  scaleX: number;
  scaleY: number;
  rotationDeg: number;
  /** Pivot in the registered mask rectangle (0..1), independent of sprite resolution. */
  pivotU: number;
  pivotV: number;
  depthOffset: number;
}

/** Sparse: only individually adjusted couples are saved, never thousands of fake calibrations. */
export type BiomaskFitProfilesV1 = Record<string, BiomaskFitSettingsV1>;

export const DEFAULT_BIOMASK_FIT_V1: Readonly<BiomaskFitSettingsV1> = Object.freeze({
  offsetX: 0, offsetY: 0, scaleX: 1, scaleY: 1,
  rotationDeg: 0, pivotU: 0.5, pivotV: 0.5, depthOffset: 0,
});

export const BIOMASK_FIT_LIMITS_V1 = {
  offsetX: [-48, 48], offsetY: [-48, 48], scaleX: [0.5, 1.5], scaleY: [0.5, 1.5],
  rotationDeg: [-30, 30], pivotU: [0, 1], pivotV: [0, 1], depthOffset: [-8, 8],
} as const satisfies Record<keyof BiomaskFitSettingsV1, readonly [number, number]>;

const MAX_PROFILES = 12_000;
const record = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);
const segment = (value: string) => encodeURIComponent(value);
const hasFitValues = (value: unknown): value is Record<string, unknown> => record(value) &&
  (Object.keys(DEFAULT_BIOMASK_FIT_V1) as (keyof BiomaskFitSettingsV1)[])
    .some(field => Object.hasOwn(value, field) && typeof value[field] === "number" && Number.isFinite(value[field]));

/** Keep the body morph even when two current sprites share the classic head image. */
export function nativeBiomaskFitKeyV1(maskId: string, morph: HunterBodyMorphId,
  style: HunterHeadStyleId = "reference"): string {
  return `native|${segment(maskId)}|${morph}|${style}`;
}

/** A replaced head and a retargeted body each need their own registration. */
export function modularBiomaskFitKeyV1(maskPartId: string, headPartId: string, variantId: string): string {
  return `modular|${segment(maskPartId)}|${segment(headPartId)}|${segment(variantId)}`;
}

function validKey(key: string): boolean {
  if (key.length > 768) return false;
  if (/^native\|[a-zA-Z0-9%._~-]+\|(classic|elder|super|feral|huntress|young)\|(reference|legacy-clan)$/.test(key)) return true;
  return /^modular\|[a-zA-Z0-9%._~-]+\|[a-zA-Z0-9%._~-]+\|[a-zA-Z0-9%._~-]+$/.test(key);
}

export function normalizeBiomaskFitSettingsV1(source: unknown): BiomaskFitSettingsV1 {
  const result = { ...DEFAULT_BIOMASK_FIT_V1 };
  if (!record(source)) return result;
  for (const key of Object.keys(result) as (keyof BiomaskFitSettingsV1)[]) {
    const value = source[key];
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    const [min, max] = BIOMASK_FIT_LIMITS_V1[key];
    result[key] = Math.min(max, Math.max(min, key === "depthOffset" ? Math.round(value) : value));
  }
  return result;
}

/** Preserve inactive/temporarily unavailable mask settings across loadout and body changes. */
export function normalizeBiomaskFitProfilesV1(source: unknown): BiomaskFitProfilesV1 {
  const result: BiomaskFitProfilesV1 = {};
  if (!record(source)) return result;
  let count = 0;
  for (const [key, settings] of Object.entries(source)) {
    // An empty or corrupt imported record is not an individual calibration.
    if (!validKey(key) || !hasFitValues(settings)) continue;
    result[key] = normalizeBiomaskFitSettingsV1(settings);
    if (++count >= MAX_PROFILES) break;
  }
  return result;
}

/** Shared art registrations apply to NPCs too; fill only after inspecting the actual pair.
 * This first delivery intentionally contains no invented, individually calibrated entries. */
const catalogueProfiles = catalogue.schemaVersion === 1 ? normalizeBiomaskFitProfilesV1(catalogue.profiles) : {};
for (const settings of Object.values(catalogueProfiles)) Object.freeze(settings);
export const BIOMASK_FIT_CATALOGUE_V1: Readonly<BiomaskFitProfilesV1> = Object.freeze(catalogueProfiles);

export function setBiomaskFitV1(profiles: BiomaskFitProfilesV1 | undefined,
  key: string, settings: Partial<BiomaskFitSettingsV1>): BiomaskFitProfilesV1 {
  const next = normalizeBiomaskFitProfilesV1(profiles);
  if (!validKey(key)) return next;
  if (!Object.hasOwn(next, key) && Object.keys(next).length >= MAX_PROFILES) return next;
  next[key] = normalizeBiomaskFitSettingsV1({ ...next[key], ...settings });
  return next;
}

export function resetBiomaskFitV1(profiles: BiomaskFitProfilesV1 | undefined, key: string): BiomaskFitProfilesV1 {
  const next = normalizeBiomaskFitProfilesV1(profiles);
  delete next[key];
  return next;
}

/** Use only when selecting a different complete kit/outfit. Reset and cancel must not merge. */
export function preserveBiomaskFitsV1(previous: HunterAppearance, next: HunterAppearance): HunterAppearance {
  const profiles = normalizeBiomaskFitProfilesV1({ ...previous.biomaskFitsV1, ...next.biomaskFitsV1 });
  return Object.keys(profiles).length ? { ...next, biomaskFitsV1: profiles } : next;
}

export interface ResolvedBiomaskFitV1 {
  key: string;
  settings: BiomaskFitSettingsV1;
  matrix: AffineMatrix;
  /** An adjustment is not an artistic or canonical validation. */
  status: "inherited" | "catalogue" | "adjusted";
}

/** Scale and rotate around the chosen mask pivot, then translate in head-local space. */
export function resolveBiomaskFitV1(key: string, placement: HunterLayerPlacement,
  profiles?: BiomaskFitProfilesV1,
  sharedProfiles: Readonly<BiomaskFitProfilesV1> = BIOMASK_FIT_CATALOGUE_V1): ResolvedBiomaskFitV1 {
  const candidate = validKey(key) && profiles && Object.hasOwn(profiles, key) ? profiles[key] : undefined;
  const personal = hasFitValues(candidate) ? candidate : undefined;
  const shared = validKey(key) && Object.hasOwn(sharedProfiles, key) ? sharedProfiles[key] : undefined;
  const raw = personal ?? (hasFitValues(shared) ? shared : undefined);
  const settings = normalizeBiomaskFitSettingsV1(raw);
  const angle = settings.rotationDeg * Math.PI / 180;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const a = cos * settings.scaleX, b = sin * settings.scaleX;
  const c = -sin * settings.scaleY || 0, d = cos * settings.scaleY;
  const pivotX = placement.x + placement.width * settings.pivotU;
  const pivotY = placement.y + placement.height * settings.pivotV;
  const matrix = {
    a, b, c, d,
    e: settings.offsetX + pivotX - a * pivotX - c * pivotY,
    f: settings.offsetY + pivotY - b * pivotX - d * pivotY,
  };
  return { key, settings, matrix, status: personal ? "adjusted" : raw ? "catalogue" : "inherited" };
}
