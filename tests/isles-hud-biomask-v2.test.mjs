// ISLES-HUD-BIOMASK-V2 · classification of the in-play elements, drawers, ability
// bar, contextual cards, notification feed with fade, layout preference, and the
// clear-screen / overlap measures used by the browser recipe.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {test} from "node:test";
import {build} from "esbuild";

const require = createRequire(import.meta.url);
const kit = await build({stdin: {contents: [
  'export * from "./app/game/isles/hud/islesHudLayoutV2";',
  'export * from "./app/game/isles/hud/islesHudFeedV1";',
  'export * from "./app/game/isles/hud/islesHudStateV1";',
  'export * from "./app/game/isles/hud/islesHudPrefsV1";',
  'export * from "./app/game/isles/hud/islesHudTokensV1";'].join("\n"), resolveDir: ".", loader: "ts"},
platform: "node", bundle: true, write: false, format: "cjs", external: ["react", "react/*"]});
const mod = {exports: {}};
new Function("exports", "module", "require", kit.outputFiles[0].text)(mod.exports, mod, require);
const H = mod.exports;
const none = {prompt: false, target: false, boss: false, sabotage: false, cordonClosed: false, heat: null, mission: false, events: false, stopMeters: null, bountyMeters: null, dive: false};

test("every element is classified once, and the always-visible set stays minimal", () => {
  const ids = H.ISLES_HUD_ELEMENTS_V2.map(item => item.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const item of H.ISLES_HUD_ELEMENTS_V2) {
    assert.ok(["always", "contextual", "demand"].includes(item.tier), item.id);
    assert.ok(item.why.length > 0 && item.label.length > 0, item.id);
    if (item.tier === "demand") assert.ok(item.drawer, item.id + " needs a drawer");
  }
  const always = ids.filter(id => H.islesHudTierV2(id) === "always");
  for (const id of ["vitals", "weapon", "compass", "alert"]) assert.ok(always.includes(id), id);
  assert.ok(always.length <= 8, "at most eight always-visible groups");
  for (const id of ["status", "contracts", "clan", "help"]) assert.equal(H.islesHudTierV2(id), "demand");
  for (const id of ["prompt", "target", "threat", "stop", "bounty", "abilities", "notice"]) assert.equal(H.islesHudTierV2(id), "contextual");
  assert.equal(H.islesHudTierV2("nope"), null);
});

test("drawer keys are free in the Isles bindings and toggle one drawer at a time", async () => {
  const settings = await readFile("app/game/isles/islesBibleSuiteSettingsV1.ts", "utf8");
  const input = await readFile("app/game/isles/islesInputV268.ts", "utf8");
  const keys = Object.values(H.ISLES_HUD_KEYS_V2);
  assert.equal(new Set(keys).size, keys.length);
  for (const code of keys) {
    assert.ok(!settings.includes('"' + code + '"'), code + " is bound by the suite");
    assert.ok(!input.includes('"' + code + '"'), code + " is bound by the mode");
  }
  assert.equal(H.islesHudDrawerForCodeV2("F2"), "etat");
  assert.equal(H.islesHudDrawerForCodeV2("F3"), "contrats");
  assert.equal(H.islesHudDrawerForCodeV2("F4"), "clan");
  assert.equal(H.islesHudDrawerForCodeV2("F1"), "aide");
  assert.equal(H.islesHudDrawerForCodeV2("KeyE"), null);
  assert.equal(H.toggleIslesHudDrawerV2(null, "etat"), "etat");
  assert.equal(H.toggleIslesHudDrawerV2("etat", "etat"), null);
  assert.equal(H.toggleIslesHudDrawerV2("etat", "contrats"), "contrats");
  assert.equal(H.toggleIslesHudDrawerV2("clan", null), null);
});

test("on-demand elements show with their drawer, or always in the full HUD", () => {
  assert.equal(H.islesHudDemandShownV2("etat", {layout: "biomask", open: null}), false);
  assert.equal(H.islesHudDemandShownV2("etat", {layout: "biomask", open: "contrats"}), false);
  assert.equal(H.islesHudDemandShownV2("etat", {layout: "biomask", open: "etat"}), true);
  assert.equal(H.islesHudDemandShownV2("clan", {layout: "full", open: null}), true);
});

test("ability bar: touch and gamepad show it, keyboard only while the key is held, never in pause", () => {
  const s = (device, held, layout = "biomask", paused = false) => H.islesHudAbilitiesShownV2({device, held, layout, paused});
  assert.equal(s("keyboard", false), false);
  assert.equal(s("keyboard", true), true);
  assert.equal(s("touch", false), true);
  assert.equal(s("gamepad", false), true);
  assert.equal(s("keyboard", false, "full"), true);
  assert.equal(s("touch", true, "biomask", true), false);
});

test("contextual cards appear while they serve, by priority, capped, prompts never dropped", () => {
  const T = H.ISLES_HUD_BIOMASK_V2;
  assert.deepEqual(H.islesHudContextCardsV2(none), []);
  assert.deepEqual(H.islesHudContextCardsV2({...none, stopMeters: T.stopMeters + 1}), []);
  assert.deepEqual(H.islesHudContextCardsV2({...none, stopMeters: T.stopMeters}), ["stop"]);
  assert.deepEqual(H.islesHudContextCardsV2({...none, bountyMeters: T.bountyMeters - 1}), ["bounty"]);
  assert.deepEqual(H.islesHudContextCardsV2({...none, bountyMeters: NaN, heat: T.heatRatio - 0.01}), []);
  assert.deepEqual(H.islesHudContextCardsV2({...none, heat: T.heatRatio}), ["heat"]);
  const all = {prompt: true, target: true, boss: true, sabotage: true, cordonClosed: true, heat: 1, mission: true, events: true, stopMeters: 1, bountyMeters: 1, dive: true};
  const cards = H.islesHudContextCardsV2(all);
  assert.equal(cards.length, T.maxCards);
  assert.deepEqual(cards, ["prompt", "target", "boss", "sabotage"]);
  assert.deepEqual(H.islesHudContextCardsV2(all, {...T, maxCards: 0}), ["prompt"]);
  assert.deepEqual(H.islesHudContextCardsV2({...none, mission: true, stopMeters: 10}), ["mission", "stop"]);
});

test("notifications: new lines join the feed, fade out after their life, at most toastMax", () => {
  const tuning = {toastSeconds: 5, toastMax: 3};
  let step = H.stepIslesHudNoticesV2([], ["a", "b"], 10, 0, tuning);
  assert.deepEqual(step.notices.map(n => n.text), ["a", "b"]);
  assert.equal(step.serial, 2);
  step = H.stepIslesHudNoticesV2(step.notices, ["c", "d", "a"], 12, step.serial, tuning);
  assert.deepEqual(step.notices.map(n => n.text), ["b", "c", "d"], "duplicate ignored, oldest dropped");
  step = H.stepIslesHudNoticesV2(step.notices, [], 15.01, step.serial, tuning);
  assert.deepEqual(step.notices.map(n => n.text), ["c", "d"], "a and b faded after 5 s");
  assert.deepEqual(H.stepIslesHudNoticesV2(step.notices, [], 3, step.serial, tuning).notices, [], "time reset clears the feed");
});

test("HUD state routes plain journal lines and changed notices to the notification feed, banners stay banners", () => {
  const frame = (at, log, notice = null) => ({feed: {at, heading: 0, position: {x: 0, z: 0}, incoming: [], outgoing: [], sinceIncoming: null, sinceOutgoing: null, engaged: 0, searching: 0},
    mode: "contextual", health: 1, cloak: 1, cloaked: false, stamina: 1, heat: 0, reloading: false, aiming: false, alert: 0, objective: false, log, mission: null, notice});
  let state = H.advanceIslesHudStateV1(H.createIslesHudStateV1(), frame(1, ["déjà là"]));
  assert.deepEqual(state.notices, [], "lines present before the first frame are not replayed");
  state = H.advanceIslesHudStateV1(state, frame(2, ["déjà là", "Le motoneige s’arrête."], "Masque connecté"));
  assert.deepEqual(state.notices.map(n => n.text), ["Le motoneige s’arrête.", "Masque connecté"]);
  state = H.advanceIslesHudStateV1(state, frame(3, ["déjà là", "Le motoneige s’arrête.", "Épreuve de la canopée : 38.4 s · médaille d’or, honneur + 150."], "Masque connecté"));
  assert.equal(state.notices.length, 2, "a medal line is a banner, the same notice is not repeated");
  assert.equal(state.banners.length, 1);
  state = H.advanceIslesHudStateV1(state, frame(2 + H.ISLES_HUD_BIOMASK_V2.toastSeconds + 0.1, ["déjà là", "Le motoneige s’arrête.", "Épreuve de la canopée : 38.4 s · médaille d’or, honneur + 150."], "Masque connecté"));
  assert.deepEqual(state.notices, []);
});

test("layout preference defaults to the Bio-mask screen and keeps the full HUD when chosen", () => {
  assert.equal(H.DEFAULT_ISLES_HUD_PREFS_V1.layout, "biomask");
  assert.equal(H.normalizeIslesHudPrefsV1({layout: "full"}).layout, "full");
  assert.equal(H.normalizeIslesHudPrefsV1({layout: "huge"}).layout, "biomask");
  assert.equal(H.normalizeIslesHudPrefsV1(null).layout, "biomask");
});

test("clear-screen ratio sums the visible rectangles clipped to the viewport; overlaps are found", () => {
  const vp = {width: 100, height: 100};
  assert.equal(H.islesHudClearRatioV2([], vp), 1);
  assert.equal(H.islesHudClearRatioV2([{left: 0, top: 0, width: 10, height: 10}], vp), 0.99);
  assert.equal(H.islesHudClearRatioV2([{left: -10, top: 90, width: 20, height: 50}], vp), 0.99);
  assert.equal(H.islesHudClearRatioV2([{left: 0, top: 0, width: 200, height: 200}], vp), 0);
  assert.equal(H.islesHudClearRatioV2([], {width: 0, height: 10}), 0);
  const a = {left: 0, top: 0, width: 10, height: 10}, b = {left: 9.5, top: 0, width: 10, height: 10}, c = {left: 5, top: 5, width: 10, height: 10};
  assert.deepEqual(H.islesHudOverlapsV2([a, b]), [], "half a pixel is tolerated");
  assert.deepEqual(H.islesHudOverlapsV2([a, b, c]), [[a, c], [b, c]]);
});
