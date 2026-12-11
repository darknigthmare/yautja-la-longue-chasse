import assert from 'node:assert/strict';

/** A route recipe through public commands. `act` can drive either the actual
 * reducer or the actual browser buttons; this never writes a position/phase. */
export function childhoodRouteDriverV5(api, identity, read, act) {
  const scene = view => api.childhoodSceneV3(identity, view);
  const gather = async () => {
    for (let limit = 0; limit < 20; limit++) {
      const state = await read();
      if (!state.allyJoined || state.allyX === state.x && state.fieldV5.allyLane === state.fieldV5.lane) return;
      await act(api.childhoodCommandAllowedV3(identity, state, 'signal') ? 'signal' : 'wait');
    }
    throw new Error('The partner did not reach the same appui and route');
  };
  const readyFork = async () => {
    for (let limit = 0; limit < 12; limit++) {
      const state = await read(), route = api.childhoodRouteV5(identity.clanId);
      if ((!state.carrying || state.stamina === 5) && (route.mainGate === null || state.weather <= 1)) break;
      await act('wait');
    }
    const state = await read();
    if (api.childhoodCommandAllowedV3(identity, state, 'prepare-route')) await act('prepare-route');
  };
  const axis = async target => {
    for (let limit = 0; limit < 100; limit++) {
      let state = await read();
      if (state.x === target) { await gather(); return; }
      await gather(); state = await read();
      const direction = state.x < target ? 'right' : 'left';
      if (state.fieldV5.lane === 0 && (state.x === 2 && direction === 'right' || state.x === 6 && direction === 'left')) await readyFork();
      state = await read();
      const block = api.childhoodMoveBlockV3(identity, state, direction);
      if (!block) await act(direction);
      else if (identity.clanId === 'marsh' && state.fieldV5.lane === 0 && state.fieldV5.surveyedWeather !== state.weather) {
        const fork = state.x <= 3 ? 2 : 6;
        if (state.x !== fork) await axis(fork);
        await readyFork();
      } else await act('wait');
    }
    throw new Error(`Route did not reach ${target}: ${JSON.stringify(await read())}`);
  };
  const change = async () => {
    await gather();
    const state = await read();
    if (state.fieldV5.lane === 0) await readyFork();
    else if (state.carrying && !state.stamina) await act('wait');
    assert(api.childhoodCommandAllowedV3(identity, await read(), 'change-route'));
    await act('change-route'); await gather();
  };
  const move = async (target, lane = 0, preference = 'alternate') => {
    let state = await read();
    if (state.fieldV5.lane !== lane) {
      const fork = lane === 0 ? target <= 2 ? 2 : target >= 6 ? 6 : Math.abs(state.x - 2) <= Math.abs(state.x - 6) ? 2 : 6
        : state.x <= 2 ? 2 : state.x >= 6 ? 6 : Math.abs(state.x - 2) <= Math.abs(state.x - 6) ? 2 : 6;
      await axis(fork); await change();
    } else if (lane === 0 && preference === 'alternate' && (state.x <= 2 && target >= 6 || state.x >= 6 && target <= 2)) {
      const entry = state.x <= 2 ? 2 : 6, exit = entry === 2 ? 6 : 2;
      await axis(entry); await change(); await axis(exit); await change();
    }
    state = await read();
    assert.equal(state.fieldV5.lane, lane); await axis(target);
    assert.equal((await read()).x, target); await gather();
  };
  const finishChapter = async (outbound = 'alternate', returning = 'main', exerciseBothWays = false) => {
    await act('begin');
    for (const objective of scene(await read()).tasks) {
      await move(objective.x, objective.lane ?? 0, objective.x === 0 ? returning : outbound);
      const command = objective.kind === 'inspect' ? 'observe' : objective.kind === 'relay' ? 'signal' : null;
      if (command) {
        for (let wait = 0; wait < 12 && !api.childhoodCommandAllowedV3(identity, await read(), command); wait++) await act('wait');
        await act(command);
      }
      await act('act');
    }
    const returned = await read();
    const returnWay = exerciseBothWays && returned.fieldV5.usedRoutes !== 3 ? returned.fieldV5.usedRoutes === 1 ? 'alternate' : 'main' : returning;
    assert.equal(returned.phase, 'return'); await move(0, 0, returnWay);
    assert(api.childhoodCanReportV3(await read())); await act('report');
    assert.equal((await read()).phase, 'debrief'); await act('continue');
  };
  return { move, gather, change, readyFork, finishChapter };
}
