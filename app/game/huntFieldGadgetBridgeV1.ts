import { calculateLineOfSightOcclusion, type TrackMark, type NoiseEvent, type AiOccluder } from "./systems/huntSystems";
import { huntStructuralBarrierV94, type HuntBarrierPlatformV94 } from "./systems/huntStructuralBarrierV94";
import { ACHERON_VACUUM_MISSION } from "./systems/acheronVacuum";
import type { RitesOfHuntV77, RiteCorpseV77 } from "./systems/ritesOfHuntV77";
import { FIELD_GADGET_RULES_V1, FIELD_GADGET_OBSERVATION_SECONDS_V1, fieldGadgetNoiseV1,
  type FieldGadgetContextV1, type FieldGadgetTraceV1, type FieldGadgetEventV1, type FieldGadgetSlotV1,
  type FieldGadgetPointV1, type FieldGadgetsStateV1 } from "./systems/fieldGadgetsV1";
import { drawHuntSupportSpriteV1, type HuntSupportAssetBankV1 } from "./huntSupportArtV1";

/** Structural view of HuntCanvas.GameState. No scene singleton or enemy AI is
 * imported. Living actors supply identity/rights only, never target positions. */
export interface HuntFieldGadgetEnemyV1 {
  id: string; archetype: string; kind: string; alive: boolean; active: boolean;
  boss: boolean; health: number; riteDefeatedAt?: number;
  x: number; y: number; width: number; height: number;
}
export interface HuntFieldGadgetTrackV1 extends TrackMark { ownerId?: string }
export interface HuntFieldGadgetBridgeStateV1 {
  /** Stable local encounter identity. The browser's insertionRunId may change
   * when a saved sortie is claimed by a new session. */
  insertion?: { runId: string };
  insertionRunId?: string;
  elapsed: number; paused: boolean; phase: string;
  player: {
    x: number; y: number; width: number; height: number; health: number;
    grounded: boolean; climbing?: boolean; maskOn?: boolean; facing?: -1 | 1;
    medicompTreatment?: unknown; attackFlash?: number; weaponCooldown?: number;
    melee?: { phase: string };
  };
  world: { missionId: string; platforms: readonly HuntBarrierPlatformV94[]; covers: readonly (AiOccluder & { id: string })[] };
  arsenal: { slots: readonly FieldGadgetSlotV1[] };
  tracks: HuntFieldGadgetTrackV1[];
  huntRites: RitesOfHuntV77;
  enemies: readonly HuntFieldGadgetEnemyV1[];
  boss: HuntFieldGadgetEnemyV1;
  brokenPillarIds: ReadonlySet<string>;
  regularTrophyDrops: readonly { enemyRuntimeId: string; sourceEnemyId: string; collected: boolean }[];
  /** Optional authored quest protection, in addition to boss and native rites. */
  protectedFieldSourceIdsV1?: readonly string[];
  fieldGadgetsV1?: FieldGadgetsStateV1;
  noiseEvents?: readonly NoiseEvent[];
}
const finite = (value: number) => Number.isFinite(value) && Math.abs(value) < 1e8;
const distance = (a: FieldGadgetPointV1, b: FieldGadgetPointV1) => Math.hypot(a.x - b.x, a.y - b.y);
const signatureFor = (sourceId: string) => `owner:${sourceId}`;
const trackIdFor = (id: string) => `track:${id}`;
const corpseIdFor = (id: string) => `corpse:${id}`;
const validId = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 128 && !/[\u0000-\u001f]/.test(value);
const validPoint = (value: FieldGadgetPointV1) => finite(value.x) && finite(value.y);
function nativeCorpse(state: HuntFieldGadgetBridgeStateV1, corpse: RiteCorpseV77): HuntFieldGadgetEnemyV1 | undefined {
  if (corpse.erased || !validPoint(corpse) || !finite(corpse.defeatedAt) || corpse.defeatedAt < 0 || corpse.defeatedAt > state.elapsed) return;
  const enemy = state.enemies.find(candidate => candidate.id === corpse.id);
  if (!enemy || enemy.boss || enemy.id === state.boss.id || enemy.alive || !enemy.active || enemy.health !== 0 ||
      enemy.archetype !== corpse.sourceEnemyId || enemy.kind !== corpse.kind || enemy.riteDefeatedAt !== corpse.defeatedAt) return;
  // Coordinates are read only after the actual death proof has been checked.
  if (![enemy.x, enemy.y, enemy.width, enemy.height].every(finite) || enemy.width <= 0 || enemy.height <= 0 ||
      Math.abs(corpse.x - enemy.x - enemy.width / 2) > 1e-4 || Math.abs(corpse.y - enemy.y - enemy.height) > 1e-4) return;
  return enemy;
}

export function buildHuntFieldGadgetContextV1(state: HuntFieldGadgetBridgeStateV1): FieldGadgetContextV1 {
  const runId = state.insertion?.runId || state.insertionRunId || state.huntRites.runId;
  const missionId = state.world.missionId;
  const ownerMatches = runId === state.huntRites.runId && missionId === state.huntRites.missionId;
  const actor = { x: state.player.x + state.player.width / 2, y: state.player.y + state.player.height,
    health: state.player.health, alive: state.player.health > 0 && state.phase !== "dead",
    grounded: state.player.grounded && !state.player.climbing,
    interrupted: !!state.player.medicompTreatment || !!state.huntRites.operation ||
      (state.player.attackFlash ?? 0) > 0 || (state.player.weaponCooldown ?? 0) > 0 ||
      (!!state.player.melee && state.player.melee.phase !== "idle") };
  const covers = state.world.covers.filter(cover => !state.brokenPillarIds.has(cover.id));
  const canSee = (from: FieldGadgetPointV1, to: FieldGadgetPointV1): boolean => {
    if (!validPoint(from) || !validPoint(to)) return false;
    // Both native footprints and corpses are anchored at the floor/feet. Lift
    // the eye and contact segment like the existing rites adapter does.
    const eye = { x: from.x, y: from.y - Math.min(48, state.player.height * 0.4) };
    const contact = { x: to.x, y: to.y - 6 };
    return !huntStructuralBarrierV94(eye, contact, state.world.platforms) && calculateLineOfSightOcclusion(eye, contact, covers) < 0.72;
  };
  const context: FieldGadgetContextV1 = { runId, missionId, now: state.elapsed, actor, slots: state.arsenal.slots,
    suspended: state.paused || state.phase === "finished" || state.phase === "dead" || !ownerMatches,
    scanEnabled: state.player.maskOn !== false, traces: [], canSee };
  if (!ownerMatches || !finite(state.elapsed) || state.elapsed < 0) return context;
  const protectedIds = new Set(state.protectedFieldSourceIdsV1 ?? []);
  protectedIds.add(state.boss.id);
  // Identity lookup is the only access to living enemy records in track mapping.
  const sources = new Map(state.enemies.map(enemy => [enemy.id, { id: enemy.id, boss: enemy.boss }]));
  sources.set(state.boss.id, { id: state.boss.id, boss: true });
  const traces: FieldGadgetTraceV1[] = [];
  for (const track of state.tracks) {
    const source = track.sourceId === "hunter" ? { id: "hunter", boss: false } : sources.get(track.sourceId);
    if (!source || !validId(track.id) || !validId(track.sourceId) || !validPoint(track) ||
        (track.ownerId !== undefined && track.ownerId !== track.sourceId) || !finite(track.createdAtSeconds) ||
        track.createdAtSeconds < 0 || track.createdAtSeconds > state.elapsed || !finite(track.lifetimeSeconds) || track.lifetimeSeconds <= 0 ||
        track.createdAtSeconds + track.lifetimeSeconds <= state.elapsed || !finite(track.intensity) || track.intensity <= 0) continue;
    const protectedTrace = source.boss || protectedIds.has(source.id);
    traces.push({ id: trackIdFor(track.id), sourceId: track.sourceId, signature: signatureFor(track.sourceId), kind: "footprint",
      x: track.x, y: track.y, createdAt: track.createdAtSeconds, expiresAt: track.createdAtSeconds + track.lifetimeSeconds,
      sampleable: track.sourceId !== "hunter" && state.player.maskOn !== false,
      cleanable: !protectedTrace, protected: protectedTrace });
  }
  for (const corpse of state.huntRites.corpses) {
    const enemy = nativeCorpse(state, corpse);
    if (!enemy || !validId(corpse.id)) continue;
    const trophyResolved = !state.regularTrophyDrops.some(drop => drop.enemyRuntimeId === enemy.id && !drop.collected);
    const protectedCorpse = corpse.protectedPrey || protectedIds.has(enemy.id);
    traces.push({ id: corpseIdFor(corpse.id), sourceId: enemy.id, signature: signatureFor(enemy.id), kind: "corpse",
      x: corpse.x, y: corpse.y, createdAt: corpse.defeatedAt,
      // The physical body persists in the native scene; this is a short-lived
      // observation proof, refreshed only while that same real body exists.
      expiresAt: state.elapsed + FIELD_GADGET_OBSERVATION_SECONDS_V1,
      sampleable: state.player.maskOn !== false && state.elapsed - corpse.defeatedAt <= 120,
      cleanable: !protectedCorpse && trophyResolved && state.huntRites.completedEventIds.length < 1024,
      protected: protectedCorpse, trophyResolved });
  }
  return { ...context, traces };
}

export function nearestHuntFieldGadgetTraceV1(context: FieldGadgetContextV1, kind: "sample" | "clean"): FieldGadgetTraceV1 | null {
  if (context.suspended || !context.actor.alive || !context.actor.grounded || context.actor.interrupted ||
      (kind === "sample" && context.scanEnabled === false)) return null;
  const range = FIELD_GADGET_RULES_V1[kind === "sample" ? "wolf-trace-syringe" : "wolf-cleaner"].contactPx;
  return context.traces.filter(trace => trace.createdAt <= context.now && trace.expiresAt > context.now &&
    (kind === "sample" ? trace.sampleable : trace.cleanable && !trace.protected && (trace.kind !== "corpse" || trace.trophyResolved)) &&
    distance(context.actor, trace) <= range && context.canSee(context.actor, trace))
    .sort((a, b) => distance(context.actor, a) - distance(context.actor, b) || b.createdAt - a.createdAt || a.id.localeCompare(b.id))[0] ?? null;
}

/** Applies only the effects of completed contact actions to the native scene.
 * It never changes health, alive flags, drops, trophies, honor or AI memory. */
export function applyHuntFieldGadgetEventsV1(state: HuntFieldGadgetBridgeStateV1, events: readonly FieldGadgetEventV1[]): {
  cleanedTraceIds: string[]; noiseEvents: NoiseEvent[]; message: string;
} {
  const context = buildHuntFieldGadgetContextV1(state);
  const cleanedTraceIds: string[] = [], noiseEvents: NoiseEvent[] = [];
  const acceptedActions = new Set<string>();
  if (context.suspended || !context.actor.alive || context.actor.interrupted || !context.actor.grounded) return { cleanedTraceIds, noiseEvents, message: "" };
  for (const event of events) {
    if ((event.kind !== "cleaned" && event.kind !== "sampled") || !event.id.startsWith(`${context.runId}:field:`) ||
        !finite(event.at) || Math.abs(event.at - context.now) > 1e-6) continue;
    const trace = context.traces.find(candidate => candidate.id === event.traceId);
    if (!trace || distance(context.actor, trace) > 86 || !context.canSee(context.actor, trace)) continue;
    if (event.kind === "sampled") {
      if (trace.sampleable && context.scanEnabled !== false && trace.signature === event.signature) acceptedActions.add(event.id);
      continue;
    }
    if (!trace.cleanable || trace.protected || trace.sourceId !== event.sourceId || trace.kind !== event.traceKind ||
        (trace.kind === "corpse" && !trace.trophyResolved)) continue;
    if (trace.kind === "footprint") {
      const originalId = trace.id.slice("track:".length);
      if (!state.tracks.some(track => track.id === originalId && track.sourceId === event.sourceId)) continue;
      state.tracks = state.tracks.filter(track => track.id !== originalId || track.sourceId !== event.sourceId);
    } else if (trace.kind === "corpse") {
      const corpseId = trace.id.slice("corpse:".length);
      const corpse = state.huntRites.corpses.find(candidate => candidate.id === corpseId);
      if (!corpse || !nativeCorpse(state, corpse) || state.huntRites.completedEventIds.includes(`erase:${corpseId}`) ||
          state.huntRites.completedEventIds.length >= 1024) continue;
      state.huntRites = { ...state.huntRites,
        elapsed: Math.max(state.huntRites.elapsed, event.at),
        corpses: state.huntRites.corpses.map(candidate => candidate.id === corpseId ? { ...candidate, erased: true } : candidate),
        completedEventIds: [...state.huntRites.completedEventIds, `erase:${corpseId}`],
        carryingCorpseId: state.huntRites.carryingCorpseId === corpseId ? null : state.huntRites.carryingCorpseId };
    } else continue;
    acceptedActions.add(event.id); cleanedTraceIds.push(trace.id);
  }
  const noiseIds = new Set(state.noiseEvents?.map(event => event.id) ?? []);
  if (state.world.missionId !== ACHERON_VACUUM_MISSION) for (const event of events) {
    if (event.kind !== "noise" || !acceptedActions.has(event.id.replace(/:noise$/, "")) || noiseIds.has(event.id)) continue;
    const noise = fieldGadgetNoiseV1(event, "hunter");
    if (noise) { noiseEvents.push(noise); noiseIds.add(noise.id); }
  }
  return { cleanedTraceIds, noiseEvents,
    message: cleanedTraceIds.length ? "Trace de chasse nettoyée ; aucun trophée ou honneur supplémentaire." : "" };
}

/** World-coordinate overlay. Call under the same camera transform as native
 * tracks. Sprite contact uses the provided modular hand, never an invented rig. */
export function drawHuntFieldGadgetsV1(context: CanvasRenderingContext2D, bank: HuntSupportAssetBankV1,
  state: Pick<HuntFieldGadgetBridgeStateV1, "fieldGadgetsV1" | "elapsed" | "player">,
  actorAnchor?: FieldGadgetPointV1): void {
  const field = state.fieldGadgetsV1;
  if (!field) return;
  context.save();
  if (state.player.maskOn !== false) for (const observation of field.observations) {
    if (observation.expiresAt <= state.elapsed) continue;
    const age = Math.max(0, state.elapsed - observation.observedAt);
    context.save();
    context.globalAlpha = Math.max(0.18, 1 - age / FIELD_GADGET_OBSERVATION_SECONDS_V1);
    context.strokeStyle = "#70d6d5"; context.fillStyle = "#b3f1e8"; context.lineWidth = 1.5;
    context.shadowColor = "rgba(0,0,0,0.8)"; context.shadowBlur = 2; context.shadowOffsetX = 0; context.shadowOffsetY = 0;
    context.beginPath(); context.ellipse(observation.x, observation.y - 3, 10, 4, 0, 0, Math.PI * 2); context.stroke();
    context.font = "10px monospace"; context.textAlign = "center";
    const label = `${age < 0.3 ? "Trace" : "Relevé"} · ${age.toFixed(1)} s`;
    context.strokeStyle = "#071014"; context.lineWidth = 2.2; context.lineJoin = "round";
    context.strokeText(label, observation.x, observation.y - 13); context.fillText(label, observation.x, observation.y - 13);
    context.restore();
  }
  context.globalAlpha = 1;
  const operation = field.operation;
  if (operation) {
    const duration = operation.completesAt - operation.startedAt;
    const progress = Math.max(0, Math.min(1, (state.elapsed - operation.startedAt) / duration));
    const x = state.player.x + state.player.width / 2, y = state.player.y - 20;
    context.fillStyle = "#06131ddd"; context.fillRect(x - 35, y, 70, 5);
    context.fillStyle = operation.gadgetId === "wolf-cleaner" ? "#66b8eb" : "#70d6d5";
    context.fillRect(x - 35, y, 70 * progress, 5);
    context.font = "10px monospace"; context.textAlign = "center";
    context.fillText(operation.gadgetId === "wolf-cleaner" ? "Dissolution" : "Prélèvement", x, y - 5);
    if (actorAnchor) drawHuntSupportSpriteV1(context, bank, operation.gadgetId, actorAnchor.x, actorAnchor.y,
      { width: operation.gadgetId === "wolf-cleaner" ? 25 : 34, facing: state.player.facing ?? 1, anchor: "authored" });
  }
  context.restore();
}
