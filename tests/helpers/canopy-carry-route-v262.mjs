/** QA only: actual recorded movement around the parked footprint, never a state teleport. */
export const idleCanopyInputV262 = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
export function canopyCarryRecorderV262(W, setup, start = { energy: 67, condition: 83 }, modelId = 'canopy_glider') {
  let state = W.createOpenWorldV225(modelId, { ...start, ...setup, convoy: setup.convoy ?? undefined,
    expeditions: Object.fromEntries((setup.expeditions ?? []).map(id => [id, true])) });
  const segments = [];
  return { segments, setup, start, get state() { return state; },
    step(input = idleCanopyInputV262, count = 1) {
      for (let i = 0; i < count; i++) { W.encodeTravelInputV227(segments, input); state = W.stepOpenWorldV225(state, input).state; }
      return state;
    },
  };
}
const difference = (target, heading) => Math.atan2(Math.sin(target - heading), Math.cos(target - heading));
export function turnCanopyActorV262(record, heading) {
  for (let n = 0; n < 800; n++) {
    const error = difference(heading, record.state.heading);
    if (Math.abs(error) < .02 && Math.abs(record.state.speed) < .1) return;
    record.step({ ...idleCanopyInputV262, brake: true, steer: Math.abs(error) < .02 ? 0 : Math.sign(error) });
  }
  throw new Error('QA turn did not converge');
}
export function walkCanopyActorV262(record, point) {
  for (let n = 0; n < 1800; n++) {
    const state = record.state, distance = Math.hypot(point.x - state.x, point.y - state.y);
    if (distance < 4 && Math.abs(state.speed) < .1) return;
    const error = difference(Math.atan2(point.y - state.y, point.x - state.x), state.heading);
    const brake = distance < Math.max(3, state.speed * state.speed / 480 + 2) || Math.abs(error) > .25;
    record.step({ ...idleCanopyInputV262, throttle: brake ? 0 : 1, brake,
      steer: Math.abs(error) < .018 ? 0 : Math.sign(error) });
  }
  throw new Error('QA walk did not converge at ' + JSON.stringify({ point, state: { x: record.state.x, y: record.state.y, log: record.state.log } }));
}
export function approachCanopyForCarryV262(W, C, setup, start) {
  const record = canopyCarryRecorderV262(W, setup, start);
  record.step({ ...idleCanopyInputV262, toggleMobility: true });
  if (!record.state.mobilityV238?.parked) throw new Error('QA departure cannot dismount');
  const parked = record.state.mobilityV238.parked, point = C.canopyPickupPointV262(parked);
  walkCanopyActorV262(record, { x: record.state.x, y: parked.y + 65 });
  walkCanopyActorV262(record, { x: point.x, y: parked.y + 65 });
  walkCanopyActorV262(record, point);
  turnCanopyActorV262(record, Math.cos(parked.heading) >= 0 ? 0 : Math.PI);
  record.step(idleCanopyInputV262, 2);
  if (!C.canopyCarryActionV262(record.state).available) throw new Error(C.canopyCarryActionV262(record.state).reason);
  return record;
}
