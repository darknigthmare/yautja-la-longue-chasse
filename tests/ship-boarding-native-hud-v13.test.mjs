import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const source = new URL("../app/game/ShipBoardingNativeHudV13.tsx", import.meta.url);
const built = await build({
  stdin: {
    contents: await readFile(source, "utf8") + `
      export { heldInput };
      export { prepareBoardingEscapeV2, prepareBoardingReturnV2 } from "./systems/shipBoardingResolutionV2";
      export { stepBoardingNativeSystemsV13 } from "./systems/shipBoardingNativeSystemsV13";
    `,
    resolveDir: fileURLToPath(new URL(".", source)), sourcefile: fileURLToPath(source), loader: "tsx",
  },
  bundle: true, write: false, outfile: "return-hud.js", format: "cjs", platform: "node",
  jsx: "automatic", external: ["react", "react/jsx-runtime"], logLevel: "silent",
});
const mod = { exports: {} };
runInNewContext(built.outputFiles.find(file => file.path.endsWith(".js")).text, {
  module: mod, exports: mod.exports, require: createRequire(import.meta.url),
});
const hud = mod.exports;
const render = (state, props = {}) => renderToStaticMarkup(createElement(hud.default,
  { state, checkpointError: false, onInput() {}, ...props }));
const decks = [
  { kind: "airlock", label: "Sas", width: 450 },
  { kind: "bridge", label: "Passerelle", width: 800 },
];
const body = { x: 344, y: 380, width: 64, height: 120, grounded: true, climbing: false, velocityX: 0, velocityY: 0 };
const physical = { returnWorldV7: { floorY: 500 }, returnBodyV7: body, hatchAtV13: 1080 };
const prep = { ...hud.prepareBoardingEscapeV2(decks, 1, "overload", "stealth"), ...physical };
const home = { ...hud.prepareBoardingReturnV2(decks, 1, "stealth"), ...physical };
const sample = (state, input) => hud.stepBoardingNativeSystemsV13(state, input, .1, {
  progress: state.progress, atFloorConsole: true, atHatch: state.progress === state.hatchAtV13,
  stationary: true, integrity: 100, energyPercent: 100, cloaked: false,
}).state;

test("Native guidance uses reverse bearings, the authored console, floor and motion", () => {
  const atConsole = { ...prep, progress: prep.armingAt - 24 };
  const before = render({ ...prep, progress: atConsole.progress - 35 });
  assert.match(before, /Console · Passerelle/);
  assert.match(before, /data-bearing="left"/);
  assert.doesNotMatch(before, /Rupture dans|data-boarding-alerts/);
  assert.match(render({ ...prep, progress: atConsole.progress + 35 }), /data-bearing="right"/);
  assert.match(render({ ...atConsole, returnBodyV7: { ...body, y: 260 } }), /Rejoins le plancher/);
  assert.match(render({ ...atConsole, returnBodyV7: { ...body, velocityX: 1 } }), /Immobilise-toi/);
  const holding = sample(atConsole, { interact: true });
  assert.match(render(holding), /aria-label="Armement"/);
  assert.doesNotMatch(render(sample(holding, {})), /data-native-hold-progress/);
  assert.match(render({ ...home, hatchAtV13: undefined }), /data-bearing="unknown"/);
});

test("The native timer, pressure, disarm and valve holds are independent", () => {
  const armed = { ...prep, sabotageArmed: true, armingSeconds: prep.armingRequiredSeconds,
    progress: prep.armingAt - 24, secondsLeft: 60.3, hostileAlerts: 2 };
  const html = render(sample(armed, { disarm: true }));
  assert.match(html, /Rupture dans 1:01/);
  assert.match(html, /Alertes déclenchées · 2/);
  assert.match(html, /aria-label="Désarmement"/);
  assert.doesNotMatch(html, /aria-label="Armement"/);
  const disarmed = sample({ ...armed, disarmHoldSecondsV5: 5.45 }, { disarm: true });
  const valve = sample({ ...disarmed, progress: prep.breaches[0].from - 24 }, { interact: true });
  const isolated = render(valve);
  assert.match(isolated, /Réacteur désarmé/);
  assert.match(isolated, /data-boarding-open-breaches="1"/);
  assert.match(isolated, /aria-label="Fermeture de vanne"/);
  assert.doesNotMatch(isolated, /Rupture dans/);
});

test("Passengers stay distinct from completed embarkations, even when folded", () => {
  const rescue = { ...home, crewV6: [{ id: "karhek", status: "carried", health: 0 }],
    captivesV10: [{ id: "barge-ecorcheuse-captive-01", status: "left-behind", health: 60 }] };
  const far = render(rescue);
  assert.match(far, /0 \/ 2 à bord/);
  assert.match(far, /Tu portes Ka’rhek/);
  assert.match(far, /Abandon · Captif de la soute/);
  assert.doesNotMatch(far, /Laisser les acolytes restants|Coque intacte/);
  const near = render({ ...rescue, progress: home.hatchAtV13 });
  assert.match(near, /Embarque Ka’rhek/);
  assert.match(near, /Laisser les acolytes restants/);
  assert.doesNotMatch(near, /Maintiens Interagir pour fermer le sas/);
  assert.match(render(sample({ ...home, progress: home.hatchAtV13 }, { interact: true })), /aria-label="Fermeture du sas"/);
});

test("Drop names the one carried passenger and is unavailable during a paused return", () => {
  const carrying = { ...home, crewV6: [{ id: "karhek", status: "downed", health: 0 }],
    captivesV10: [{ id: "barge-ecorcheuse-captive-01", status: "carried", health: 0 }] };
  assert.match(render(carrying), /data-native-intent="drop-passenger">Déposer · Captif de la soute/);
  assert.doesNotMatch(render(carrying), /data-native-intent="carry-(crew|captive)"/);
  assert.match(render(carrying, { paused: true }), /<button[^>]*disabled[^>]*data-native-intent="drop-passenger"/);
  assert.equal(hud.heldInput(new Map([["dropPassenger", new Set(["pulse"])]])).dropPassenger, true);
  const dropped = render({ ...carrying, captivesV10: [{ ...carrying.captivesV10[0], status: "downed" }] });
  assert.doesNotMatch(dropped, /data-native-intent="drop-passenger"/);
  assert.match(dropped, /data-native-intent="carry-crew"/);
  assert.match(dropped, /data-native-intent="carry-captive"/);
});

test("One held boost gives thrust and releasing it preserves an independent hold", () => {
  const sealed = { ...home, hatchSealed: true, hatchSeconds: home.hatchRequiredSeconds };
  const held = new Map([["sprint", new Set(["pointer:2"])]]);
  const boost = sample(sealed, hud.heldInput(held));
  held.set("forward", new Set(["key:Enter"]));
  held.delete("sprint");
  const normal = sample(sealed, hud.heldInput(held));
  assert.ok(boost.shipSeparation > normal.shipSeparation && normal.shipSeparation > 0);
  held.clear();
  assert.equal(sample(sealed, hud.heldInput(held)).shipSeparation, 0);
  assert.match(render(sealed), /data-native-intent="boost"/);
  assert.doesNotMatch(render(sealed), /data-native-intent="interact"/);
});

test("Pause and rejected saves suppress live commands and retain a retry", () => {
  assert.match(render(home, { paused: true }), /Retour en pause/);
  const blocked = render(home, { checkpointError: true, paused: true });
  assert.match(blocked, /role="alert"/);
  assert.match(blocked, /Réessayer la sauvegarde/);
  assert.match(blocked, /<button[^>]*disabled[^>]*data-native-intent="interact"/);
  assert.doesNotMatch(blocked, /data-bearing=/);
});

test("SYS19 cargo bearings, interrupted holds, carrying and a sealed hatch display separate states", () => {
  const post = { ...home, progress: 376, nativeElapsedV5: 20,
    captivesV10: [{ id: "barge-ecorcheuse-captive-01", status: "restrained", health: 60 }],
    cargoLogV19: { version: 1, at: 376, holdSeconds: 0, copiedAt: null } };
  const button = /data-native-intent="copy-cargo-log"/;
  assert.doesNotMatch(render(home), button);
  assert.match(render(post), button);
  assert.match(render({ ...post, progress: 300 }), /Registre en soute à gauche/);
  assert.match(render({ ...post, progress: 500 }), /Registre en soute à droite/);
  assert.doesNotMatch(render({ ...post, returnBodyV7: { ...body, velocityX: 35 } }), button);
  const loaded = render({ ...post, crewV6: [{ id: "karhek", status: "carried", health: 0 }] });
  assert.doesNotMatch(loaded, button);
  assert.match(loaded, /mains libres requises/);
  const step = (state, visible, input = { copyCargoLog: true }) => hud.stepBoardingNativeSystemsV13(
    { ...state, nativeElapsedV5: state.nativeElapsedV5 + .1 }, input, .1,
    { progress: state.progress, atFloorConsole: true, stationary: true, cargoLogVisibleV19: visible,
      atHatch: false, integrity: 100, energyPercent: 100, cloaked: false }).state;
  let holding = step(post, true);
  assert.match(render(holding), /aria-label="Copie du registre"/);
  assert.equal(step(holding, false).cargoLogV19.holdSeconds, 0);
  assert.equal(step(holding, true, { copyCargoLog: true, interact: true }).cargoLogV19.holdSeconds, 0);
  for (let frame = 0; frame < 20; frame++) holding = step(holding, true);
  assert.match(render(holding), /Registre copié/);
  assert.doesNotMatch(render(holding), button);
  assert.match(render({ ...post, hatchSealed: true }), /Registre laissé en soute/);
  assert.equal(step(holding, true, {}).cargoLogV19.copiedAt, holding.cargoLogV19.copiedAt);
});
