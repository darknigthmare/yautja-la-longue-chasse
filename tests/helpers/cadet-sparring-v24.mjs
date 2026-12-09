/** Test-only driver: it uses the public fixed-timestep update and records every
 * input. No save receipt, phase, actor position or result is assigned directly. */
export function cadetSparringDriverV24(engine, id) {
  let state = engine.createCadetSparringV24(id);
  const tape = [];
  const tick = (input = { x: 0, y: 0, action: false }, frames = 1) => {
    for (let index = 0; index < frames; index += 1) {
      if (state.status !== 'running') throw Error(`Training stopped: ${state.message}`);
      const last = tape.at(-1);
      if (last && last.x === input.x && last.y === input.y && last.action === input.action) last.frames += 1;
      else tape.push({ ...input, frames: 1 });
      state = engine.stepCadetSparringV24(state, input);
    }
    return state;
  };
  const waitUntil = predicate => {
    for (let attempts = 0; !predicate(state); attempts += 1) {
      if (attempts > 600) throw Error(`Timed condition not reached: ${state.message}`);
      tick();
    }
  };
  const moveTo = (x, y, escort = false) => {
    for (let attempts = 0; Math.hypot(state.player.x - x, state.player.y - y) > 3; attempts += 1) {
      if (attempts > 600) throw Error(`Unable to reach ${x},${y}: ${JSON.stringify(state)}`);
      if (escort && state.ally && Math.hypot(state.player.x - state.ally.x, state.player.y - state.ally.y) > 55) {
        tick();
        continue;
      }
      const dx = x - state.player.x, dy = y - state.player.y;
      tick({ x: Math.abs(dx) <= 2 ? 0 : Math.sign(dx), y: Math.abs(dy) <= 2 ? 0 : Math.sign(dy), action: false });
    }
  };
  const action = () => {
    if (state.actionDown) tick();
    return tick({ x: 0, y: 0, action: true });
  };
  return { tick, waitUntil, moveTo, action, get state() { return state; }, tape };
}

export function cadetSparringSolutionV24(engine, id) {
  const run = cadetSparringDriverV24(engine, id);
  if (id === 'cadet-sable') {
    run.moveTo(120, 70);
    run.action();
    run.moveTo(360, 70);
    run.moveTo(360, 230);
    run.moveTo(520, 230);
    run.moveTo(520, 150);
    run.waitUntil(state => (state.phaseTick + 1) % 120 >= 70 && !state.actionDown);
    run.action();
    run.moveTo(530, 275);
    run.action();
    run.moveTo(530, 320, true);
    run.moveTo(80, 320, true);
    run.moveTo(80, 280, true);
    run.waitUntil(state => Math.hypot(state.ally.x - 80, state.ally.y - 280) < 30 && !state.actionDown);
    run.action();
  } else {
    run.moveTo(80, 320);
    run.moveTo(500, 320);
    run.moveTo(500, 260);
    run.action();
    run.waitUntil(state => state.phaseTick === 84);
    run.action();
    run.waitUntil(state => state.phaseTick === 204);
    run.action();
    run.waitUntil(state => state.phase === 2);
    run.moveTo(500, 320);
    run.moveTo(80, 320);
    run.moveTo(80, 280);
    run.action();
  }
  if (run.state.status !== 'success') throw Error(`Solution failed for ${id}: ${JSON.stringify(run.state)}`);
  return { tape: run.tape, state: run.state };
}
