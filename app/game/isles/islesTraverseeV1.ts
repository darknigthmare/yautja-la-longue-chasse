/**
 * The Isles V1 · traversal corridors (story ISLES-LOT-B, LD5, 15 December 2026). Data: app/game/data/islesTraverseeV1.json.
 *
 * The hunter goes where he likes; some natural ways are faster or quieter:
 * - a line of canopy: perched on a tree top with other tops within a leap, the leaves hide him;
 * - a power line: under a cable stretched between two pylons (islesVerticaliteV1 `ligne`), the cleared strip runs straight
 *   and the hum of the line covers his steps;
 * - a stream: in a ford or a channel, or on its bank, the water covers the noise and carries the scent away.
 * No permanent marker: the worn Bio-mask names the corridor while the hunter is in it, and only then (`islesTraverseeIndiceV1`).
 * Pure and deterministic: the terrain is read through the probe given by the caller.
 */
import {islesVerticaliteLigneV1, type IslesVerticaliteV1} from "./islesVerticaliteV1";

/** What a corridor gives: pace factor (`vitesse` ≥ 1), sight factor of people (`vue` ≤ 1), share of noise covered (`bruit`),
 * factor on the scent (`odeur` ≤ 1). `indice` is the line of the Bio-mask. */
export interface IslesTraverseeCouloirSpecV1 {
  label: string; indice: string; vitesse: number; vue: number; bruit: number; odeur: number; why?: string;
  /** Tile kinds of the corridor (canopy: trees; stream: shallow water). */
  kinds?: string[];
  /** Window searched around the hunter (tiles, square). */
  rayonTuiles?: number;
  /** Stream: tiles of water needed in the window. */
  minTuiles?: number;
  /** Canopy: tops needed in the window (the hunter's own included), within `ecartMetres` of his height. */
  minCimes?: number; ecartMetres?: number;
  /** Power line: the structure of islesVerticaliteV1.json, and the half width of the strip under the cable (tiles). */
  structure?: string; demiLargeurTuiles?: number;
}
/** The data file. */
export interface IslesTraverseeRulesV1 {
  version: number; tileMeters: number;
  /** Order in which the corridors are tried: the first that holds wins. */
  priorite: string[];
  couloirs: Record<string, IslesTraverseeCouloirSpecV1>;
}
/** How the corridor reads the terrain. `propAt` is null on a stored map (no pylons there). */
export interface IslesTraverseeProbeV1 {
  kindAt: (tx: number, tz: number) => string;
  heightAt: (tx: number, tz: number) => number;
  propAt: ((tx: number, tz: number) => string | undefined) | null;
}
/** The corridor the hunter is in. */
export interface IslesTraverseeHereV1 { id: string; couloir: IslesTraverseeCouloirSpecV1 }

function inCanopy(c: IslesTraverseeCouloirSpecV1, probe: IslesTraverseeProbeV1, tx: number, tz: number, y: number, perched: boolean): boolean {
  const kinds = c.kinds ?? [];
  if (!perched || !kinds.includes(probe.kindAt(tx, tz)) || Math.abs(probe.heightAt(tx, tz) - y) > 0.3) return false;
  const r = c.rayonTuiles ?? 4, gap = c.ecartMetres ?? 6, need = c.minCimes ?? 3;
  let tops = 0;
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    if (kinds.includes(probe.kindAt(tx + dx, tz + dz)) && Math.abs(probe.heightAt(tx + dx, tz + dz) - y) <= gap && ++tops >= need) return true;
  }
  return false;
}

function inStream(c: IslesTraverseeCouloirSpecV1, probe: IslesTraverseeProbeV1, tx: number, tz: number): boolean {
  const kinds = c.kinds ?? [], r = c.rayonTuiles ?? 1, need = c.minTuiles ?? 3;
  let wet = 0;
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (kinds.includes(probe.kindAt(tx + dx, tz + dz)) && ++wet >= need) return true;
  return false;
}

function underLine(c: IslesTraverseeCouloirSpecV1, data: IslesVerticaliteV1, seed: number, probe: IslesTraverseeProbeV1, tx: number, tz: number): boolean {
  const id = c.structure ?? "", spec = data.structures[id];
  if (!probe.propAt || !spec?.ligne) return false;
  const index = Object.keys(data.structures).indexOf(id), half = c.demiLargeurTuiles ?? 6, e = spec.ligne.espacementTuiles;
  // The strip may reach across the border of a band: both bands are read.
  for (const band of new Set([Math.floor((tz - half) / spec.ligne.bandeTuiles), Math.floor((tz + half) / spec.ligne.bandeTuiles)])) {
    const line = islesVerticaliteLigneV1(spec, index, tx, band * spec.ligne.bandeTuiles, seed);
    if (!line || Math.abs(tz - line.row) > half) continue;
    // The pylon west of the hunter carries the cable east only when the next one stands (islesVerticaliteTileV1).
    const west = line.ax + Math.floor((tx - line.ax) / e) * e;
    if (probe.propAt(west, line.row) === spec.prop) return true;
  }
  return false;
}

/**
 * The corridor at the hunter, or null: the first of `priorite` that holds. `perched`: the hunter stands high
 * (islesVerticalitePercheV1); `seed`: that of the world, which lays the lines.
 */
export function islesTraverseeCouloirV1(rules: IslesTraverseeRulesV1, data: IslesVerticaliteV1, seed: number, probe: IslesTraverseeProbeV1,
  actor: {x: number; y: number; z: number; grounded: boolean; swimming: boolean}, perched: boolean): IslesTraverseeHereV1 | null {
  if (!actor.grounded) return null;
  const t = rules.tileMeters, tx = Math.floor(actor.x / t), tz = Math.floor(actor.z / t);
  for (const id of rules.priorite) {
    const c = rules.couloirs[id];
    if (!c) continue;
    const holds = id === "canopee" ? inCanopy(c, probe, tx, tz, actor.y, perched)
      : id === "ligne" ? !perched && underLine(c, data, seed, probe, tx, tz)
        : id === "riviere" ? !actor.swimming && inStream(c, probe, tx, tz) : false;
    if (holds) return {id, couloir: c};
  }
  return null;
}

/** People's weather with the corridor laid over it: sight and scent scaled, the noise covered on top of what the weather covers. */
export function islesTraverseeWeatherV1<W extends {humanSight: number; noiseCover: number; scentFactor?: number}>(weather: W, here: IslesTraverseeHereV1 | null): W {
  if (!here) return weather;
  const c = here.couloir, cover = Math.min(1, Math.max(0, weather.noiseCover));
  return {...weather, humanSight: weather.humanSight * c.vue, noiseCover: 1 - (1 - cover) * (1 - c.bruit), scentFactor: (weather.scentFactor ?? 1) * c.odeur};
}

/** Pace factor of the corridor (1 outside one). */
export function islesTraverseeSpeedV1(here: IslesTraverseeHereV1 | null): number {
  return here ? here.couloir.vitesse : 1;
}

/** The line the worn Bio-mask shows in a corridor; null without the mask or outside a corridor (no permanent marker). */
export function islesTraverseeIndiceV1(here: IslesTraverseeHereV1 | null, maskWorn: boolean): string | null {
  return here && maskWorn ? here.couloir.indice : null;
}
