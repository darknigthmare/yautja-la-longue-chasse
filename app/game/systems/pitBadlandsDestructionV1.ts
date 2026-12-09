/** Original training adaptation of the amber cave. Ranked geometry and legacy
 * snapshots remain untouched. Coordinates use the PIT's upward height axis. */
import type { PitBox, PitCombatState } from "./pitCombat";

export const BADLANDS_CRYSTAL_ART_V1 = "/game/badlands-expansion-20261209/amber-stalactite.png";
export const BADLANDS_CRYSTAL_ARENA_V1 = "arena-badlands-amber-cave";
export type BadlandsCrystalPhaseV1 = "intact" | "warning" | "falling" | "spent";
export interface BadlandsCrystalV1 {
  id: string; x: number; y: number; hp: number; phase: BadlandsCrystalPhaseV1;
  phaseFrames: number; velocity: number; hits: string[]; struckSlots: number[];
}
export interface PitBadlandsDestructionV1 {
  version: 1; crystals: BadlandsCrystalV1[]; broken: number; impacts: number;
}
const definitions = [{ id: "amber-left", x: 286 }, { id: "amber-middle", x: 480 }, { id: "amber-right", x: 674 }] as const;
export const BADLANDS_CRYSTAL_BOX_V1 = { width: 42, height: 108, hangingY: 118 } as const;
const overlaps = (a: PitBox, b: PitBox) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

export function createPitBadlandsDestructionV1(): PitBadlandsDestructionV1 {
  return { version: 1, broken: 0, impacts: 0, crystals: definitions.map(d => ({ ...d,
    y: BADLANDS_CRYSTAL_BOX_V1.hangingY, hp: 2, phase: "intact", phaseFrames: 0, velocity: 0, hits: [], struckSlots: [] })) };
}
export function clonePitBadlandsDestructionV1(state: PitBadlandsDestructionV1): PitBadlandsDestructionV1 {
  return { ...state, crystals: state.crystals.map(crystal => ({ ...crystal, hits: [...crystal.hits], struckSlots: [...crystal.struckSlots] })) };
}
export function badlandsCrystalBoxV1(crystal: BadlandsCrystalV1): PitBox {
  return { x: crystal.x - BADLANDS_CRYSTAL_BOX_V1.width / 2, y: crystal.y, width: BADLANDS_CRYSTAL_BOX_V1.width, height: BADLANDS_CRYSTAL_BOX_V1.height };
}

/** Called once per real simulation frame after combat contact. A continuous
 * hitbox consumes one shell point, never one point per display frame. */
export function stepPitBadlandsDestructionV1(
  state: PitCombatState,
  contacts: readonly { token: string; box: PitBox }[],
  hurtboxes: readonly PitBox[],
): void {
  const field = state.badlandsDestructionV1;
  if (!field || state.rules.mode !== "training" || state.arenaId !== BADLANDS_CRYSTAL_ARENA_V1 || state.phase !== "round") return;
  for (const crystal of field.crystals) {
    if (crystal.phase === "spent") continue;
    crystal.phaseFrames += 1;
    if (crystal.phase === "intact") {
      for (const contact of contacts) {
        if (crystal.hits.includes(contact.token) || !overlaps(contact.box, badlandsCrystalBoxV1(crystal))) continue;
        crystal.hits.push(contact.token); crystal.hp -= 1;
        if (crystal.hp === 0) { crystal.phase = "warning"; crystal.phaseFrames = 0; field.broken += 1; break; }
      }
    } else if (crystal.phase === "warning" && crystal.phaseFrames >= 36) {
      crystal.phase = "falling"; crystal.phaseFrames = 0;
    } else if (crystal.phase === "falling") {
      crystal.velocity = Math.min(16, crystal.velocity + .55);
      crystal.y = Math.max(0, crystal.y - crystal.velocity);
      for (const slot of [0, 1] as const) {
        if (crystal.struckSlots.includes(slot) || !overlaps(badlandsCrystalBoxV1(crystal), hurtboxes[slot])) continue;
        // A training hazard never creates a competitive kill or an attacker reward.
        state.fighters[slot].health = Math.max(1, state.fighters[slot].health - 14);
        crystal.struckSlots.push(slot); field.impacts += 1;
      }
      if (crystal.y === 0) { crystal.phase = "spent"; crystal.phaseFrames = 0; crystal.velocity = 0; }
    }
  }
}

/** Reject malformed/foreign optional state without synthesizing it in a legacy
 * snapshot: old neutral cave duels keep their original interpretation. */
export function validPitBadlandsDestructionV1(value: unknown, arena: unknown, mode: unknown): boolean {
  if (value === undefined) return true;
  if (!value || typeof value !== "object" || arena !== BADLANDS_CRYSTAL_ARENA_V1 || mode !== "training") return false;
  const field = value as PitBadlandsDestructionV1;
  if (field.version !== 1 || !Array.isArray(field.crystals) || field.crystals.length !== 3 ||
    !Number.isInteger(field.broken) || field.broken < 0 || field.broken > 3 ||
    !Number.isInteger(field.impacts) || field.impacts < 0 || field.impacts > 6) return false;
  if (!field.crystals.every((c, i) => c && c.id === definitions[i].id && c.x === definitions[i].x &&
    Number.isFinite(c.y) && c.y >= 0 && c.y <= BADLANDS_CRYSTAL_BOX_V1.hangingY &&
    Number.isInteger(c.hp) && c.hp >= 0 && c.hp <= 2 &&
    ["intact", "warning", "falling", "spent"].includes(c.phase) &&
    Number.isSafeInteger(c.phaseFrames) && c.phaseFrames >= 0 &&
    Number.isFinite(c.velocity) && c.velocity >= 0 && c.velocity <= 16 &&
    Array.isArray(c.hits) && c.hits.length === 2 - c.hp && c.hits.every(t => typeof t === "string" && /^[mp]:[01]:\d+$/.test(t)) && new Set(c.hits).size === c.hits.length &&
    Array.isArray(c.struckSlots) && c.struckSlots.length <= 2 && c.struckSlots.every(s => s === 0 || s === 1) && new Set(c.struckSlots).size === c.struckSlots.length &&
    (c.phase === "intact" ? c.hp > 0 && c.y === BADLANDS_CRYSTAL_BOX_V1.hangingY && c.velocity === 0 && c.struckSlots.length === 0
      : c.hp === 0 && (c.phase !== "warning" || c.y === BADLANDS_CRYSTAL_BOX_V1.hangingY && c.velocity === 0 && c.phaseFrames < 36 && c.struckSlots.length === 0) &&
        (c.phase !== "spent" || c.y === 0 && c.velocity === 0)))) return false;
  return field.broken === field.crystals.filter(c => c.hp === 0).length &&
    field.impacts === field.crystals.reduce((total, c) => total + c.struckSlots.length, 0);
}
