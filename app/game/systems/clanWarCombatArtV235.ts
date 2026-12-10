import nativeArt from "../data/clanWarIndependentArtV235.json";
import generatedArt from "../data/clanWarUnitArtV235.json";
import generatedArtV236 from "../data/clanWarUnitArtV236.json";
import generatedArtV237 from "../data/clanWarUnitArtV237.json";
import supportArtV238 from "../data/clanWarSupportArtV238.json";
import generatedArtV239 from "../data/clanWarUnitArtV239.json";
import generatedArtV240 from "../data/clanWarUnitArtV240.json";
import generatedArtV241 from "../data/clanWarUnitArtV241.json";
import generatedArtV242 from "../data/clanWarUnitArtV242.json";
import generatedArtV243 from "../data/clanWarUnitArtV243.json";
import generatedArtV244 from "../data/clanWarUnitArtV244.json";
import casualtyArtV243 from "../data/clanWarCasualtyArtV243.json";
import travelerArtV242 from "../data/clanWarTravelerArtV242.json";
import faunaArtV239 from "../data/clanWarFaunaArtV239.json";
import tacticalEffectsV236 from "../data/clanWarTacticalEffectsV236.json";
import structureArtV236 from "../data/clanWarStructureArtV236.json";
import missionArtV237 from "../data/clanWarMissionArtV237.json";
import missionArtV238 from "../data/clanWarMissionArtV238.json";
import missionArtV239 from "../data/clanWarMissionArtV239.json";
import missionArtV240 from "../data/clanWarMissionArtV240.json";
import missionArtV241 from "../data/clanWarMissionArtV241.json";
import missionArtV242 from "../data/clanWarMissionArtV242.json";
import missionArtV243 from "../data/clanWarMissionArtV243.json";
import visualArt from "../data/clanWarVisualAssetsV235.json";
import groundArt from "../data/clanWarGroundArtV235.json";
import type { ClanWarUnitFacing } from "./clanWarUnitSprites";

export type CombatMotionV235 = "idle" | "walk" | "attack" | "carry" | "stabilize" | "work";
export interface CombatFrameV235 {
  src: string; width: number; height: number;
  rect: [number, number, number, number]; pivot: [number, number];
  /** Source-specific scale when one reviewed pose is generated separately. */
  referenceBodyHeight?: number;
  /** Empty-hand centre in cropped PNG pixels; the physical cargo is drawn once here. */
  cargoAnchor?: [number, number];
  /** Centre of the hauling grip, in cropped PNG pixels; cable is a world object. */
  ropeAnchor?: [number, number];
  /** Shoulder support for a separately identified patient, in cropped PNG pixels. */
  passengerAnchor?: [number, number];
}
export interface CombatArtV235 {
  unitId: string; facing: ClanWarUnitFacing; motion: CombatMotionV235;
  fps: number; referenceBodyHeight: number; frames: CombatFrameV235[];
  provenance?: string;
  /** Visual identity used across separately generated actions. Provenance
   * continues to identify the actual generation of each source image. */
  identityFamily?: string;
  /** A net launch, for example, must only accompany a committed net action. */
  actionSemantic?: string;
  derivedStill?: boolean;
}
export interface CombatEffectV235 {
  id: string; fps: number; loop: boolean; frames: CombatFrameV235[];
}
export interface CombatTerrainV235 {
  id: string; src: string; width: number; height: number; pivot: [number, number];
  label?: string;
  /** Shared source height for intact/broken states; keeps fragments from
   * being enlarged to the original object's full height. */
  referenceHeight?: number;
  visibleBounds?: [number, number, number, number];
  /** Physical tow eye, in cropped PNG pixels; both directional views share scale. */
  hitchAnchor?: [number, number];
}
export interface ClanWarCasualtyArtV243 {
  unitId: string; facing: ClanWarUnitFacing; state: "carried" | "ground";
  referenceBodyHeight: number; frame: CombatFrameV235;
  supportAnchor?: [number, number];
  identityFamily: string; provenance: string;
  renderLayer: "behind-carrier" | "ground";
}
/** Poses for the actual source patient, separate from carrier and recruitment art. */
export const CLAN_WAR_CASUALTY_ART_V243 = (casualtyArtV243 as unknown as { entries: ClanWarCasualtyArtV243[] }).entries;
export function resolveClanWarCasualtyArtV243(unitId: string, facing: ClanWarUnitFacing, state: "carried" | "ground"): ClanWarCasualtyArtV243 | null {
  return CLAN_WAR_CASUALTY_ART_V243.find(entry => entry.unitId === unitId && entry.facing === facing && entry.state === state) ?? null;
}
export interface ClanWarFaunaArtV239 {
  id: string; label?: string; facing: ClanWarUnitFacing; motion: "walk";
  semantic: "ground-crossing"; fps: number; referenceBodyHeight: number;
  frames: CombatFrameV235[];
}
export interface ClanWarTravelerArtV242 {
  id: string; label: string; facing: ClanWarUnitFacing; motion: "walk";
  semantic: "independent-travel"; fps: number; referenceBodyHeight: number;
  identityFamily: string; provenance: string; frames: CombatFrameV235[];
}
/** Civilian art is deliberately separate from combat-role and recruitment registries. */
export const CLAN_WAR_TRAVELER_ART_V242 = (travelerArtV242 as unknown as { entries: ClanWarTravelerArtV242[] }).entries;
export function resolveClanWarTravelerV242(id: string, facing: ClanWarUnitFacing): ClanWarTravelerArtV242 | null {
  return CLAN_WAR_TRAVELER_ART_V242.find(entry => entry.id === id && entry.facing === facing && entry.frames.length > 0) ?? null;
}
/** The caller supplies distance/progress time; a stationary traveler holds one frame. */
export function clanWarTravelerFrameV242(art: ClanWarTravelerArtV242, seconds: number): CombatFrameV235 {
  const age = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  return art.frames[Math.floor(age * Math.max(1, art.fps)) % art.frames.length];
}
export const CLAN_WAR_FAUNA_ART_V239 = (faunaArtV239 as unknown as { entries: ClanWarFaunaArtV239[] }).entries;
export function resolveClanWarFaunaV239(id: string, facing: ClanWarUnitFacing): ClanWarFaunaArtV239 | null {
  return CLAN_WAR_FAUNA_ART_V239.find(entry => entry.id === id && entry.facing === facing && entry.frames.length > 0) ?? null;
}
export function clanWarFaunaFrameV239(art: ClanWarFaunaArtV239, seconds: number): CombatFrameV235 {
  const age = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  return art.frames[Math.floor(age * Math.max(1, art.fps)) % art.frames.length];
}
const entries = [
  ...(generatedArtV244 as unknown as { entries: CombatArtV235[] }).entries.map(entry => ({ ...entry, provenance: entry.provenance ?? "generated-v244" })),
  ...(generatedArtV243 as unknown as { entries: CombatArtV235[] }).entries.map(entry => ({ ...entry, provenance: entry.provenance ?? "generated-v243" })),
  ...(generatedArtV242 as unknown as { entries: CombatArtV235[] }).entries.map(entry => ({ ...entry, provenance: entry.provenance ?? "generated-v242" })),
  ...(generatedArtV241 as unknown as { entries: CombatArtV235[] }).entries.map(entry => ({ ...entry, provenance: entry.provenance ?? "generated-v241" })),
  ...(generatedArtV240 as unknown as { entries: CombatArtV235[] }).entries.map(entry => ({ ...entry, provenance: entry.provenance ?? "generated-v240" })),
  ...(generatedArtV239 as unknown as { entries: CombatArtV235[] }).entries.map(entry => ({ ...entry, provenance: entry.provenance ?? "generated-v239" })),
  ...(supportArtV238 as unknown as { entries: CombatArtV235[] }).entries.map(entry => ({ ...entry, provenance: entry.provenance ?? "generated-v238" })),
  ...(generatedArtV237 as unknown as { entries: CombatArtV235[] }).entries.map(entry => ({ ...entry, provenance: entry.provenance ?? "generated-v237" })),
  ...(generatedArtV236 as unknown as { entries: CombatArtV235[] }).entries.map(entry => ({ ...entry, provenance: entry.provenance ?? "generated-v236" })),
  ...(generatedArt as unknown as { entries: CombatArtV235[] }).entries.map(entry => ({ ...entry, provenance: entry.provenance ?? "generated-v235",
    actionSemantic: entry.actionSemantic ?? (entry.unitId === "W3-U09" && entry.motion === "attack" ? "disc-throw" : undefined) })),
  ...(nativeArt as unknown as { entries: CombatArtV235[] }).entries,
];
const visual = visualArt as unknown as { effects: CombatEffectV235[]; terrain: CombatTerrainV235[] };
const effects = [...(tacticalEffectsV236 as unknown as { effects: CombatEffectV235[] }).effects, ...visual.effects];
const terrain: CombatTerrainV235[] = [...(missionArtV243 as unknown as { terrain: CombatTerrainV235[] }).terrain, ...(missionArtV242 as unknown as { terrain: CombatTerrainV235[] }).terrain, ...(missionArtV241 as unknown as { terrain: CombatTerrainV235[] }).terrain, ...(missionArtV240 as unknown as { terrain: CombatTerrainV235[] }).terrain, ...(missionArtV239 as unknown as { terrain: CombatTerrainV235[] }).terrain, ...(missionArtV238 as unknown as { terrain: CombatTerrainV235[] }).terrain, ...(missionArtV237 as unknown as { terrain: CombatTerrainV235[] }).terrain, ...(structureArtV236 as unknown as { terrain: CombatTerrainV235[] }).terrain, ...visual.terrain, ...groundArt.entries.map(entry => ({ ...entry, pivot: [entry.width / 2, entry.height] as [number, number] }))];

/** Resolve a complete visual identity/side before falling back. Actions may
 * come from a later generation when their explicit family references the
 * original identity; generation provenance remains independent. */
export function resolveCombatArtV235(unitId: string, facing: ClanWarUnitFacing, motion: CombatMotionV235, actionSemantic?: string): CombatArtV235 | null {
  const identity = entries.filter(entry => entry.unitId === unitId && entry.facing === facing && entry.frames.length > 0);
  if (!identity.length) return null;
  const familyOf = (entry: CombatArtV235) => entry.identityFamily ?? entry.provenance;
  const preferred = familyOf(identity[0]);
  const family = preferred ? identity.filter(entry => familyOf(entry) === preferred) : identity;
  const exact = family.find(entry => entry.motion === motion &&
    (!actionSemantic || !entry.actionSemantic || entry.actionSemantic === actionSemantic));
  if (exact) return exact;
  const idle = family.find(entry => entry.motion === "idle");
  if (idle) return idle;
  // A role with a walk and a throw but no idle must not keep walking in place.
  // Hold a real frame; this is explicitly a fallback, not an extra animation.
  const still = family.find(entry => entry.motion === "walk") ?? family[0];
  return { ...still, motion: "idle", fps: 1, frames: [still.frames[0]], derivedStill: true };
}

export function combatFrameV235(art: CombatArtV235, seconds: number): CombatFrameV235 {
  const elapsed = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const index = Math.floor(elapsed * Math.max(1, art.fps));
  return art.frames[art.motion === "attack" || art.motion === "stabilize" ? Math.min(index, art.frames.length - 1) : index % art.frames.length];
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
