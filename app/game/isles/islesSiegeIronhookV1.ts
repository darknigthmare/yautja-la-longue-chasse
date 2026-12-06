/**
 * The Isles V1 · the siege of Ironhook, the raid that ends the mode (docs/campagne/MODE_THE_ISLES_20261121.md, sections 7.10,
 * 11.2 and 13.2; decision of 6 December 2026). Data: app/game/data/islesSiegeIronhookV1.json; no value of play lives here.
 *
 * One mission over the four zones of the islet, played with the rules of islesMissionsV1 (reach the shipyard I.2, hold the
 * radars of the airfield I.4, take the records of the ARGOS laboratory I.3, fight the commander at the base I.1 with the
 * rules of islesBossV1, leave), alone or by up to four hunters of a room. While it lasts, on Ironhook, the alert never falls
 * under `alertFloor`. Helicopters drop reinforcement waves, alone too (decision of 6 December 2026: fewer waves alone, more
 * soldiers per hunter in a room). In a room of at least `coop.minHunters`, the commander has more health, and the blows of the
 * companions reach her through the room.
 *
 * Pure and deterministic: waves come from the seed of the world (the room code gives it), the step and the seconds spent at
 * the step, so every hunter of a room drops the same soldiers with the same ids, and a kill told by the room finds its body.
 * Security limit (same model as the rest of the room, islesRealtimeV1): no server has authority; each client runs its own
 * copy of the siege and trusts what the others send after checking its shape, its bounds and its rate. A modified client can
 * still lie within those bounds (hit the commander as often as allowed, claim a step).
 */
import type {IslesBossDefV1, IslesBossesRulesV1, IslesBossWeaponV1} from "./islesBossV1";
import type {IslesMissionsRulesV1, IslesMissionV1} from "./islesMissionsV1";

export interface IslesSiegeWaveRulesV1 {
  /** Indices of the mission steps that bring waves. */
  steps: number[];
  firstSeconds: number; everySeconds: number;
  /** Waves per step at most: alone, and in a room of `coop.minHunters` or more. */
  maxPerStep: {solo: number; room: number};
  base: Record<string, number>; perExtraHunter: Record<string, number>;
  /** From this step index on, these people come too. */
  fromStep: Record<string, Record<string, number>>;
  dropMeters: [number, number]; hoverSeconds: number; altitude: number;
  text: string;
}

export interface IslesSiegeRulesV1 {
  alertFloor: number;
  mission: IslesMissionV1;
  boss: IslesBossDefV1;
  coop: {
    minHunters: number; maxHunters: number; bossHealthPerExtraHunter: number;
    hit: {maxDamage: number; perSecond: number};
  };
  waves: IslesSiegeWaveRulesV1;
}

/** The missions of the Hale arc with the siege after them (once). */
export function islesSiegeMissionRulesV1(missions: IslesMissionsRulesV1, siege: IslesSiegeRulesV1): IslesMissionsRulesV1 {
  return missions.list.some(item => item.id === siege.mission.id) ? missions : {...missions, list: [...missions.list, siege.mission]};
}

/** Hunters that count for the siege: 1 alone, at most `coop.maxHunters`. */
export function islesSiegeHuntersV1(siege: IslesSiegeRulesV1, hunters: number): number {
  return Math.max(1, Math.min(siege.coop.maxHunters, Math.floor(Number.isFinite(hunters) ? hunters : 1)));
}

/** Whether the room plays the siege together (commander's health, shared blows). */
export function islesSiegeCoopV1(siege: IslesSiegeRulesV1, hunters: number): boolean {
  return islesSiegeHuntersV1(siege, hunters) >= siege.coop.minHunters;
}

/** The bosses with the commander added, her health scaled for the hunters of the room. */
export function islesSiegeBossRulesV1(bosses: IslesBossesRulesV1, siege: IslesSiegeRulesV1, hunters = 1): IslesBossesRulesV1 {
  const n = islesSiegeHuntersV1(siege, hunters), scale = n >= siege.coop.minHunters ? 1 + siege.coop.bossHealthPerExtraHunter * (n - 1) : 1;
  return {...bosses, bosses: {...bosses.bosses, [siege.boss.id]: {...siege.boss, health: Math.round(siege.boss.health * scale)}}};
}

/** The level the alert must be raised to now (null when nothing to do): during the siege, on Ironhook, never under the floor. */
export function islesSiegeAlertFloorV1(siege: IslesSiegeRulesV1, ctx: {mission: string | null; islandId: string; level: number}): number | null {
  return ctx.mission === siege.mission.id && ctx.islandId === siege.mission.island && ctx.level < siege.alertFloor ? siege.alertFloor : null;
}

/** mulberry32 on a hash of the seed, the step and the wave. */
function random(seed: number, step: number, wave: number): () => number {
  let a = (Math.imul(seed >>> 0 ^ 0x9e3779b9, 2654435761) ^ Math.imul(step + 1, 40503) ^ Math.imul(wave + 1, 69069)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface IslesSiegeWaveV1 {
  id: string; step: number; index: number;
  /** Where the helicopter hovers and drops them. */
  at: {x: number; z: number};
  people: {id: string; type: string; x: number; z: number}[];
  text: string;
}

/** The people of one wave, by type, for the hunters of the room. */
export function islesSiegeWaveTableV1(siege: IslesSiegeRulesV1, step: number, hunters: number): Record<string, number> {
  const w = siege.waves, extra = islesSiegeHuntersV1(siege, hunters) - 1, table: Record<string, number> = {};
  for (const [type, n] of Object.entries(w.base)) table[type] = (table[type] ?? 0) + n;
  for (const [type, n] of Object.entries(w.perExtraHunter)) table[type] = (table[type] ?? 0) + n * extra;
  for (const [from, more] of Object.entries(w.fromStep)) if (step >= Number(from)) for (const [type, n] of Object.entries(more)) table[type] = (table[type] ?? 0) + n;
  return table;
}

/**
 * The waves that land between `from` and `to` seconds spent at a step (from < t ≤ to): none at a step without waves, at most
 * `maxPerStep.solo` per step alone and `maxPerStep.room` in a room. `centre` is the point of the step; the drop point is seeded
 * around it (the same alone and in a room).
 */
export function islesSiegeWavesDueV1(siege: IslesSiegeRulesV1, ctx: {seed: number; step: number; from: number; to: number; hunters: number;
  centre: {x: number; z: number} | null}): IslesSiegeWaveV1[] {
  const w = siege.waves;
  if (!ctx.centre || !w.steps.includes(ctx.step) || !(ctx.to > ctx.from)) return [];
  const waves: IslesSiegeWaveV1[] = [], max = islesSiegeCoopV1(siege, ctx.hunters) ? w.maxPerStep.room : w.maxPerStep.solo;
  for (let index = 0; index < max; index++) {
    const t = w.firstSeconds + index * w.everySeconds;
    if (!(t > ctx.from && t <= ctx.to)) continue;
    const rand = random(ctx.seed, ctx.step, index), angle = rand() * Math.PI * 2, far = w.dropMeters[0] + rand() * (w.dropMeters[1] - w.dropMeters[0]);
    const at = {x: ctx.centre.x + Math.sin(angle) * far, z: ctx.centre.z + Math.cos(angle) * far};
    const id = "siege:" + ctx.step + ":" + index, people: IslesSiegeWaveV1["people"] = [];
    let n = 0;
    for (const [type, count] of Object.entries(islesSiegeWaveTableV1(siege, ctx.step, ctx.hunters)).sort(([a], [b]) => (a < b ? -1 : 1))) {
      for (let i = 0; i < count; i++, n++) {
        const turn = (n / 6) * Math.PI * 2;
        people.push({id: id + ":" + n, type, x: at.x + Math.sin(turn) * 4, z: at.z + Math.cos(turn) * 4});
      }
    }
    waves.push({id, step: ctx.step, index, at, people, text: w.text.replace("{n}", String(people.length))});
  }
  return waves;
}

/** A blow given to a boss by a companion, as the room carries it. */
export interface IslesSiegeRemoteHitV1 { from: string; boss: string; damage: number; weapon: IslesBossWeaponV1; part?: string }

/**
 * The blows of companions that the local copy of the commander takes: only for the boss under way, from a hunter present,
 * damage clamped to [0, `hit.maxDamage`], at most `hit.perSecond` per hunter in any second (`log` keeps the times, ms).
 * Pure: returns the hits kept and the new log.
 */
export function islesSiegeAcceptHitsV1(siege: IslesSiegeRulesV1, hits: readonly IslesSiegeRemoteHitV1[], ctx: {boss: string | null; present: readonly string[];
  now: number; log: Readonly<Record<string, number[]>>}): {hits: {damage: number; weapon: IslesBossWeaponV1; target?: string}[]; log: Record<string, number[]>} {
  const log: Record<string, number[]> = {};
  for (const [id, times] of Object.entries(ctx.log)) { const kept = times.filter(at => ctx.now - at < 1000); if (kept.length) log[id] = kept; }
  const kept: {damage: number; weapon: IslesBossWeaponV1; target?: string}[] = [];
  for (const hit of hits) {
    if (!ctx.boss || hit.boss !== ctx.boss || !ctx.present.includes(hit.from)) continue;
    if (!Number.isFinite(hit.damage) || hit.damage <= 0 || (hit.weapon !== "blade" && hit.weapon !== "plasma")) continue;
    const times = log[hit.from] ?? [];
    if (times.length >= siege.coop.hit.perSecond) continue;
    log[hit.from] = [...times, ctx.now];
    kept.push({damage: Math.min(siege.coop.hit.maxDamage, hit.damage), weapon: hit.weapon, ...(hit.part ? {target: hit.part} : {})});
  }
  return {hits: kept, log};
}
