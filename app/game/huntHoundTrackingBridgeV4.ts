/** Native-scene adapter for Pister. The scene remains the sole owner of animals,
 * prey, footprints, Wolf supplies and physical leash state. No enemy coordinate
 * is read to find a trail; existing gadget validation maps the native evidence. */
import { buildHuntFieldGadgetContextV1, type HuntFieldGadgetBridgeStateV1 } from "./huntFieldGadgetBridgeV1";
import { calculateLineOfSightOcclusion } from "./systems/huntSystems";
import { huntStructuralBarrierV94 } from "./systems/huntStructuralBarrierV94";
import { constrainHoundLeashCollarV1, isHoundLeashSegmentClearV1, type HoundLeashEnvironmentV1 } from "./systems/houndLeashV1";
import { houndOrderModeV147, stepHoundFieldV147, type FieldPreyV147, type HoundFieldEventV147, type HoundFieldV147 } from "./systems/huntingHoundsV147";
import { createHoundTrackingV4, restoreHoundTrackingV4, stepHoundTrackingV4,
  type HoundTrackingContextV4, type HoundTrackingEventV4, type HoundTrackingStateV4 } from "./systems/houndTrackingV4";

export interface HuntHoundTrackingBridgeStateV4 extends HuntFieldGadgetBridgeStateV1 {
  world: HuntFieldGadgetBridgeStateV1["world"] & { floorY: number };
  houndTrackingV4?: HoundTrackingStateV4;
}
export interface HuntHoundTrackingStepInputV4 {
  dt: number; player: { x: number; y: number }; prey: readonly FieldPreyV147[];
  leash?: HoundLeashEnvironmentV1;
  /** Preserve the native ground collision solver in every order, including Pister. */
  resolveMotion?: Parameters<typeof stepHoundFieldV147>[1]["resolveMotion"];
  /** Only after an accepted explicit Pister / tracker-signature command. */
  restart?: boolean;
}
export interface HuntHoundTrackingStepV4 {
  field: HoundFieldV147; state: HoundTrackingStateV4;
  events: HoundFieldEventV147[]; trackingEvents: HoundTrackingEventV4[];
  leashHand?: { x: number; y: number };
}

export function buildHuntHoundTrackingContextV4(scene: HuntHoundTrackingBridgeStateV4, field: HoundFieldV147,
  leash?: HoundLeashEnvironmentV1): HoundTrackingContextV4 {
  const native = buildHuntFieldGadgetContextV1(scene);
  const covers = scene.world.covers.filter(cover => !scene.brokenPillarIds.has(cover.id));
  const solids = covers.filter(cover => cover.protection >= 0.5);
  const gadgets = scene.fieldGadgetsV1;
  const matchingGadgets = gadgets?.runId === native.runId && gadgets.missionId === native.missionId && gadgets.elapsed <= native.now;
  const tether = field.leashV1;
  const environment = leash ?? (tether ? { hand: tether.hand,
    collarOffset: { x: tether.collar.x - field.x, y: tether.collar.y - field.y } } : undefined);
  return {
    runId: native.runId, missionId: native.missionId, now: native.now,
    suspended: native.suspended || !native.actor.alive || !Number.isFinite(scene.world.floorY),
    tracking: houndOrderModeV147(field.order, field.aptitude) === "track",
    hound: { id: field.houndId, x: field.x, y: field.y, available: !field.dead && !field.wounded && field.health > 0,
      tracker: field.aptitude === "tracker" },
    traces: native.traces.filter(trace => trace.sourceId !== "hunter"),
    sample: matchingGadgets ? gadgets.sample : null,
    observations: matchingGadgets ? gadgets.observations : [],
    cleanedIds: matchingGadgets ? gadgets.cleanedIds : [],
    canSense: (from, to) => {
      const nose = { x: from.x, y: from.y - 24 }, evidence = { x: to.x, y: to.y - 6 };
      return !huntStructuralBarrierV94(nose, evidence, scene.world.platforms) && calculateLineOfSightOcclusion(nose, evidence, covers) < 0.72;
    },
    blocked: target => {
      // The existing hound is ground-bound. Test both low and upper body lines;
      // one-way ledges and destroyed cover keep their native semantics.
      for (const height of [4, 32]) {
        const from = { x: field.x, y: field.y - height }, to = { x: target.x, y: field.y - height };
        if (huntStructuralBarrierV94(from, to, scene.world.platforms) || !isHoundLeashSegmentClearV1(from, to, solids)) return "obstacle";
      }
      if (tether?.attached && environment && Math.abs(target.x - field.x) > 0.001) {
        const offset = environment.collarOffset ?? { x: 0, y: 0 };
        const collar = { x: field.x + offset.x, y: field.y + offset.y };
        const wanted = { x: collar.x + Math.sign(target.x - field.x), y: collar.y };
        const permitted = constrainHoundLeashCollarV1(tether, collar, wanted, environment.hand, environment.obstacles);
        if (Math.hypot(permitted.position.x - collar.x, permitted.position.y - collar.y) < 0.001) return "leash";
      }
      return null;
    },
  };
}

/** Drop-in replacement for the native step, with its same motion/chain solver.
 * For tracking, the native heel destination is temporarily the observed footprint
 * and its returned command is restored. No synthetic prey is passed to combat.
 * The old mark event is deliberately absent: it would reveal the living actor. */
export function stepHuntHoundTrackingV4(scene: HuntHoundTrackingBridgeStateV4, field: HoundFieldV147,
  input: HuntHoundTrackingStepInputV4): HuntHoundTrackingStepV4 {
  const context = buildHuntHoundTrackingContextV4(scene, field, input.leash);
  const scope = { runId: context.runId, missionId: context.missionId, houndId: field.houndId, now: context.now };
  const owned = scene.houndTrackingV4?.runId === scope.runId && scene.houndTrackingV4.missionId === scope.missionId &&
    scene.houndTrackingV4.houndId === scope.houndId ? scene.houndTrackingV4 : undefined;
  const previous = owned ?? createHoundTrackingV4(scope);
  if (context.suspended || !Number.isFinite(input.dt) || input.dt <= 0 || context.now < previous.elapsed)
    return { field, state: previous, events: [], trackingEvents: [] };
  const tracking = stepHoundTrackingV4(input.restart && context.tracking ? createHoundTrackingV4(scope) : previous, context);
  if (!context.tracking || !context.hound.available) {
    const native = stepHoundFieldV147(field, input);
    return { ...native, state: tracking.state, trackingEvents: tracking.events };
  }
  const target = tracking.state.phase === "following" ? tracking.state.target : null;
  const destination = target ? { x: target.x, y: field.y } : { x: field.x, y: field.y };
  const native = stepHoundFieldV147({ ...field, order: "recall", targetId: null, orderDone: true }, {
    dt: input.dt, player: destination, prey: [], leash: input.leash, resolveMotion: input.resolveMotion,
  });
  const reached = tracking.events.find(event => event.type === "evidence-reached" && event.first);
  const newSource = reached?.type === "evidence-reached" && !field.markedIds.includes(reached.sourceId) ? reached.sourceId : null;
  return { ...native, field: { ...native.field, order: field.order, targetId: tracking.state.sourceId,
    orderDone: field.orderDone || !!reached, ordersCompleted: field.ordersCompleted + (newSource ? 1 : 0),
    markedIds: newSource ? [...field.markedIds, newSource] : [...field.markedIds] },
    state: tracking.state, events: [], trackingEvents: tracking.events };
}

/** Strong scene restore for callers that already restored tracks and gadgets.
 * An old native mark or another hound/encounter cannot become tracking evidence. */
export function restoreHuntHoundTrackingV4(raw: unknown, scene: HuntHoundTrackingBridgeStateV4,
  field: HoundFieldV147): HoundTrackingStateV4 | null {
  const context = buildHuntHoundTrackingContextV4(scene, field);
  const state = restoreHoundTrackingV4(raw, { runId: context.runId, missionId: context.missionId, houndId: field.houndId, now: context.now });
  if (!state || (!context.tracking && state.phase !== "idle") || (!context.hound.available && state.phase !== "idle")) return null;
  if (state.target && (state.target.expiresAt <= context.now || context.cleanedIds.includes(state.target.traceId) ||
      !context.traces.some(trace => trace.id === state.target!.traceId && trace.sourceId === state.target!.sourceId &&
        trace.signature === state.target!.signature && trace.createdAt === state.target!.createdAt && trace.x === state.target!.x && trace.y === state.target!.y))) return null;
  if (state.sourceId && !context.traces.some(trace => trace.sourceId === state.sourceId) &&
      !scene.enemies.some(enemy => enemy.id === state.sourceId) && scene.boss.id !== state.sourceId) return null;
  return state;
}
