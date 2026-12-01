import assert from "node:assert/strict";
import test from "node:test";
import { existsSync } from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const { campaignInstrument, cloakTraceInstrument, medicompPhase } = qa.load("app/game/campaignInstrumentsV210.ts");

test("cloaked crossings activate the trace display only after the recorded disturbance", () => {
  assert.equal(cloakTraceInstrument({ lesson: 1, stage: 1 }), undefined);
  assert.equal(cloakTraceInstrument({ lesson: 2, stage: 0 }), undefined);
  assert.equal(cloakTraceInstrument({ lesson: 2, stage: 1, notice: "water" }), "water");
  for (const notice of ["stones", "leaves"]) {
    assert.equal(cloakTraceInstrument({ lesson: 2, stage: 2, notice }), notice);
  }
});

test("the Medicomp has a phase for every reachable treatment state and all instruments ship", () => {
  const { createYouthMedicomp, stepYouthMedicomp, YOUTH_MEDICOMP: m } = qa.load("app/game/systems/youthMedicompV172.ts");
  let state = createYouthMedicomp();
  const phases = [state.stage];
  for (const x of [m.exitX, m.screenX, m.alcoveX]) {
    state = stepYouthMedicomp(state, x, true, true);
    if (phases.at(-1) !== state.stage) phases.push(state.stage);
  }
  while (state.stage === "treating") state = stepYouthMedicomp(state, m.alcoveX, true, false);
  phases.push(state.stage);
  assert.equal(medicompPhase[state.stage][1], campaignInstrument.alert);
  state = stepYouthMedicomp(state, m.alcoveX, true, true);
  phases.push(state.stage);
  assert.equal(medicompPhase[state.stage][1], campaignInstrument.resume);
  state = stepYouthMedicomp(state, m.alcoveX, true, true);
  while (state.stage === "treating") state = stepYouthMedicomp(state, m.alcoveX, true, false);
  phases.push(state.stage);
  assert.deepEqual(phases, Object.keys(medicompPhase));
  for (const asset of [...Object.values(campaignInstrument), ...Object.values(medicompPhase).map(([, path]) => path)]) {
    assert.ok(existsSync("public" + asset), asset);
  }
});

test("command arrows describe accepted orders, and the field phase clears tactical tracks", () => {
  const sim = qa.load("app/game/systems/warCommandIntroR2M036.ts");
  const initial = sim.applyWarCommandIntro(undefined, "deploy");
  const render = record => qa.render("app/game/WarCommandIntroR2M036Panel.tsx", { record, disabled: false, onOrder() {} });
  assert.doesNotMatch(render(initial), /data-r2-(move|cover|evacuation)-mark/);
  const covered = sim.applyWarCommandIntro(initial, "cover");
  const step = sim.warCommandIntroView(covered).options.find(option => sim.WAR_COMMAND_DIRECTIONS.some(d => d.id === option.id));
  const move = sim.applyWarCommandIntro(covered, step.id);
  assert.match(render(move), /data-r2-move-mark/);
  const pulled = sim.applyWarCommandIntro(move, "pull-back");
  assert.match(render(pulled), /data-r2-evacuation-mark/);
  assert.doesNotMatch(render(sim.applyWarCommandIntro(pulled, "resupply")), /data-r2-(move|cover|evacuation)-mark/);
});

test("the Oseris overlay only records places visited after comparison, including the chosen route", () => {
  const { oserisSurveyTrail, oserisReturnView } = qa.load("app/game/systems/oserisReturnR2M053.ts");
  const arrival = ["land", "approach", "compare"];
  assert.deepEqual(oserisSurveyTrail(arrival.slice(0, -1)), []);
  const pos = orders => {
    const { x, y } = oserisReturnView(orders).position;
    return { x, y };
  };
  for (const commands of [["maintain", "place-markers", "cross-river"], ["adapt", "climb-bank", "follow-canopy", "descend-east"]]) {
    const orders = [...arrival];
    const expected = [pos(orders)];
    for (const command of commands) {
      orders.push(command);
      const point = pos(orders);
      if (point.x !== expected.at(-1).x || point.y !== expected.at(-1).y) expected.push(point);
      assert.deepEqual(oserisSurveyTrail(orders), expected);
    }
  }
});
