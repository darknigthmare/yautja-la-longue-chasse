// Story ISLES-FINITIONS-IA-HUD (HUD, points 5 à 7): the Bio-mask drawers on the gamepad (LB + ↓ next, LB + ← close, Start closes
// before pausing), the radio toast fading out once its line is over, and the 844×390 layout (centre free, toast in full, the
// unfolded ability bar as a grid). Pure rules are run; the layout is checked in its CSS and proved by
// scripts/qa-isles-finitions-ia-hud.mjs (captures in production/qa/evidence/isles-finitions-ia-hud-20261215/).
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {test} from "node:test";
import {build} from "esbuild";

const require = createRequire(import.meta.url);
const kit = await build({stdin: {contents: [
  'export * from "./app/game/isles/hud/islesHudLayoutV2";',
  'export * from "./app/game/isles/hud/islesHudPadV2";',
  'export * from "./app/game/isles/hud/islesHudTokensV1";',
  'export {ISLES_ACTIONS_V1, defaultIslesBindingsV1} from "./app/game/isles/islesBibleSuiteSettingsV1";'].join("\n"), resolveDir: ".", loader: "ts"},
platform: "node", bundle: true, write: false, format: "cjs", external: ["react", "react/*"]});
const mod = {exports: {}};
new Function("exports", "module", "require", kit.outputFiles[0].text)(mod.exports, mod, require);
const H = mod.exports;
const mode = await readFile("app/game/IslesModeV1.tsx", "utf8");
const modeCss = await readFile("app/game/IslesModeV1.module.css", "utf8");
const hudCss = await readFile("app/game/isles/hud/IslesBiomaskHudV1.module.css", "utf8");
const strip = await readFile("app/game/IslesBibleSuitePanel.tsx", "utf8");
const stripCss = await readFile("app/game/IslesBibleSuitePanel.module.css", "utf8");

const P = H.ISLES_HUD_PAD_V2;
const pad = (...held) => ({axes: [0, 0, 0, 0], buttons: Array.from({length: 17}, (_, i) => ({pressed: held.includes(i), value: held.includes(i) ? 1 : 0}))});
/** Runs polls of `dt` seconds over the snapshots; returns the commands and the snapshots the game would read. */
function run(snapshots, dt = 1 / 60) {
  let state = H.createIslesHudPadV2();
  const commands = [], seen = [];
  for (const snapshot of snapshots) { const out = H.stepIslesHudPadV2(state, snapshot, dt); state = out.state; commands.push(out.command); seen.push(out.pad); }
  return {commands, seen, state};
}
const repeat = (n, snapshot) => Array.from({length: n}, () => snapshot);

test("the pad map of the drawers is data, on the free directions of the LB layer of the pad", () => {
  assert.equal(P.modifier, 4, "LB, the modifier of the pad's layer");
  const chords = Object.values(H.defaultIslesBindingsV1().gamepadChords ?? {}).filter(Boolean);
  assert.ok(chords.length > 0);
  for (const chord of chords) assert.ok(!(chord.modifier === P.modifier && [P.next, P.close].includes(chord.button)), "no chord of the suite on LB + ↓ / LB + ←: " + JSON.stringify(chord));
  const radial = H.defaultIslesBindingsV1().radial.open;
  assert.ok(!(radial.modifier === P.modifier && [P.next, P.close].includes(radial.button)), "nor the radial opener");
  assert.ok(P.guardSeconds > 0.25, "longer than the tap of LB (Scan)");
});

test("LB + ↓ opens the drawers in rail order, LB + ← closes; one command per press", () => {
  const r = run([pad(), ...repeat(3, pad(4)), ...repeat(5, pad(4, 13)), ...repeat(3, pad(4)), ...repeat(4, pad(4, 13)), pad(4), ...repeat(3, pad(4, 14)), pad()]);
  assert.deepEqual(r.commands.filter(Boolean), ["next", "next", "close"]);
  let open = null; const opened = [];
  for (const command of r.commands) if (command) { open = H.islesHudPadDrawerV2(open, command); opened.push(open); }
  assert.deepEqual(opened, ["etat", "contrats", null]);
  assert.deepEqual([null, "etat", "contrats", "clan", "fil", "aide"].map(H.islesHudNextDrawerV2), ["etat", "contrats", "clan", "fil", "aide", null]);
  assert.equal(H.islesHudPadDrawerV2("clan", null), "clan");
});

test("↓ or ← alone keep their own actions; with LB held they are hidden from the game", () => {
  assert.deepEqual(run([pad(13), pad(13), pad(14)]).commands, [null, null, null], "no LB, no drawer");
  const alone = run([pad(13)]).seen[0];
  assert.equal(alone.buttons[13].pressed, true, "vision still reaches the game");
  const chord = run([pad(4), pad(4, 13), pad(4, 14)]).seen;
  assert.equal(chord[1].buttons[13].pressed, false); assert.equal(chord[2].buttons[14].pressed, false);
  assert.equal(chord[1].buttons[4].pressed, true, "LB itself still reaches the game (its layer)");
});

test("after a drawer chord LB is kept held for guardSeconds, so its release is not a tap of Scan", () => {
  const quick = run([pad(4), pad(4, 13), pad(), pad(), pad()], 0.05);
  assert.equal(quick.seen[2].buttons[4].pressed, true, "kept held just after the release");
  const later = run([pad(4), pad(4, 13), ...repeat(12, pad())], 0.05).seen;
  const kept = later.filter(s => s.buttons[4].pressed).length;
  assert.ok(kept * 0.05 >= P.guardSeconds - 1e-9, "held at least guardSeconds in all: " + kept);
  assert.equal(later[later.length - 1].buttons[4].pressed, false, "then released");
  const plainTap = run([pad(4), pad(), pad()], 0.05).seen;
  assert.equal(plainTap[1].buttons[4].pressed, false, "a plain tap of LB is untouched (Scan)");
  assert.equal(H.stepIslesHudPadV2(H.createIslesHudPadV2(), null, 0.1).pad, null, "no pad");
});

test("the game polls the drawer layer before its own pad, and Start closes a drawer before pausing", () => {
  assert.match(mode, /const hudPad=stepIslesHudPadV2\(hudPadState,pad,lookDelta\);hudPadState=hudPad\.state;/);
  assert.match(mode, /if\(hudPad\.command&&!pausedNow\)\{const command=hudPad\.command;setHudDrawer\(open=>islesHudPadDrawerV2\(open,command\)\);\}/);
  assert.match(mode, /pad=hudPad\.pad as Gamepad\|null;\s*\/\/ In the archipelago/);
  assert.match(mode, /if\(pauseHeld&&!gamepadPauseWasHeld\)\{if\(hudDrawerRef\.current&&!pausedNow\)setHudDrawer\(null\);else setPause\(!pausedNow\);\}/);
  assert.match(mode, /data-isles-hud-help>[^\n]*ISLES_HUD_PAD_V2\.labels\.modifier/, "the key help names the pad");
});

test("the radio toast: a new line at once, an ended line fades out, then nothing", () => {
  assert.ok(H.ISLES_HUD_BIOMASK_V2.radioFadeSeconds > 0);
  const on = H.stepIslesHudRadioToastV2(null, "Radio des Îles — essai");
  assert.deepEqual(on, {text: "Radio des Îles — essai", leaving: false});
  assert.equal(H.stepIslesHudRadioToastV2(on, "Radio des Îles — essai"), on, "same line: same object (no render)");
  const off = H.stepIslesHudRadioToastV2(on, null);
  assert.deepEqual(off, {text: "Radio des Îles — essai", leaving: true}, "the line stays while it fades");
  assert.equal(H.stepIslesHudRadioToastV2(off, null), off);
  assert.deepEqual(H.stepIslesHudRadioToastV2(off, "Autre ligne"), {text: "Autre ligne", leaving: false}, "a new line cuts the fade");
  assert.equal(H.stepIslesHudRadioToastV2(null, null), null);
  assert.match(strip, /ISLES_HUD_BIOMASK_V2\.radioFadeSeconds \* 1000/);
  assert.match(strip, /data-isles-suite-radio-leaving=\{radio\.leaving \? "" : undefined\}/);
  assert.match(stripCss, /\.radio\[data-isles-suite-radio-leaving\]\{animation:radioOut var\(--ih-radio-fade,900ms\)/);
  assert.match(modeCss, /\[data-isles-suite-radio\]\[data-isles-suite-radio-leaving\]\{animation:islesHudRadioOut var\(--ih-radio-fade,900ms\)/);
  assert.match(modeCss, /prefers-reduced-motion:reduce\)\{\.play\[data-isles-hud-layout=biomask\] \[data-isles-suite-radio\]\[data-isles-suite-radio-leaving\]\{animation:none;opacity:0\}/);
});

test("844×390: the radio wraps in full, the objective leaves the centre, the compass ends above it, the bar unfolds as a grid", () => {
  const compact = modeCss.slice(modeCss.indexOf("@media(max-height:480px){"));
  assert.match(compact, /\[data-isles-suite-radio\]\{max-width:calc\(50% - 170px\);display:block;white-space:normal;overflow:visible;-webkit-line-clamp:none\}/);
  assert.doesNotMatch(compact.slice(0, compact.indexOf("\n}")), /\[data-isles-suite-radio\]\{[^}]*text-overflow:ellipsis/, "no ellipsis on the radio");
  assert.match(compact, /:has\(\[data-isles-suite-radio\]\) \[data-isles-hud-v1\] \[data-isles-hud-notices\]\{top:calc\(var\(--ih-top-band\) \+ var\(--ih-feed-radio-compact\)\)\}/);
  assert.match(compact, /\[data-isles-suite-objective\]\{left:auto;right:var\(--ih-objective-right-compact\)/);
  assert.match(compact, /\.abilityBar\{position:absolute;[^}]*display:grid;grid-template-columns:repeat\(auto-fill,minmax\(var\(--ih-ability-cell-compact\),1fr\)\)/);
  assert.doesNotMatch(compact.slice(0, compact.indexOf("\n}")), /abilities-open=true\]\[data-isles-hud-abilities=shown\] \.abilityBar\{[^}]*flex-wrap:nowrap/, "no single scrolling row");
  assert.match(hudCss, /\.root\[data-isles-hud-layout=biomask\] \.nav\{top:var\(--ih-nav-top-compact,44px\);gap:2px\}/);
  for (const token of ["--ih-nav-top-compact", "--ih-feed-radio-compact", "--ih-objective-right-compact", "--ih-ability-cell-compact", "--ih-ability-left-compact", "--ih-rail-space-compact"])
    assert.match(modeCss, new RegExp(token + ":\\d+px;"), token + " is a token");
});

test("the QA recipe proves it in the browser", async () => {
  const qa = await readFile("scripts/qa-isles-finitions-ia-hud.mjs", "utf8");
  for (const name of ["-01-radio-entiere", "-02-radio-fondu", "radioChecks(page, \"1280\")", "radioChecks(p, \"844\")", "844-03-aptitudes-ouvertes", "1280-03-tiroir-manette-etat", "1280-05-pnj-enquete-odeur"]) assert.ok(qa.includes(name), name);
  assert.match(qa, /Object\.defineProperty\(Navigator\.prototype, "getGamepads"/, "a gamepad injected into the page");
  assert.match(qa, /type: "jpeg"/);
});
