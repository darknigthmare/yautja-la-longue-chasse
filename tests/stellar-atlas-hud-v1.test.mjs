import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const hud = qa.load("app/game/systems/stellarAtlasHudV1.ts");
const closed = hud.STELLAR_DRAWERS_CLOSED_V1;
const reduce = (state, ...actions) => actions.reduce((current, action) => hud.reduceStellarDrawersV1(current, action), state);
const systemContext = { level: "system", hasTarget: true, hasOrbitalLog: true, hasRoutesPanel: true, hasDestinations: true };

test("drawers: one side and one bottom at a time, Escape closes the latest first", () => {
  let state = reduce(closed, { type: "open", id: "releve" }, { type: "open", id: "couloirs" });
  assert.equal(state.side, "releve");
  assert.equal(state.bottom, "couloirs");
  assert.deepEqual([...state.order], ["releve", "couloirs"]);

  // A second side drawer replaces the first, the bottom drawer stays.
  state = reduce(state, { type: "open", id: "capteurs" });
  assert.equal(state.side, "capteurs");
  assert.equal(state.bottom, "couloirs");
  assert.deepEqual([...state.order], ["couloirs", "capteurs"]);
  assert.equal(hud.stellarTopDrawerV1(state), "capteurs");

  state = reduce(state, { type: "escape" });
  assert.equal(state.side, null);
  assert.equal(state.bottom, "couloirs");
  state = reduce(state, { type: "escape" });
  assert.deepEqual(state, { side: null, bottom: null, order: [] });
  assert.equal(reduce(state, { type: "escape" }), state, "Escape with nothing open is a no-op");
});

test("drawers: toggle, close, outside click and unchanged identity", () => {
  let state = reduce(closed, { type: "toggle", id: "theatres" });
  assert.equal(state.side, "theatres");
  assert.equal(hud.stellarDrawerOpenV1(state, "theatres"), true);
  state = reduce(state, { type: "toggle", id: "theatres" });
  assert.equal(state.side, null);
  assert.equal(reduce(state, { type: "close", id: "releve" }), state);

  state = reduce(closed, { type: "open", id: "cap" }, { type: "open", id: "couloirs" });
  const reopened = reduce(state, { type: "open", id: "cap" });
  assert.deepEqual([...reopened.order], ["couloirs", "cap"], "re-opening brings a drawer to the front");
  assert.equal(reduce(reopened, { type: "outside" }), closed);
  assert.equal(reduce(closed, { type: "outside" }), closed);
});

test("context decides which drawers apply and reconcile closes the others", () => {
  const galaxy = { ...systemContext, level: "galaxy" };
  assert.equal(hud.stellarDrawerAvailableV1("capteurs", systemContext), true);
  assert.equal(hud.stellarDrawerAvailableV1("capteurs", galaxy), false);
  assert.equal(hud.stellarDrawerAvailableV1("chasses", galaxy), false);
  assert.equal(hud.stellarDrawerAvailableV1("chasses", { ...galaxy, portActive: true }), true, "a docked ship keeps its port");
  assert.equal(hud.stellarDrawerAvailableV1("chasses", { ...systemContext, hasOrbitalLog: false }), false);
  assert.equal(hud.stellarDrawerAvailableV1("releve", { ...systemContext, hasTarget: false }), false);
  assert.equal(hud.stellarDrawerAvailableV1("couloirs", { ...systemContext, hasRoutesPanel: false }), false);
  assert.equal(hud.stellarDrawerAvailableV1("cap", { ...systemContext, hasDestinations: false }), false);
  assert.equal(hud.stellarDrawerAvailableV1("theatres", galaxy), true);

  const open = reduce(closed, { type: "open", id: "capteurs" }, { type: "open", id: "couloirs" });
  const reconciled = reduce(open, { type: "reconcile", context: galaxy });
  assert.equal(reconciled.side, null);
  assert.equal(reconciled.bottom, "couloirs");
  assert.equal(reduce(open, { type: "reconcile", context: systemContext }), open);
});

test("compact card: preview has no action, locked target offers only applicable actions", () => {
  const base = {
    kind: "system", kindLabel: null, name: "Oseris", facts: [["Corps", 6], ["Étoile", "K2"], ["Extra", "ignoré"]],
    preview: true, canEnter: false, onCourse: false, detailsAvailable: true,
  };
  const preview = hud.stellarContextCardV1(base);
  assert.equal(preview.title, "Oseris");
  assert.match(preview.eyebrow, /^Système · survol$/);
  assert.deepEqual(preview.actions, []);
  assert.deepEqual(preview.facts, [["Corps", "6"], ["Étoile", "K2"]], "at most two facts, as text");

  const far = hud.stellarContextCardV1({ ...base, preview: false });
  assert.deepEqual(far.actions.map(action => action.id), ["trace", "details"]);
  assert.match(far.status, /trace la route/);

  const near = hud.stellarContextCardV1({ ...base, preview: false, canEnter: true, detailsAvailable: false });
  assert.deepEqual(near.actions.map(action => action.id), ["enter"]);
  assert.match(near.status, /entrée possible/);

  const course = hud.stellarContextCardV1({ ...base, preview: false, onCourse: true, kind: "body", kindLabel: "Station" });
  assert.match(course.eyebrow, /^Station · cible verrouillée$/);
  assert.match(course.status, /approche en cours/);
});

test("tokens copy the Isles biomask HUD values and map to --sah-* properties", () => {
  const tokens = hud.STELLAR_HUD_TOKENS_V1;
  assert.equal(tokens.durBase, "220ms");
  assert.equal(tokens.ease, "cubic-bezier(.2,.7,.2,1)");
  assert.equal(tokens.amber, "#ffb547");
  assert.equal(tokens.focus, "#ffd36a");
  assert.equal(tokens.target, "44px");
  assert.equal(hud.stellarHudCssVarNameV1("durBase"), "--sah-dur-base");
  assert.equal(hud.stellarHudCssVarNameV1("space1"), "--sah-space-1");
  const variables = hud.stellarHudCssVarsV1();
  assert.equal(Object.keys(variables).length, Object.keys(tokens).length);
  assert.equal(variables["--sah-side-width"], tokens.sideWidth);

  const css = fs.readFileSync("app/game/StellarAtlasHudV1.module.css", "utf8");
  const used = new Set(css.match(/--sah-[a-z0-9-]+/g));
  for (const name of used) assert.ok(name in variables, name + " is declared by the token module");
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test("every drawer has a French label, purpose and original glyph", () => {
  const ids = hud.STELLAR_DRAWERS_V1.map(drawer => drawer.id);
  assert.deepEqual(ids, ["releve", "capteurs", "chasses", "theatres", "cap", "couloirs"]);
  for (const drawer of hud.STELLAR_DRAWERS_V1) {
    assert.ok(drawer.label && drawer.purpose && drawer.glyph);
    assert.equal(drawer.slot === "bottom", drawer.edge === "bottom");
  }
  assert.throws(() => hud.stellarDrawerDefinitionV1("inconnu"));
});

test("the galaxy map mounts its panels inside HUD drawers instead of a scrolling page", () => {
  const map = fs.readFileSync("app/game/GalaxyMapPanel.tsx", "utf8");
  assert.match(map, /data-stellar-hud-v1/);
  for (const id of ["releve", "capteurs", "chasses", "theatres", "cap", "couloirs"]) {
    assert.match(map, new RegExp(`<StellarAtlasDrawerV1 id="${id}"`));
  }
  assert.match(map, /const latestDrawer = stellarTopDrawerV1\(drawersRef\.current\)/, "Escape and pad B close drawers first");
  assert.match(map, /dispatchDrawer\(\{ type: "outside" \}\)/);
  assert.match(map, /onPreview=\{setPreviewItemId\}/);
  assert.doesNotMatch(map, /atlasToggleRow|href="#space-routes-v159-title"/);
});
