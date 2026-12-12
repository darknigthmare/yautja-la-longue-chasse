/** Prepared encounters, then real simulation commands only. Positioning occurs
 * once before observation; no health, stun, death, clock, attack or capture
 * outcome is injected. No campaign or inventory is written by this fixture. */
import { createReserveHuntFieldV1, reserveHuntFieldValidV1, stepReserveHuntField,
  type ReserveHuntFieldV1, type ReserveHuntInputV1 } from '../../app/game/systems/reserveHuntSimulationV1';
import { upgradeReserveHuntFieldV2 } from '../../app/game/systems/reserveHuntSimulationV2';
import type { ReserveHuntDraftV1 } from '../../app/game/systems/reserveHuntV1';
import { reserveHuntWorldV2 } from '../../app/game/systems/reserveHuntWorldsV2';
import { enableReserveHuntTacticsV1 } from '../../app/game/systems/reserveHuntTacticsV1';
import type { Loadout } from '../../app/game/types';
import { endgameCaptureArtV2 } from '../../app/game/systems/endgameCaptureArtV2';
import { observeReserveOriginalFaunaActionsV7, reserveOriginalFaunaFieldActionV7,
  type ReserveFaunaActionTimelineV7 } from '../../app/game/systems/reserveOriginalFaunaActionTimelineV7';
import { resolveReserveHuntArtPresentationV5, type ReserveHuntArtPresentationInputV5 } from '../../app/game/systems/reserveHuntArtPresentationV5';

type Entry = { id: string; reserveDefinitionId: string };
export type FaunaEngineSampleV7 = {
  input: ReserveHuntArtPresentationInputV5;
  evidence: { tick: number; phase: string; prey: ReserveHuntFieldV1['prey'][number]; playerHp: number;
    lastAttack: NonNullable<ReserveHuntFieldV1['hybrid']>['lastAttack'];
    tactic: unknown; feedback: unknown; fieldValid: boolean; observedDeathTick?: number };
};
export type FaunaEngineRecipeV7 = { id: string; samples: Record<string, FaunaEngineSampleV7>;
  commands: { branch: string; tick: number; input: ReserveHuntInputV1 }[];
  setup: { sceneId: string; player: { x: number; y: number }; prey: { x: number; y: number }; runId: string } };

function prepare(entry: Entry) {
  const draft: ReserveHuntDraftV1 = { worldId: 'vharuun', source: 'stasis', preyIds: [], allyIds: [], houndId: null, mountId: null,
    equipment: 'standard', preyArmament: 'original', doctrine: 'clan', headStartSeconds: 0, dropZoneId: 'near' };
  const loadout: Loadout = { armorId: 'hunter', weaponIds: ['plasma-caster', 'wristblades'], gearIds: ['netgun', 'motion-sensor'] };
  let field = upgradeReserveHuntFieldV2(createReserveHuntFieldV1({ runId: 'fauna-v7-qa:' + entry.id,
    shipId: 'classic-predator-spaceship', draft, loadout, paidCost: 64, launchRevision: 1,
    prey: [{ id: 'qa:' + entry.id, definitionId: entry.reserveDefinitionId, source: 'stasis' }], supports: [] }));
  const scene = reserveHuntWorldV2(field.worldId)!.scenes.find(value => value.mode === 'belt')!;
  const hybrid = field.hybrid!, prey = field.prey[0];
  const playerPoint = { x: scene.spawn.x, y: scene.spawn.y }, preyPoint = { x: scene.spawn.x + 65, y: scene.spawn.y };
  for (const [body, motion, point] of [[field.player, hybrid.player, playerPoint], [prey, hybrid.actors[prey.id], preyPoint]] as const) {
    Object.assign(body, point);
    Object.assign(motion, { sceneId: scene.id, z: 0, vz: 0, grounded: true, lastSafeX: point.x, lastSafeY: point.y,
      lastPortalTick: Math.max(0, field.tick - 30), route: [], routeGoal: '', routeTick: field.tick });
  }
  field.player.facing = 1; prey.facing = -1;
  hybrid.sceneId = scene.id; hybrid.transition = null;
  if (!hybrid.visitedSceneIds.includes(scene.id)) hybrid.visitedSceneIds.push(scene.id);
  field = enableReserveHuntTacticsV1(field);
  for (let i = 0; i < 120; i++) field = stepReserveHuntField(field);
  if (!reserveHuntFieldValidV1(field) || field.prey[0].status !== 'active') throw Error('Invalid prepared encounter: ' + entry.id);
  return { field, setup: { sceneId: scene.id, player: playerPoint, prey: preyPoint, runId: field.runId } };
}

/** This same recipe is consumed by the unit test and the browser. The browser
 * draws inputs derived from witnessed controller states, not fabricated ages. */
export function reserveOriginalFaunaEngineRecipeV7(entry: Entry): FaunaEngineRecipeV7 {
  const prepared = prepare(entry), samples: Record<string, FaunaEngineSampleV7> = {}, commands: FaunaEngineRecipeV7['commands'] = [];
  let field = prepared.field, timeline: ReserveFaunaActionTimelineV7 = observeReserveOriginalFaunaActionsV7(null, field);
  const preyStatus = () => field.prey[0].status;
  const base = { art: endgameCaptureArtV2(entry.id), definitionId: entry.reserveDefinitionId, facing: 1 as const };
  const record = (key?: string) => {
    const prey = field.prey[0], action = reserveOriginalFaunaFieldActionV7(field, timeline, prey.id);
    if (!action) return;
    const input: ReserveHuntArtPresentationInputV5 = { ...base, ...action, tick: field.tick };
    const selected = resolveReserveHuntArtPresentationV5(input), name = key ?? (selected.art.src.endsWith('-actions.png') ? 'frame-' + selected.frameIndex : input.pose);
    if (samples[name]) return;
    const tactic = field.hybrid!.tactics?.prey[prey.id], feedback = field.hybrid!.tactics?.feedback.filter(value => value.preyId === prey.id);
    samples[name] = structuredClone({ input, evidence: { tick: field.tick, phase: field.phase, prey,
      playerHp: field.player.hp, lastAttack: field.hybrid!.lastAttack, tactic, feedback,
      fieldValid: reserveHuntFieldValidV1(field), observedDeathTick: timeline.actors[prey.id]?.deathTick } });
  };
  const step = (input: ReserveHuntInputV1, branch: string) => {
    const priorTick = field.tick;
    field = stepReserveHuntField(field, input);
    if (field.tick === priorTick) throw Error(entry.id + ': encounter stopped before ' + branch + ' at ' + field.phase);
    commands.push({ branch, tick: field.tick, input: { ...input } });
    timeline = observeReserveOriginalFaunaActionsV7(timeline, field); record();
  };
  for (let i = 0; i < 180 && !samples['frame-3']; i++) step({}, 'hostile-attack');
  if (![0, 1, 2, 3].every(index => samples['frame-' + index])) throw Error(entry.id + ': actual hostile attack did not reach all four phases');

  // Independent branch from the same prepared encounter: use the actual net
  // command until living restraint, then branch to capture and lethal damage.
  field = structuredClone(prepared.field); timeline = observeReserveOriginalFaunaActionsV7(null, field);
  for (let i = 0; i < 180 && preyStatus() !== 'stunned'; i++) step({ attack: 'stun' }, 'player-impact');
  if (preyStatus() !== 'stunned') throw Error(entry.id + ': real stun commands did not immobilize the prey');
  record('restrained');
  const stunned = structuredClone(field), stunnedTimeline = timeline;
  for (let i = 0; i < 400 && preyStatus() !== 'dead'; i++) step({ attack: 'lethal' }, 'lethal-transition');
  if (preyStatus() !== 'dead') throw Error(entry.id + ': real lethal commands did not produce death');
  for (let i = 0; i < 30; i++) step({}, 'settled-corpse');
  timeline = observeReserveOriginalFaunaActionsV7(null, field); record('loaded-dead');

  field = stunned; timeline = stunnedTimeline;
  for (let i = 0; i < 150 && preyStatus() !== 'captured'; i++) {
    const difference = field.prey[0].x - field.player.x;
    step({ capture: true, move: Math.abs(difference) > 70 ? difference > 0 ? 1 : -1 : 0 }, 'living-capture');
  }
  if (preyStatus() !== 'captured') throw Error(entry.id + ': real capture command did not secure living prey');
  record('stasis');
  return { id: entry.id, setup: prepared.setup, samples, commands };
}
