import { isShipId, shipForId, type ShipId } from "../shipCatalogue";

export const SHIP_PAINT_ZONES = ["hull", "banner", "trophyLight"] as const;
type ShipPaintZone = typeof SHIP_PAINT_ZONES[number];
export type ShipPaint = Readonly<Record<ShipPaintZone, string | null>>;
export interface ShipAppearance {
  version: 1;
  byShip: Partial<Record<ShipId, ShipPaint>>;
}

/**
 * Paint recipes using only the three channels already implemented in the
 * 2D renderer and V1 saves. These are cosmetic previews, not ship unlocks
 * or rights to join a faction. The reactor / geometry editor is a separate
 * production task because the current sprites have no detachable nozzle rig.
 */
export const SHIP_LIVERIES_V1: readonly { id: string; label: string; paint: ShipPaint }[] = [
  { id: "original", label: "Livrée d'origine", paint: { hull: null, banner: null, trophyLight: null } },
  { id: "clan-bronze", label: "Bronze du clan", paint: { hull: "#987456", banner: "#8C3D32", trophyLight: "#F9B851" } },
  { id: "night-hunt", label: "Traque nocturne", paint: { hull: "#3A4650", banner: "#382B37", trophyLight: "#83D7E5" } },
  { id: "sand", label: "Chasse du désert", paint: { hull: "#B19058", banner: "#735044", trophyLight: "#F0C78A" } },
  { id: "frost", label: "Sentinelle des glaces", paint: { hull: "#7A95A7", banner: "#274C60", trophyLight: "#A4E8FF" } },
  { id: "volcanic", label: "Cendres volcaniques", paint: { hull: "#514946", banner: "#933D32", trophyLight: "#FF8D55" } },
  { id: "rite", label: "Rite du mausolée", paint: { hull: "#756B5C", banner: "#6E5632", trophyLight: "#D6AC73" } },
] as const;

export const ORIGINAL_SHIP_PAINT: ShipPaint = Object.freeze({
  hull: null,
  banner: null,
  trophyLight: null,
});

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function paintHex(value: unknown): string | null {
  return typeof value === "string" && /^#[a-f0-9]{6}$/i.test(value) ? value.toLowerCase() : null;
}

function normalizePaint(value: unknown): ShipPaint {
  if (!record(value)) return ORIGINAL_SHIP_PAINT;
  return {
    hull: paintHex(value.hull),
    banner: paintHex(value.banner),
    trophyLight: paintHex(value.trophyLight),
  };
}

function hasPaint(paint: ShipPaint): boolean {
  return SHIP_PAINT_ZONES.some(zone => paint[zone] !== null);
}

export function shipPaintMatches(left: ShipPaint, right: ShipPaint): boolean {
  return SHIP_PAINT_ZONES.every(zone => left[zone] === right[zone]);
}

export function isFutureShipAppearance(value: unknown): boolean {
  return record(value) && typeof value.version === "number" && value.version > 1;
}

export function normalizeShipAppearance(value: unknown): ShipAppearance | undefined {
  if (!record(value) || value.version !== 1 || !record(value.byShip)) return undefined;
  const byShip: ShipAppearance["byShip"] = {};
  for (const [id, candidate] of Object.entries(value.byShip)) {
    if (!isShipId(id) || !shipForId(id).selectable) continue;
    const paint = normalizePaint(candidate);
    if (hasPaint(paint)) byShip[id] = paint;
  }
  return { version: 1, byShip };
}

export function shipPaintFor(appearance: ShipAppearance | null | undefined, id: ShipId): ShipPaint {
  return appearance?.byShip[id] ?? ORIGINAL_SHIP_PAINT;
}

export function repaintShip(
  appearance: ShipAppearance | null | undefined,
  id: ShipId,
  draft: ShipPaint,
): ShipAppearance | null {
  if (!isShipId(id) || !shipForId(id).selectable) return null;
  const paint = normalizePaint(draft);
  const invalid = SHIP_PAINT_ZONES.some(zone => draft[zone] !== null && paint[zone] === null);
  if (invalid || shipPaintMatches(paint, shipPaintFor(appearance, id))) return null;
  const byShip = { ...appearance?.byShip };
  if (hasPaint(paint)) byShip[id] = paint;
  else delete byShip[id];
  return { version: 1, byShip };
}

/** Keep the source relief and alpha while changing the surface colour. */
export function shipHullPaintMatrix(hex: string): string {
  const rgb = [1, 3, 5].map(offset => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255);
  const luminance = [0.2126, 0.7152, 0.0722];
  const painted = rgb.map((channel, index) => [
    ...luminance.map((weight, source) => weight * (0.13 + 0.56 * channel) + (source === index ? 0.24 : 0)),
    0,
    0.07 * channel,
  ]);
  return [...painted, [0, 0, 0, 1, 0]].flat().map(value => Number(value.toFixed(5))).join(" ");
}
