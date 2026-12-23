/**
 * Exile finale V1 · the two real-time duels (BB-E1 aboard the prototype, BB-E2 against the leader of the Enforcers).
 *
 * Both run on the campaign hunt engine as hosted levels of `volcano-bad-blood`. The adversaries keep the articulated
 * hunter rig and the reference looks already in the catalogue. Nothing here writes honour, rank or rewards:
 * `exileFinaleV1.ts` records the outcome. Tuning lives in `data/exileFinaleActionV1.json`. Pure module.
 */
import rawData from "../data/exileFinaleActionV1.json";
import { MISSION_BY_ID } from "../data";
import type { EnemyArchetype, HunterAppearance, Loadout, MissionDefinition, MissionId, MissionResult, WeaponId } from "../types";
import type { ExileDuelOutcomeV1, ExileDuelV1 } from "./exileFinaleV1";
import { validateHuntCustomLevelV1, type HuntCustomBackdropV1, type HuntCustomLevelV1 } from "./huntCustomLevelV1";
import type { SurfaceMaterial, WorldBlueprint } from "./worldBlueprints";

interface Wave {
  id: string; trigger: "start" | "objective"; objectiveKind: string | null; archetype: EnemyArchetype; count: number; health: number;
  damage: number; moveSpeed: number; threatLevel: 1 | 2 | 3; spawnDelaySeconds: number;
}
interface Spec {
  boss: { name: string; title: string; maxHealth: number; moveSpeed: number; color: string; attacks: Record<string, string> };
  look: HunterAppearance; weapons: WeaponId[]; portrait: string;
  text: { title: string; subtitle: string; location: string; briefing: string; stakes: string; terminalStakes: string; success: string; failureHint: string; start: string };
  objectives: Record<string, { label: string; description: string }>;
  debrief: Record<"victoire" | "defaite" | "quitte", { title: string; body: string }>;
  levelText: NonNullable<HuntCustomLevelV1["text"]>; phases: Record<string, { label: string; behavior: string; hazard: string }>;
  palette: MissionDefinition["palette"]; backdrop: HuntCustomBackdropV1; conclusion: NonNullable<HuntCustomLevelV1["bossConclusion"]>; material: SurfaceMaterial;
  materials?: HuntCustomLevelV1["materials"]; waves: Wave[];
  world: { width: number; extractionX: number; arena: { x: number; width: number }; ledges: number[][]; covers: number[]; ascents: number[][]; traps: number[] };
}
/** Parsed tuning data; read-only. */
export const EXILE_FINALE_ACTION_DATA_V1 = rawData as unknown as {
  hostMissionId: MissionId; encounterRun: number; deathHonourEventId: string; controlActionIds: string[]; duels: Record<ExileDuelV1, Spec>;
};
const D = EXILE_FINALE_ACTION_DATA_V1, FLOOR_Y = 624, PREFIX = "exile-finale-";

export interface ExileDuelHuntV1 {
  duel: ExileDuelV1; mission: MissionDefinition; level: HuntCustomLevelV1; encounterRun: number; spec: Spec; errors: readonly string[];
}

function world(duel: ExileDuelV1, spec: Spec, host: MissionDefinition): WorldBlueprint {
  const id = PREFIX + duel, w = spec.world;
  const platforms = w.ledges.map(([x, y, width], n) => ({ id: `${id}-ledge-${n}`, x, y, width, height: 24, material: spec.material,
    routeId: "ground" as const, collision: "one-way" as const, noiseMultiplier: 1, trackPersistence: 10 }));
  return { missionId: host.id, biome: host.biome, width: w.width, height: 720, floorY: FLOOR_Y, spawn: { x: 180, y: FLOOR_Y },
    extraction: { x: w.extractionX, y: FLOOR_Y }, bossArena: { x: w.arena.x, y: 200, width: w.arena.width, height: FLOOR_Y - 200 },
    wind: { seed: 23, baseX: 0, baseY: 0, gustStrength: duel === "traque" ? 14 : 0, gustPeriodSeconds: 9, verticalTurbulence: 0 },
    platforms,
    climbables: w.ascents.map(([x, y], n) => ({ id: `${id}-ascent-${n}`, kind: duel === "chef" ? "ladder" as const : "rock-face" as const, x, y,
      width: 40, height: FLOOR_Y - y, routeId: "ground" as const, climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [{ x: x + 70, y }] })),
    hazards: [],
    covers: w.covers.map((x, n) => ({ id: `${id}-cover-${n}`, x, y: FLOOR_Y - 60, width: 92, height: 60, solid: true, routeId: "ground" as const,
      protection: .85, approach: "either" as const, destructible: false })),
    surfaces: [{ id: `${id}-floor`, x: 0, y: FLOOR_Y, width: w.width, height: 96, material: spec.material, footprintPersistenceSeconds: 12,
      scentRetention: .35, movementMultiplier: 1, baseNoise: .3, mudDepth: 0 }],
    routes: [{ id: "ground", label: spec.text.location, startX: 0, endX: w.width, waypointIds: platforms.map(p => p.id),
      requirements: ["none"], advantages: ["high-ground", "stealth"], risk: 3 }],
    trapSockets: w.traps.map((x, n) => ({ id: `${id}-socket-${n}`, x, y: 610, routeId: "ground" as const,
      allowed: ["snare", "audio-decoy", "netgun"] as const, facing: 1 as const, concealment: .5 })) } as WorldBlueprint;
}

function mission(duel: ExileDuelV1, spec: Spec, host: MissionDefinition): MissionDefinition {
  const { presentation: _presentation, ...base } = host; void _presentation;
  return { ...base, title: spec.text.title, subtitle: spec.text.subtitle, planetName: spec.text.location, targetName: spec.boss.name, targetKind: "yautja",
    briefing: spec.text.briefing, debrief: { success: spec.text.success, failureHint: spec.text.failureHint, nextLead: null },
    prerequisiteMissionId: null, baseRewards: { honor: 0, clanMarks: 0 }, codexUnlockIds: [], palette: { ...spec.palette },
    objectives: host.objectives.map(o => ({ ...o, honorBonus: 0, ...spec.objectives[o.kind] })),
    honorRules: host.honorRules.map(rule => ({ ...rule, bonus: 0, violationPenalty: 0 })),
    enemyWaves: spec.waves.map(({ objectiveKind, ...wave }) => ({ ...wave,
      triggerId: objectiveKind ? host.objectives.find(o => o.kind === objectiveKind)?.id ?? null : null })),
    boss: { ...host.boss, ...spec.boss,
      attacks: host.boss.attacks.map(attack => ({ ...attack, label: spec.boss.attacks[attack.id] ?? attack.label })),
      phases: host.boss.phases.map(phase => ({ ...phase, ...spec.phases[phase.id] })) },
    trophy: { ...host.trophy, id: `${PREFIX}${duel}-aucun`, name: "Aucun trophée", targetName: spec.boss.name, description: "Ce duel n’inscrit aucune prise." } };
}

const cache = new Map<ExileDuelV1, ExileDuelHuntV1>();
/**
 * One duel, ready for the hunt canvas. `errors` is empty unless the tuning file is broken.
 *
 * @example
 * const { mission, level, errors } = createExileDuelV1("chef");
 */
export function createExileDuelV1(duel: ExileDuelV1): ExileDuelHuntV1 {
  const known = cache.get(duel); if (known) return known;
  const spec = D.duels[duel], host = MISSION_BY_ID[D.hostMissionId], built = mission(duel, spec, host);
  const level: HuntCustomLevelV1 = { id: PREFIX + duel, world: world(duel, spec, host), backdrop: { ...spec.backdrop }, text: { ...spec.levelText },
    bossConclusion: spec.conclusion, ...(spec.materials ? { materials: { ...spec.materials } } : {}) };
  const errors = validateHuntCustomLevelV1(level, { missionId: host.id, checkpointCount: 4, waveIds: built.enemyWaves.map(w => w.id),
    recoverCount: built.objectives.find(o => o.kind === "recover")?.targetCount ?? 0 });
  const made = { duel, mission: built, level, encounterRun: D.encounterRun, spec, errors };
  cache.set(duel, made); return made;
}

const duelOf = (levelId: string | undefined): Spec | null =>
  levelId === PREFIX + "chef" ? D.duels.chef : levelId === PREFIX + "traque" ? D.duels.traque : null;
/** The adversary's own hunter look for the native rig; null outside these two duels. */
export const exileDuelLookV1 = (levelId: string | undefined): HunterAppearance | null => duelOf(levelId)?.look ?? null;
/** Weapons the adversary really carries; the first one is held. */
export const exileDuelWeaponsV1 = (levelId: string | undefined): Loadout["weaponIds"] | null => duelOf(levelId)?.weapons as Loadout["weaponIds"] ?? null;

/** Result of the hunt; null = left alive, nothing to record. */
export function exileDuelOutcomeV1(result: Pick<MissionResult, "outcome" | "honorEvents"> | null | undefined): ExileDuelOutcomeV1 | null {
  if (result?.outcome === "success") return "victoire";
  if (result?.outcome === "failed") return "defaite";
  return result?.outcome === "abandoned" && Array.isArray(result.honorEvents) &&
    result.honorEvents.some(event => event?.id === D.deathHonourEventId) ? "defaite" : null;
}
