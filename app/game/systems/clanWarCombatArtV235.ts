import nativeArt from "../data/clanWarIndependentArtV235.json";
import generatedArt from "../data/clanWarUnitArtV235.json";
import generatedArtV236 from "../data/clanWarUnitArtV236.json";
import tacticalEffectsV236 from "../data/clanWarTacticalEffectsV236.json";
import structureArtV236 from "../data/clanWarStructureArtV236.json";
import visualArt from "../data/clanWarVisualAssetsV235.json";
import groundArt from "../data/clanWarGroundArtV235.json";
import type { ClanWarUnitFacing } from "./clanWarUnitSprites";

export type CombatMotionV235 = "idle" | "walk" | "attack";
export interface CombatFrameV235 {
  src: string; width: number; height: number;
  rect: [number, number, number, number]; pivot: [number, number];
}
export interface CombatArtV235 {
  unitId: string; facing: ClanWarUnitFacing; motion: CombatMotionV235;
  fps: number; referenceBodyHeight: number; frames: CombatFrameV235[];
  provenance?: string;
  derivedStill?: boolean;
}
export interface CombatEffectV235 {
  id: string; fps: number; loop: boolean; frames: CombatFrameV235[];
}
export interface CombatTerrainV235 {
  id: string; src: string; width: number; height: number; pivot: [number, number];
  visibleBounds?: [number, number, number, number];
}
const entries = [
  ...(generatedArtV236 as unknown as { entries: CombatArtV235[] }).entries.map(entry => ({ ...entry, provenance: entry.provenance ?? "generated-v236" })),
  ...(generatedArt as unknown as { entries: CombatArtV235[] }).entries.map(entry => ({ ...entry, provenance: entry.provenance ?? "generated-v235" })),
  ...(nativeArt as unknown as { entries: CombatArtV235[] }).entries,
];
const visual = visualArt as unknown as { effects: CombatEffectV235[]; terrain: CombatTerrainV235[] };
const effects = [...(tacticalEffectsV236 as unknown as { effects: CombatEffectV235[] }).effects, ...visual.effects];
const terrain = [...(structureArtV236 as unknown as { terrain: CombatTerrainV235[] }).terrain, ...visual.terrain, ...groundArt.entries.map(entry => ({ ...entry, pivot: [entry.width / 2, entry.height] as [number, number] }))];

/** Resolve a complete identity/side from one generation before falling back to
 * another source. An unavailable action cannot swap a masked variant's face. */
export function resolveCombatArtV235(unitId: string, facing: ClanWarUnitFacing, motion: CombatMotionV235): CombatArtV235 | null {
  const identity = entries.filter(entry => entry.unitId === unitId && entry.facing === facing && entry.frames.length > 0);
  if (!identity.length) return null;
  const provenance = identity[0].provenance;
  const family = provenance ? identity.filter(entry => entry.provenance === provenance) : identity;
  const exact = family.find(entry => entry.motion === motion);
  if (exact) return exact;
  const idle = family.find(entry => entry.motion === "idle");
  if (idle) return idle;
  // A role with a walk and a throw but no idle must not keep walking in place.
  // Hold a real frame; this is explicitly a fallback, not an extra animation.
  return { ...family[0], motion: "idle", fps: 1, frames: [family[0].frames[0]], derivedStill: true };
}

export function combatFrameV235(art: CombatArtV235, seconds: number): CombatFrameV235 {
  const elapsed = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const index = Math.floor(elapsed * Math.max(1, art.fps));
  return art.frames[art.motion === "attack" ? Math.min(index, art.frames.length - 1) : index % art.frames.length];
}

/** Effects are presentation only. Callers must supply the age of a committed
 * shot, impact, treatment or extraction event, never advance combat here. */
export function getClanWarEffectV235(id: string, seconds: number): CombatFrameV235 | null {
  const effect = effects.find(entry => entry.id === id);
  if (!effect?.frames.length || !Number.isFinite(seconds) || seconds < 0) return null;
  const index = Math.floor(seconds * Math.max(1, effect.fps));
  if (!effect.loop && index >= effect.frames.length) return null;
  return effect.frames[index % effect.frames.length];
}

export function getClanWarTerrainV235(id: string): CombatTerrainV235 | null {
  return terrain.find(entry => entry.id === id) ?? null;
}

export const CLAN_WAR_COMBAT_ART_V235 = { entries, effects, terrain };
