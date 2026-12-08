import { isShipId, shipForId, type ShipId } from "../shipCatalogue";

export const SHIP_PAINT_ZONES = ["hull", "banner", "trophyLight"] as const;
type ShipPaintZone = typeof SHIP_PAINT_ZONES[number];
export type ShipPaint = Readonly<Record<ShipPaintZone, string | null>>;
export interface ShipAppearance {
  version: 1;
  /** Legacy model palette: preserved for existing saves and preview models. */
  byShip: Partial<Record<ShipId, ShipPaint>>;
  /** Optional additive palette for a REAL V161 owner-receipt instance. */
  byHull?: Record<string, { shipId: ShipId; paint: ShipPaint }>;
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

/** Hull identity is the existing V161 signed chantier instance, NOT a new hull
 * registry or evidence of ownership. The UI must cross-check the actual
 * shipReceiptV161(save) before reading/writing this purely cosmetic sidecar. */
export function validShipHullPaintKeyV15(key: unknown): key is string {
  return typeof key === "string" &&
    /^coque-personnelle-v161:[a-zA-Z0-9._:+-]{1,100}$/.test(key);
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
  const byHull: NonNullable<ShipAppearance["byHull"]> = {};
  if (record(value.byHull)) {
    for (const [instanceId, candidate] of Object.entries(value.byHull)) {
      if (!validShipHullPaintKeyV15(instanceId) || !record(candidate) ||
          !isShipId(candidate.shipId) || !shipForId(candidate.shipId).selectable ||
          !record(candidate.paint)) continue;
      // Preserve ALL-NULL palette: it intentionally overrides a legacy model
      // paint with original colors for this one acquired hull.
      const paint=normalizePaint(candidate.paint);
      if (SHIP_PAINT_ZONES.some(zone =>
        candidate.paint && record(candidate.paint) &&
        candidate.paint[zone] !== null && candidate.paint[zone] !== undefined &&
        paint[zone] === null)) continue;
      byHull[instanceId]={shipId:candidate.shipId,paint};
    }
  }
  return { version: 1, byShip, ...(Object.keys(byHull).length ? { byHull } : {}) };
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
  return { version: 1, byShip, ...(appearance?.byHull ? { byHull: appearance.byHull } : {}) };
}

/** Read the verified *physical* hull palette first; model styling survives as
 * a fallback for older savegames, preview catalogues and unowned models.
 * Passing an arbitrary instance id must NEVER itself imply hull ownership.
 */
export function shipPaintForHullV15(
  appearance: ShipAppearance | null | undefined, id: ShipId,
  ownedInstanceId: string | null | undefined,
): ShipPaint {
  const personal = validShipHullPaintKeyV15(ownedInstanceId)
    ? appearance?.byHull?.[ownedInstanceId] : undefined;
  return personal?.shipId === id ? personal.paint : shipPaintFor(appearance,id);
}

/** Pure cosmetics writer. Only GameClient/ShipHub with a real V161 receipt
 * should call this with a physical id. No money or ship grants happen here.
 */
export function repaintOwnedHullV15(
  appearance: ShipAppearance | null | undefined, id: ShipId,
  ownedInstanceId: string, draft: ShipPaint,
): ShipAppearance | null {
  if (!isShipId(id) || !shipForId(id).selectable ||
      !validShipHullPaintKeyV15(ownedInstanceId)) return null;
  const paint=normalizePaint(draft);
  if (SHIP_PAINT_ZONES.some(zone => draft[zone] !== null && paint[zone] === null) ||
      shipPaintMatches(paint,shipPaintForHullV15(appearance,id,ownedInstanceId))) return null;
  return {version:1,byShip:{...appearance?.byShip},byHull:{
    ...appearance?.byHull,[ownedInstanceId]:{shipId:id,paint},
  }};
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
