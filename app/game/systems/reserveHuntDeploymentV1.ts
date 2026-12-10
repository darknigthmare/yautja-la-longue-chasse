/** A deterministic, owner-run deployment manifest. The same saved ticks drive
 * the falling bodies, the cinematic and the playable handoff. Equipment cargo
 * represents the already frozen loadout; it never grants a second inventory. */
import type { ReserveHuntFieldV1 } from './reserveHuntSimulationV1';
import type { ReserveTransportV1 } from './reserveHuntCatalogueV1';
import { reservePreyLabelV1 } from './reserveHuntCatalogueV1';
import { reserveHuntInsertionPositionsV2, RESERVE_HYBRID_PHYSICS_V2 } from './reserveHuntSimulationV2';
import { RESERVE_EXPANSE_SUFFIX_V3 } from './reserveHuntExpanseV3';

export const RESERVE_DEPLOYMENT_RULES_V1 = 'airdrop-v1' as const;
export type ReserveHuntDeploymentKindV1 = 'player' | 'prey' | 'support' | 'cargo';
export interface ReserveHuntDeploymentEventV1 {
  id: string; kind: ReserveHuntDeploymentKindV1; name: string;
  sceneId: string; x: number; y: number; transport: ReserveTransportV1;
  releaseTick: number; openTick: number; landTick: number; readyTick: number;
}
export interface ReserveHuntDeploymentStateV1 {
  version: 1; rules: typeof RESERVE_DEPLOYMENT_RULES_V1; runId: string;
  readyTick: number; preyReadyTick: number; hunterReleaseTick: number;
  loadout: { weaponIds: string[]; gearIds: string[]; equipment: ReserveHuntFieldV1['draft']['equipment'] };
  events: ReserveHuntDeploymentEventV1[];
}
export interface ReserveHuntDeploymentEventReadoutV1 extends ReserveHuntDeploymentEventV1 {
  height: number; progress: number;
  phase: 'waiting' | 'freefall' | 'braking' | 'landed' | 'ready';
  canopyOpen: boolean;
}
export interface ReserveHuntDeploymentReadoutV1 {
  enabled: boolean; active: boolean;
  stage: 'prey' | 'head-start' | 'cargo' | 'hunter' | 'ready' | 'complete';
  label: string; focusSceneId: string; focusActorIds: string[]; readyTick: number;
  events: ReserveHuntDeploymentEventReadoutV1[];
}
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const duration = (transport: ReserveTransportV1) => transport === 'heavy' ? 168 : transport === 'pod' ? 132 : 150;

function manifest(field: ReserveHuntFieldV1): ReserveHuntDeploymentStateV1 {
  const expanded = field.worldId.endsWith(RESERVE_EXPANSE_SUFFIX_V3), descent = expanded ? 240 : 150;
  const fallTicks = expanded ? 108 : 36;
  const positions = reserveHuntInsertionPositionsV2(field);
  const events: ReserveHuntDeploymentEventV1[] = field.prey.flatMap((actor, index) => {
    if (actor.source !== 'stasis') return [];
    const releaseTick = (expanded ? 90 : 18) + index * 18, landTick = releaseTick + duration(actor.transport) + (expanded ? 90 : 0);
    return [{ ...positions.prey[index], kind: 'prey' as const, name: reservePreyLabelV1(actor.definitionId, actor.id),
      transport: actor.transport, releaseTick, openTick: releaseTick + fallTicks, landTick, readyTick: landTick + 18 }];
  });
  const preyReadyTick = Math.max(0, ...events.map(event => event.readyTick));
  // The chosen head start starts after the last prey is ready and precedes
  // cargo release. A separate descent leaves each landing readable even at 0 s.
  const hunterLand = Math.max(expanded ? 420 : 240, preyReadyTick + descent + 60 + field.draft.headStartSeconds * 30);
  const readyTick = hunterLand + 36, hunterReleaseTick = hunterLand - descent;
  const cargoLand = hunterLand - 60;
  events.push({ id: `cargo:${field.runId}:loadout`, kind: 'cargo', name: 'Caisse du paquetage de chasse',
    ...positions.cargo, transport: 'parachute', releaseTick: cargoLand - descent,
    openTick: cargoLand - descent + fallTicks, landTick: cargoLand, readyTick: cargoLand + 18 });
  field.supports.forEach((actor, index) => {
    const landTick = hunterLand - 30 - index * 9;
    const releaseTick = Math.max(0, landTick - duration(actor.transport) - (expanded ? 90 : 0));
    events.push({ ...positions.supports[index], kind: 'support', name: actor.name, transport: actor.transport,
      releaseTick, openTick: releaseTick + fallTicks, landTick, readyTick: landTick + 18 });
  });
  events.push({ id: 'player', kind: 'player', name: 'Chasseur', ...positions.player, transport: 'parachute',
    releaseTick: hunterReleaseTick, openTick: hunterReleaseTick + (expanded ? 114 : 42), landTick: hunterLand, readyTick });
  return { version: 1, rules: RESERVE_DEPLOYMENT_RULES_V1, runId: field.runId, readyTick, preyReadyTick, hunterReleaseTick,
    loadout: { weaponIds: [...field.loadout.weaponIds], gearIds: [...field.loadout.gearIds], equipment: field.draft.equipment }, events };
}

/** Freeze the real manifest once, after the selected field rules are attached. */
export function enableReserveHuntDeploymentV1(field: ReserveHuntFieldV1): ReserveHuntFieldV1 {
  if (!field.hybrid?.tactics || field.hybrid.habitat?.version !== 3 || !field.hybrid.rescue ||
      field.tick !== 0 || field.phase !== 'insertion') throw new TypeError('Le largage se choisit avec le manifeste avant le départ.');
  if (field.deploymentV1) return structuredClone(field);
  const next = structuredClone(field), deployment = manifest(next);
  next.deploymentV1 = deployment;
  next.player.landTick = deployment.readyTick;
  next.hybrid!.player.z = 480;
  next.hybrid!.preyEscapeTick = deployment.readyTick + RESERVE_HYBRID_PHYSICS_V2.escapeWindowTicks;
  for (const actor of [...next.prey, ...next.supports]) {
    const event = deployment.events.find(item => item.id === actor.id);
    if (!event) continue;
    actor.landTick = event.landTick;
    next.hybrid!.actors[actor.id].z = 480;
  }
  next.lastEvent = 'Largage confirmé. Les prises et le paquetage précèdent la mise en place du groupe.';
  return next;
}

export function reserveHuntDeploymentActiveV1(field: ReserveHuntFieldV1): boolean {
  return !!field.deploymentV1 && field.tick < field.deploymentV1.readyTick;
}
export function reserveHuntDeploymentHeightV1(event: ReserveHuntDeploymentEventV1, tick: number): number {
  if (tick <= event.releaseTick) return 480;
  if (tick >= event.landTick) return 0;
  const openingHeight = event.transport === 'parachute' ? 210 : event.transport === 'heavy' ? 240 : 180;
  if (tick < event.openTick) {
    const progress = (tick - event.releaseTick) / (event.openTick - event.releaseTick);
    return 480 - (480 - openingHeight) * progress * progress;
  }
  const progress = (tick - event.openTick) / (event.landTick - event.openTick);
  return openingHeight * Math.pow(1 - progress, 1.55);
}
export function reserveHuntDeploymentActorV1(field: ReserveHuntFieldV1, id: string): ReserveHuntDeploymentEventV1 | null {
  return field.deploymentV1?.events.find(event => event.id === id) ?? null;
}

export function reserveHuntDeploymentReadoutV1(field: ReserveHuntFieldV1): ReserveHuntDeploymentReadoutV1 {
  const deployment = field.deploymentV1, sceneId = field.hybrid?.sceneId ?? '';
  if (!deployment) return { enabled: false, active: false, stage: 'complete', label: '',
    focusSceneId: sceneId, focusActorIds: [], readyTick: 0, events: [] };
  const tick = field.tick;
  const events = deployment.events.map((event): ReserveHuntDeploymentEventReadoutV1 => ({ ...event,
    height: reserveHuntDeploymentHeightV1(event, tick), progress: clamp((tick - event.releaseTick) / (event.landTick - event.releaseTick), 0, 1),
    phase: tick < event.releaseTick ? 'waiting' : tick < event.openTick ? 'freefall' : tick < event.landTick ? 'braking' : tick < event.readyTick ? 'landed' : 'ready',
    canopyOpen: event.transport === 'parachute' && tick >= event.openTick && tick < event.landTick + 18,
  }));
  const prey = events.filter(event => event.kind === 'prey'), cargo = events.find(event => event.kind === 'cargo')!;
  const hunter = events.find(event => event.kind === 'player')!;
  const active = reserveHuntDeploymentActiveV1(field);
  const stage = !active ? 'complete' : prey.length && tick < deployment.preyReadyTick ? 'prey'
    : tick < cargo.releaseTick ? 'head-start' : tick < deployment.hunterReleaseTick ? 'cargo'
    : tick < hunter.landTick ? 'hunter' : 'ready';
  const label = stage === 'prey' ? 'Largage des prises · ouverture et réception'
    : stage === 'head-start' ? `Avance des proies · ${Math.ceil((cargo.releaseTick - tick) / 30)} s avant la dépose du paquetage`
    : stage === 'cargo' ? 'Paquetage en descente · zone de réception'
    : stage === 'hunter' ? 'Insertion du groupe · freinage et réception'
    : stage === 'ready' ? 'Au sol · reprise d’appui et préparation de la chasse' : 'Chasse engagée';
  const focused = stage === 'prey' || stage === 'head-start'
    ? prey.find(event => event.phase !== 'ready') ?? prey.at(-1) ?? hunter : stage === 'cargo' ? cargo : hunter;
  const living = focused.kind === 'prey' && tick >= focused.landTick ? field.hybrid?.actors[focused.id] : null;
  const focusSceneId = living?.sceneId ?? focused.sceneId;
  return { enabled: true, active, stage, label, focusSceneId,
    focusActorIds: events.filter(event => (field.hybrid?.actors[event.id]?.sceneId ?? event.sceneId) === focusSceneId).map(event => event.id),
    readyTick: deployment.readyTick, events };
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const exact = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
/** The manifest is regenerated from the frozen source, roster, loadout and
 * canonical landing geometry. Imports cannot invent cargo, an actor or a clock. */
export function reserveHuntDeploymentValidV1(field: ReserveHuntFieldV1, raw: unknown): raw is ReserveHuntDeploymentStateV1 {
  if (!record(raw) || !field.hybrid?.tactics || field.hybrid.habitat?.version !== 3 || !field.hybrid.rescue ||
      !exact(raw, ['version', 'rules', 'runId', 'readyTick', 'preyReadyTick', 'hunterReleaseTick', 'loadout', 'events']) ||
      raw.version !== 1 || raw.rules !== RESERVE_DEPLOYMENT_RULES_V1 || !Array.isArray(raw.events)) return false;
  const expected = manifest(field);
  if (JSON.stringify(raw) !== JSON.stringify(expected) || field.player.landTick !== expected.readyTick ||
      (field.tick < expected.readyTick) !== (field.phase === 'insertion')) return false;
  const hunter = expected.events.find(event => event.kind === 'player')!;
  if (field.tick < expected.readyTick && (field.hybrid.sceneId !== hunter.sceneId || field.player.x !== hunter.x || field.player.y !== hunter.y ||
      field.hybrid.player.z !== reserveHuntDeploymentHeightV1(hunter, field.tick) || field.hybrid.player.grounded !== (field.tick >= hunter.landTick))) return false;
  for (const event of expected.events) {
    if (event.kind !== 'prey' && event.kind !== 'support') continue;
    const actor = event.kind === 'prey' ? field.prey.find(item => item.id === event.id) : field.supports.find(item => item.id === event.id);
    const at = field.hybrid.actors[event.id];
    if (!actor || !at || actor.landTick !== event.landTick || actor.transport !== event.transport ||
        (field.tick < event.landTick) !== (actor.status === 'descending')) return false;
    if (field.tick < event.landTick && (actor.x !== event.x || actor.y !== event.y || at.sceneId !== event.sceneId ||
        at.grounded || at.z !== reserveHuntDeploymentHeightV1(event, field.tick))) return false;
  }
  return true;
}
