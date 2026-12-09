import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const bundle = await build({ stdin: { contents: `
  export * from './app/game/systems/birthOriginsV1';
  export * from './app/game/systems/nurseryOpening';
  export * from './app/game/systems/nurseryPrologue';
  export * from './app/game/systems/nurseryCampaign';
  export * from './app/game/systems/nurseryContinuityV72';
  export { createOriginV151 } from './app/game/systems/originsV151';
  export { defaultSave, normalizeSave } from './app/game/save';
`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const bodyKeys = ["classic-balanced", "elder-balanced", "feral-balanced", "huntress-balanced", "super-powerful", "young-lean"];
const environment = { assetsReady: true, pageVisible: true, paused: false, nextChapterReady: true };

function solution(profile, choice = 0, onCommand = () => {}) {
  let state = api.createBirthPreludeV1();
  const act = command => {
    const next = api.actBirthPreludeV1(profile, state, command);
    assert(next, `${profile.originId}/${profile.body}: ${command}`);
    state = next; onCommand(state);
  };
  act(choice ? "choose-b" : "choose-a");
  for (const station of profile.approaches[choice].stations) {
    let view = api.replayBirthPreludeV1(profile, state);
    while (view.x !== station) { act(view.x < station ? "right" : "left"); view = api.replayBirthPreludeV1(profile, state); }
    act("act");
  }
  assert.equal(api.replayBirthPreludeV1(profile, state).complete, true);
  assert.equal(api.replayBirthPreludeV1(profile, state).continued, false, "the final response still needs acknowledgement");
  act("continue");
  return state;
}

test("six origins, six body presets and both approaches have reachable, spatially verified endings", () => {
  for (const origin of api.BIRTH_ORIGIN_IDS_V1) for (const body of bodyKeys) for (const choice of [0, 1]) {
    const profile = api.birthOriginProfileV1(origin, body);
    const state = solution(profile, choice);
    const view = api.replayBirthPreludeV1(profile, state);
    assert.equal(view.continued, true);
    assert.equal(view.step, 3);
    assert.equal(view.message, profile.approaches[choice].reply);
    assert.deepEqual(api.replayBirthPreludeV1(profile, JSON.parse(JSON.stringify(state))), view);
    assert.equal(api.actBirthPreludeV1(profile, state, "act"), null, "finished scenes grant no duplicate actions");
  }
});

test("origin, approach and morphology change the route without granting moral status or a rank", () => {
  const classic = api.birthOriginProfileV1("O1", "classic-balanced");
  const superBody = api.birthOriginProfileV1("O1", "super-powerful");
  const otherOrigin = api.birthOriginProfileV1("O6", "classic-balanced");
  assert.notEqual(classic.start, superBody.start);
  assert.notDeepEqual(classic.approaches[0].stations, superBody.approaches[0].stations);
  assert.notDeepEqual(classic.approaches[0], classic.approaches[1]);
  assert.notDeepEqual(classic.approaches[0], otherOrigin.approaches[0]);
  assert.match(api.birthOriginProfileV1("O4", "elder-balanced").birth, /ne fait pas du nouveau-né un Bad Blood/);
  assert.match(api.birthOriginProfileV1("O5", "classic-balanced").birth, /après l’acquisition du vaisseau/);
  assert.match(api.birthOriginProfileV1("O6", "elder-balanced").upbringing, /sans âge d’Elder ni rang hérité/);
  assert.equal(api.birthOriginProfileV1(undefined), null);
  assert.equal(api.birthOriginProfileV1("O9"), null);
  assert.equal(Object.hasOwn(solution(classic), "originId"), false, "the campaign remains the owner of the origin");
});

test("out-of-range actions, forged wins and future journals are refused", () => {
  const profile = api.birthOriginProfileV1("O1", "classic-balanced");
  let state = api.createBirthPreludeV1();
  assert.equal(api.actBirthPreludeV1(profile, state, "continue"), null);
  state = api.actBirthPreludeV1(profile, state, "choose-a");
  assert.equal(api.actBirthPreludeV1(profile, state, "act"), null, "no remote interaction at another mark");
  assert.equal(api.actBirthPreludeV1(profile, state, "choose-b"), null, "a chosen route does not silently change");
  assert.equal(api.replayBirthPreludeV1(profile, { version: 1, journal: ["choose-a", "act", "act", "act", "continue"] }), null);
  assert.equal(api.normalizeBirthPreludeV1({ version: 2, journal: [] }), null);
  assert.equal(api.normalizeBirthPreludeV1({ version: 1, journal: ["teleport"] }), null);
  assert.equal(api.normalizeBirthPreludeV1({ version: 1, journal: Array(257).fill("left") }), null);
});

test("wandering never fills the journal or prevents finishing the childhood", () => {
  const profile = api.birthOriginProfileV1("O1", "classic-balanced");
  let state = api.actBirthPreludeV1(profile, api.createBirthPreludeV1(), "choose-a");
  for (let i = 0; i < 300; i++) {
    const away = api.actBirthPreludeV1(profile, state, "right");
    assert(away); assert(api.keepsBirthPreludeV1(state, away));
    const returned = api.actBirthPreludeV1(profile, away, "left");
    assert(returned); assert(api.keepsBirthPreludeV1(away, returned));
    assert.deepEqual(returned, state); state = returned;
  }
  for (const station of profile.approaches[0].stations) {
    let view = api.replayBirthPreludeV1(profile, state);
    while (view.x !== station) {
      state = api.actBirthPreludeV1(profile, state, view.x < station ? "right" : "left");
      view = api.replayBirthPreludeV1(profile, state);
    }
    const completed = api.actBirthPreludeV1(profile, state, "act");
    assert.equal(api.keepsBirthPreludeV1(completed, state), false, "a completed gesture cannot be compacted away");
    state = completed;
  }
  state = api.actBirthPreludeV1(profile, state, "continue");
  assert(api.replayBirthPreludeV1(profile, state).continued);
  assert(state.journal.length < 32);
});

test("real nursery checkpoint preserves the route and rejects a rollback or an unplayed continuation", () => {
  let save = { ...api.defaultSave("2026-12-09T14:00:00.000Z"), prologue: api.createNurseryCampaign(),
    originV151: api.createOriginV151("O3") };
  save.appearance = { ...save.appearance, bodyMorphId: "super", bodyBuildIdV180: "powerful" };
  let state = api.enableBirthPreludeV1(api.enableNurseryOpening(api.enableNurseryCohort(api.enableNurseryContinuityV72(save.prologue.checkpoint))), "O3");
  state = api.stepNurseryPrologue(state, {}, environment).state;
  assert.equal(state.phase, "prompt");
  save = api.withNurseryCheckpoint(save, state);
  assert(save);
  const first = state;
  const profile = api.birthOriginProfileV1("O3", "super-powerful");
  solution(profile, 1, progress => {
    state = { ...state, opening: { ...state.opening, birthPreludeV1: progress } };
    const next = api.withNurseryCheckpoint(save, state);
    assert(next, "every accepted physical action reaches the real save owner"); save = next;
    assert.deepEqual(api.normalizeSave(JSON.parse(JSON.stringify(save))).prologue.checkpoint.opening.birthPreludeV1, progress);
  });
  assert.equal(api.withNurseryCheckpoint(save, first), null, "completed gestures cannot be removed");
  assert.equal(api.withNurseryCheckpoint(save, { ...state, opening: { ...state.opening, birthPreludeV1: undefined } }), null);
  const bad = { ...first, opening: { ...first.opening, birthPreludeV1: { version: 1, journal: ["choose-b", "act"] } } };
  assert.equal(api.withNurseryCheckpoint(save, bad), null);
  const continued = api.skipNurseryContextV72(state);
  assert(api.withNurseryCheckpoint(save, continued), "normal prologue context remains available after the childhood route");
  assert.equal(api.keepsBirthPreludeV1(state.opening.birthPreludeV1, undefined), false);
});

test("the additive opening never rewinds an older started or adult journey", () => {
  let state = api.enableNurseryOpening(api.enableNurseryContinuityV72(api.createNurseryPrologue()));
  const fresh = api.enableBirthPreludeV1(state, "O6");
  assert(fresh.opening.birthPreludeV1);
  assert.equal(api.enableBirthPreludeV1(fresh, "O6"), fresh);
  state = api.stepNurseryPrologue(state, {}, environment).state;
  assert.equal(api.enableBirthPreludeV1(state, "O6"), state, "existing prompt checkpoint is kept as-is");
  assert.equal(api.enableBirthPreludeV1(api.createNurseryPrologue(), "O6").opening, undefined);
  assert.equal(api.enableBirthPreludeV1(fresh, undefined), fresh);
});
