import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const built = await build({ stdin: { contents: `export * from './mimicryCapturedGoalsV276';
  export * from './mimicryCapturedGoalsV275';
  export {inspectEarthOkavangoV171,commitEarthOkavangoV171} from './earthOkavangoV171';
  export {availableMimicryClipsV275} from './mimicryTrapsV275';`, resolveDir: root + "app/game/systems", loader: "ts" },
  bundle: true, write: false, format: "cjs", platform: "node", logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url) });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const owner = "2026-12-09T15:00:00.000Z";
const access = { allowed: true, owner, hullInstanceId: "mimicry-history-hull", fieldAdmission: { rank: "adjutant", era: "E1" } };
const prepare = contractId => ({ kind: "field-prepare", contractId });
const act = command => ({ kind: "field-act", command });
const move = direction => act({ kind: "move", direction });
const empty = { active: null, last: null, archives: {} };
function campaign(mode = "em", both = true) {
  let state = null;
  const apply = order => {
    const result = m.commitEarthOkavangoV171(state, order, access);
    assert.equal(result.accepted, true, result.reason);
    state = result.state;
    return result.view;
  };
  apply(prepare("T-CT-07A"));
  for (const order of [move("right"), move("right"), move("down"), act({ kind: "mode", mode }),
    act({ kind: "crouch" }), act({ kind: "interact" })]) apply(order);
  if (both) for (const order of [move("right"), move("right"), move("right"), act({ kind: "interact" })]) apply(order);
  return { apply, get state() { return state; }, get field() { return m.inspectEarthOkavangoV171(state, owner).view.field; } };
}
const captured = (field, state, campaignOwner = owner) => plain(m.mimicryCapturedGoalsV276(field, state, campaignOwner));

test("native recordings survive withdrawal, another visit replacing last and JSON reload", () => {
  const f = campaign();
  f.apply(act({ kind: "withdraw" }));
  assert.deepEqual(captured(f.field, f.state), ["radios-a", "radios-b"]);
  f.apply(prepare("T-CT-08A"));
  f.apply(act({ kind: "withdraw" }));
  assert.deepEqual(plain(m.mimicryCapturedGoalsV275(f.field)), [], "previous selector loses the non-archived Congo visit");
  const reloaded = m.inspectEarthOkavangoV171(plain(f.state), owner);
  assert.equal(reloaded.status, "valid");
  assert.deepEqual(captured(reloaded.view.field, reloaded.state), ["radios-a", "radios-b"]);
  assert.deepEqual(plain(m.availableMimicryClipsV275(captured(reloaded.view.field, reloaded.state))).map(clip => clip.id),
    ["yautja-click", "yautja-roar", "congo-releve", "congo-pirogue", "congo-guetteur"]);
});

test("only the acquired frequency survives a replay that does not record anything new", () => {
  const f = campaign("em", false);
  f.apply(act({ kind: "withdraw" }));
  f.apply(prepare("T-CT-07A"));
  f.apply(act({ kind: "withdraw" }));
  assert.deepEqual(captured(f.field, f.state), ["radios-a"]);
  assert.deepEqual(plain(m.availableMimicryClipsV275(captured(f.field, f.state))).map(clip => clip.id),
    ["yautja-click", "yautja-roar", "congo-releve"]);
});

test("historical movement-vision journals retain the native legacy capture contract", () => {
  const f = campaign("movement");
  f.apply(act({ kind: "withdraw" }));
  assert.deepEqual(captured(empty, f.state), ["radios-a", "radios-b"]);
});

test("refused interaction or earlier preparation invalidates the historical proof", () => {
  const f = campaign();
  const unchanged = JSON.stringify(f.state);
  const refused = m.commitEarthOkavangoV171(f.state, act({ kind: "interact", choice: "guetteur-radio" }), access);
  assert.equal(refused.accepted, false);
  assert.equal(JSON.stringify(f.state), unchanged);
  const invalid = plain(f.state);
  invalid.orders.splice(1, 0, act({ kind: "interact", completed: ["radios-a", "radios-b"] }));
  assert.equal(m.inspectEarthOkavangoV171(invalid, owner).status, "invalid");
  assert.deepEqual(captured(empty, invalid), []);
  const secondPreparation = plain(f.state);
  secondPreparation.orders.splice(1, 0, prepare("T-CT-07A"));
  assert.deepEqual(captured(empty, secondPreparation), []);
});

test("wrong campaign, unknown future format and superficial goal names grant no recording", () => {
  const f = campaign();
  assert.deepEqual(captured(empty, f.state, "2026-12-10T15:00:00.000Z"), []);
  assert.deepEqual(captured(empty, { ...plain(f.state), version: 10 }), []);
  assert.deepEqual(captured(empty, { owner, version: 7, surveyVersion: 2, hullInstanceId: "mimicry-history-hull",
    orders: [prepare("T-CT-07A"), act({ kind: "interact", goalId: "radios-a" })] }), []);
  assert.deepEqual(captured(empty, { owner, version: 7, orders: Array(8193).fill(prepare("T-CT-07A")) }), []);
  const before = JSON.stringify(f.state);
  captured(f.field, f.state);
  assert.equal(JSON.stringify(f.state), before);
});
