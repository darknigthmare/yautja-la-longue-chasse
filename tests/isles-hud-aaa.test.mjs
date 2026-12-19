// ISLES-HUD-AAA · pure rules of the Isles in-play HUD (contextual visibility,
// damage direction, compass, transition banners, enemy states) and the markup
// of the HUD layer and its settings rendered from the actual modules.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {test} from "node:test";
import {build} from "esbuild";

const require = createRequire(import.meta.url);
const {createElement} = require("react");
const {renderToStaticMarkup} = require("react-dom/server");
const kit = await build({stdin: {contents: [
  'export * from "./app/game/isles/hud/islesHudFeedV1";',
  'export * from "./app/game/isles/hud/islesHudContextV1";',
  'export * from "./app/game/isles/hud/islesHudBannersV1";',
  'export * from "./app/game/isles/hud/islesHudCompassV1";',
  'export * from "./app/game/isles/hud/islesHudStateV1";',
  'export * from "./app/game/isles/hud/islesHudPrefsV1";',
  'export * from "./app/game/isles/hud/islesHudTokensV1";',
  'export * from "./app/game/isles/hud/IslesBiomaskHudV1";',
  'export * from "./app/game/isles/hud/IslesHudSettingsV1";'].join("\n"), resolveDir: ".", loader: "ts"},
platform: "node", bundle: true, write: false, format: "cjs", jsx: "automatic", external: ["react", "react/*", "react-dom", "react-dom/*"],
plugins: [{name: "css-modules", setup(b) {
  b.onLoad({filter: /\.module\.css$/}, () => ({contents: "export default new Proxy({}, {get: (_, key) => String(key)});", loader: "js"}));
}}]});
const mod = {exports: {}};
new Function("exports", "module", "require", kit.outputFiles[0].text)(mod.exports, mod, require);
const H = mod.exports;
const near = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1e-6, `${label}: ${actual} != ${expected}`);

test("world bearings follow the Isles axes: north is −z, east is +x, clockwise", () => {
  const o = {x: 0, z: 0};
  near(H.islesWorldBearingV1(o, {x: 0, z: -10}), 0, "north");
  near(H.islesWorldBearingV1(o, {x: 10, z: 0}), 90, "east");
  near(H.islesWorldBearingV1(o, {x: 0, z: 10}), 180, "south");
  near(H.islesWorldBearingV1(o, {x: -10, z: 0}), 270, "west");
  assert.equal(H.islesWorldBearingV1(o, o), null);
  assert.equal(H.islesWorldBearingV1(o, {x: NaN, z: 1}), null);
});

test("the camera heading matches the ground forward of islesCameraV1 for every yaw", () => {
  for (const yaw of [0, 0.4, Math.PI / 2, 2.5, -1.1, 7]) {
    const forward = {x: -Math.sin(yaw), z: -Math.cos(yaw)};
    near(H.islesCameraHeadingV1(yaw), H.islesWorldBearingV1({x: 0, z: 0}, forward), "yaw " + yaw);
  }
});

test("a damage source maps to the side of the screen it is on", () => {
  // Looking north (yaw 0): a source to the east is on the right (+90), behind is ±180.
  near(H.islesScreenAngleV1(90, H.islesCameraHeadingV1(0)), 90, "right");
  near(H.islesScreenAngleV1(270, 0), -90, "left");
  near(Math.abs(H.islesScreenAngleV1(180, 0)), 180, "behind");
  // Turning to face east brings the same source to the top of the screen.
  near(H.islesScreenAngleV1(90, 90), 0, "ahead");
  near(H.wrapIslesAngleV1(540), 180, "wrap");
});

test("the feed keeps received hits with direction and own contacts within the window only", () => {
  const feed = H.createIslesHudFeedV1();
  H.recordIslesIncomingHitV1(feed, {at: 10, amount: 12, from: {x: 5, z: 0}, to: {x: 0, z: 0}});
  H.recordIslesIncomingHitV1(feed, {at: 11, amount: 4, from: null, to: {x: 0, z: 0}});
  H.recordIslesIncomingHitV1(feed, {at: 11, amount: 0, from: null, to: {x: 0, z: 0}});
  H.recordIslesOutgoingHitV1(feed, {at: 11.5, kill: true, melee: false});
  assert.equal(feed.incoming.length, 2, "a zero hit is not recorded");
  const snap = H.islesHudFeedSnapshotV1(feed, {at: 12, yaw: 0, position: {x: 0, z: 0}, subjects: [
    {id: "a", x: 3, z: 0, threatening: true}, {id: "b", x: 4, z: 1, state: "search"}, {id: "c", x: 500, z: 0, threatening: true},
    {id: "d", x: 2, z: 2, dead: true, threatening: true}]});
  near(snap.incoming[0].angle, 90, "source on the right");
  assert.equal(snap.incoming[1].angle, null);
  assert.deepEqual([snap.engaged, snap.searching], [1, 1]);
  near(snap.sinceIncoming, 1, "since incoming");
  near(snap.sinceOutgoing, 0.5, "since outgoing");
  assert.equal(snap.outgoing[0].kill, true);
  const later = H.islesHudFeedSnapshotV1(feed, {at: 20, yaw: 0, position: {x: 0, z: 0}});
  assert.deepEqual([later.incoming.length, later.outgoing.length], [0, 0]);
});

test("enemy state marks need an online mask, stay within range and keep the nearest first", () => {
  const subjects = [
    {id: "far", x: 80, z: 0, threatening: true}, {id: "hurt", x: 6, z: 0, health: 40, maxHealth: 100},
    {id: "search", x: 3, z: 0, state: "search"}, {id: "calm", x: 2, z: 0, health: 100, maxHealth: 100},
    {id: "dead", x: 1, z: 0, dead: true, threatening: true}, {id: "fx", kind: "equipment-effect", x: 1, z: 1, threatening: true}];
  assert.deepEqual(H.islesEnemyStateMarksV1(subjects, {x: 0, z: 0}, {maskOnline: false}), []);
  const marks = H.islesEnemyStateMarksV1(subjects, {x: 0, z: 0}, {maskOnline: true});
  assert.deepEqual(marks.map(mark => [mark.id, mark.state, mark.text]), [["search", "searching", "Fouille"], ["hurt", "hurt", "Blessé · 40 %"]]);
  assert.equal(H.islesEnemyStateMarksV1(subjects, {x: 0, z: 0}, {maskOnline: true, limit: 1}).length, 1);
});

const calmInput = (now, change = {}) => ({now, mode: "contextual", health: 1, cloak: 1, cloaked: false, stamina: 1, heat: 0, reloading: false, aiming: false,
  sinceIncoming: null, sinceOutgoing: null, engaged: 0, searching: 0, alert: 0, objective: false, ...change});

test("calm readouts dim after the delay, combat and low gauges keep them bright", () => {
  const delay = H.ISLES_HUD_TIMING_V1.calmDelaySeconds;
  let memory = H.createIslesHudContextMemoryV1(0);
  let context = H.islesHudContextV1(calmInput(1), memory);
  assert.deepEqual([context.situation, context.vitals, context.weapon, context.nav], ["calm", "shown", "shown", "shown"]);
  context = H.islesHudContextV1(calmInput(delay + 0.5), context.memory);
  assert.deepEqual([context.vitals, context.weapon, context.nav], ["dimmed", "dimmed", "dimmed"]);
  // A received hit brings everything back and keeps the combat situation for the combat window.
  context = H.islesHudContextV1(calmInput(10, {sinceIncoming: 0.2}), context.memory);
  assert.deepEqual([context.situation, context.vitals, context.weapon, context.nav], ["combat", "shown", "shown", "shown"]);
  context = H.islesHudContextV1(calmInput(10 + H.ISLES_HUD_TIMING_V1.combatSeconds + delay + 1, {sinceIncoming: 99}), context.memory);
  assert.equal(context.situation, "calm"); assert.equal(context.vitals, "dimmed");
  // A gauge that is not full keeps the vitals bright; critical health never dims.
  memory = context.memory;
  assert.equal(H.islesHudContextV1(calmInput(100, {stamina: 0.5}), memory).vitals, "shown");
  const critical = H.islesHudContextV1(calmInput(200, {health: 0.2}), {vitalsAt: 0, weaponAt: 0, navAt: 0});
  assert.deepEqual([critical.critical, critical.situation, critical.vitals], [true, "danger", "shown"]);
  // An objective keeps the navigation bright; "always" never dims anything.
  assert.equal(H.islesHudContextV1(calmInput(300, {objective: true}), {vitalsAt: 0, weaponAt: 0, navAt: 0}).nav, "shown");
  const always = H.islesHudContextV1(calmInput(300, {mode: "always"}), {vitalsAt: 0, weaponAt: 0, navAt: 0});
  assert.deepEqual([always.vitals, always.weapon, always.nav], ["shown", "shown", "shown"]);
  // Searching bodies make a danger situation without the combat state.
  assert.equal(H.islesHudContextV1(calmInput(5, {searching: 2}), memory).situation, "danger");
});

test("transition banners are read from the lines the scene writes", () => {
  assert.deepEqual(H.islesHudBannerFromLineV1("Mission accomplie : Le convoi · honneur + 40 (2 objectifs tenus)"),
    {kind: "mission-end", title: "Mission accomplie", detail: "Le convoi", reward: "Honneur + 40 (2 objectifs tenus)", medal: null});
  assert.equal(H.islesHudBannerFromLineV1("Mission de la salle accomplie : Le phare · honneur + 25").kind, "mission-end");
  assert.equal(H.islesHudBannerFromLineV1("Mission de la salle abandonnée.").kind, "mission-failed");
  assert.deepEqual(H.islesHudBannerFromLineV1("Mission de la salle : Le phare, étape 2."),
    {kind: "mission-step", title: "Étape 2", detail: "Le phare", reward: null, medal: null});
  assert.deepEqual(H.islesHudBannerFromLineV1("Épreuve de la canopée : 38.4 s · médaille d’or, honneur + 150."),
    {kind: "trial", title: "Médaille d’or", detail: "Canopée · 38,4 s", reward: "Honneur + 150", medal: "or"});
  assert.equal(H.islesHudBannerFromLineV1("Épreuve de la canopée : 52 s · médaille d’argent.").reward, "Médaille déjà acquise");
  assert.deepEqual(H.islesHudBannerFromLineV1("Épreuve de la canopée : 90 s · trop lent pour une médaille."),
    {kind: "trial", title: "Épreuve terminée", detail: "Canopée · 90 s", reward: "Trop lent pour une médaille", medal: null});
  assert.equal(H.islesHudBannerFromLineV1("Légendaire abattu : Roi-de-Verdant.").detail, "Roi-de-Verdant");
  assert.equal(H.islesHudBannerFromLineV1("Braconnier touché"), null);
});

test("the medal names of the banners are the ones of the free hunt data", async () => {
  const verdant = JSON.parse(await readFile("app/game/data/islesFreeHuntV1.json", "utf8"));
  for (const medal of verdant.trial.medals)
    assert.equal(H.islesHudBannerFromLineV1(`Épreuve de la canopée : 10 s · médaille d’${medal.name}, honneur + ${medal.honor}.`).medal, medal.name);
});

test("a mission change banners once; a log tail reports only its new lines", () => {
  assert.equal(H.islesHudMissionChangeBannerV1(null, null), null);
  const start = H.islesHudMissionChangeBannerV1(null, "m3 Le phare · Rejoindre la côte · 420 m");
  assert.deepEqual([start.kind, start.detail, start.reward], ["mission-start", "Le phare", "Rejoindre la côte"]);
  assert.equal(H.islesHudMissionChangeBannerV1("m3 Le phare · Rejoindre la côte · 420 m", "m3 Le phare · Rejoindre la côte · 380 m"), null);
  assert.deepEqual(H.islesHudNewLinesV1(["a", "b", "c"], ["b", "c", "d", "e"]), ["d", "e"]);
  assert.deepEqual(H.islesHudNewLinesV1(["a"], ["a"]), []);
  assert.deepEqual(H.islesHudNewLinesV1([], ["x"]), ["x"]);
});

test("the HUD state queues banners, skips the log present at entry and pulses undirected damage", () => {
  const frame = (at, change = {}) => ({feed: {at, heading: 0, position: {x: 0, z: 0}, incoming: [], outgoing: [], sinceIncoming: null, sinceOutgoing: null, engaged: 0, searching: 0},
    mode: "contextual", health: 1, cloak: 1, cloaked: false, stamina: 1, heat: 0, reloading: false, aiming: false, alert: 0, objective: false,
    log: ["Mission accomplie : Ancienne · honneur + 5"], mission: null, ...change});
  let state = H.advanceIslesHudStateV1(H.createIslesHudStateV1(), frame(1));
  assert.equal(state.banners.length, 0, "lines already there when the HUD starts are not replayed");
  state = H.advanceIslesHudStateV1(state, frame(2, {log: ["Mission accomplie : Ancienne · honneur + 5", "Épreuve de la canopée : 30 s · médaille d’or, honneur + 150.",
    "Légendaire abattu : Roi-de-Verdant."], mission: "m1 Le phare · Rejoindre"}));
  assert.deepEqual(state.banners.map(b => b.kind), ["mission-start", "trial", "legend"]);
  const seconds = H.ISLES_HUD_TIMING_V1.bannerSeconds;
  assert.equal(H.islesHudActiveBannerV1(state, 2).kind, "mission-start");
  assert.equal(H.islesHudActiveBannerV1(state, 2 + seconds + 0.1).kind, "trial");
  assert.equal(H.islesHudActiveBannerV1(state, 2 + 3 * seconds + 0.1), null);
  state = H.advanceIslesHudStateV1(state, frame(3, {health: 0.8, log: state.log, mission: state.mission}));
  assert.equal(state.pulses.length, 1, "lava or cold has no direction: one pulse");
  state = H.advanceIslesHudStateV1(state, {...frame(4, {health: 0.6, log: state.log, mission: state.mission}),
    feed: {...frame(4).feed, incoming: [{serial: 1, age: 0.05, amount: 1, angle: 30}]}});
  assert.equal(state.pulses.length, 1, "a directed hit draws its arc, not a pulse");
  state = H.advanceIslesHudStateV1(state, frame(5, {log: state.log, mission: state.mission, health: 0.6, speech: [{name: "Kesh", text: "Par ici"}]}));
  assert.deepEqual([state.caption.speaker, state.caption.text], ["Kesh", "Par ici"]);
  state = H.advanceIslesHudStateV1(state, frame(5 + H.ISLES_HUD_TIMING_V1.captionSeconds + 1, {log: state.log, mission: state.mission, health: 0.6, speech: [{name: "Kesh", text: "Par ici"}]}));
  assert.equal(state.caption, null);
});

test("compass ticks centre on the heading and a target beyond the tape is clamped", () => {
  const ticks = H.islesCompassTicksV1(0, 150);
  const north = ticks.find(tick => tick.bearing === 0);
  assert.deepEqual([north.label, north.offset, north.major], ["N", 0, true]);
  assert.ok(ticks.every(tick => Math.abs(tick.offset) <= 1));
  assert.equal(ticks.find(tick => tick.bearing === 45).label, "NE");
  assert.ok(!ticks.some(tick => tick.bearing === 180), "the south is outside a 150° tape facing north");
  assert.equal(H.islesCompassTicksV1(270).find(tick => tick.bearing === 270).label, "O");
  const behind = H.islesCompassTargetV1(0, {x: 0, z: 0}, {x: 0, z: 50});
  assert.deepEqual([Math.abs(behind.offset), behind.clamped, behind.distance], [1, true, 50]);
  assert.equal(H.islesDistanceTextV1(420.4), "420 m");
  assert.equal(H.islesDistanceTextV1(1520), "1,5 km");
});

test("stored preferences are normalised and never trusted raw", () => {
  assert.deepEqual(H.normalizeIslesHudPrefsV1(null), {visibility: "contextual", scale: 1, lens: true, layout: "biomask"});
  assert.deepEqual(H.normalizeIslesHudPrefsV1({visibility: "always", scale: 9, lens: false}), {visibility: "always", scale: 1.4, lens: false, layout: "biomask"});
  assert.deepEqual(H.normalizeIslesHudPrefsV1({visibility: "nope", scale: "big"}), {visibility: "contextual", scale: 1, lens: true, layout: "biomask"});
});

const hudFrame = (change = {}) => ({aiming: false, thermal: false, vision: "normal", maskWorn: true, paused: false,
  actor: {cloaked: false, cloakEnergy: 50}, stamina: 80, maxStamina: 100, weapon: "Canon à plasma", ammo: 12, magazine: 3, magazineCapacity: 4, reloading: 0,
  heat: 0.4, overheated: false, medicomps: 2, healing: 0, field: {wristcomp: {pin: {x: 0, z: -120, label: "Trace"}}},
  world: {health: 0.25, alert: 1, log: [], mission: "m1 Le phare · Rejoindre la côte · 300 m", chat: []},
  feedV1: {at: 3, heading: 0, position: {x: 0, z: 0}, incoming: [{serial: 1, age: 0.2, amount: 9, angle: 90}], outgoing: [{serial: 2, age: 0.1, kill: true, melee: false}],
    sinceIncoming: 0.2, sinceOutgoing: 0.1, engaged: 2, searching: 0}, ...change});

test("the HUD layer renders its QA hooks, readable values and no live region for decoration", () => {
  const html = renderToStaticMarkup(createElement(H.IslesBiomaskHudV1, {hud: hudFrame(), presentation: "isometric", cloakMax: 100}));
  for (const hook of ['data-isles-hud-v1="isometric"', 'data-isles-hud-situation="combat"', 'data-isles-hud-critical="true"', 'data-isles-hud-hit="kill"', "data-isles-hud-objective"])
    assert.ok(html.includes(hook), hook);
  assert.match(html, /Engagé · 2/);
  assert.match(html, /Santé.*25 %/s, "the numeric value is printed beside the bar");
  assert.match(html, /Le phare · Rejoindre la côte · 300 m · 120 m/);
  assert.match(html, /aria-hidden="true"[^>]*>|class="arc"/);
  // The first-person view keeps its canvas gauges: no duplicated vitals or weapon readout.
  const fps = renderToStaticMarkup(createElement(H.IslesBiomaskHudV1, {hud: hudFrame(), presentation: "fps-mobile", cloakMax: 100}));
  assert.ok(fps.includes('data-isles-hud-v1="first-person"'));
  assert.ok(!fps.includes("Endurance") && !fps.includes("Canon à plasma"));
  // The classic interface of huntAccessibility drops the lens; the HUD hides its combat marks while paused.
  const classic = renderToStaticMarkup(createElement(H.IslesBiomaskHudV1, {hud: hudFrame({paused: true}), presentation: "isometric", cloakMax: 100, accessibility: {hudStyle: "classic"}}));
  assert.ok(classic.includes('data-isles-hud-style="classic"') && !classic.includes('class="lens"'));
  assert.ok(classic.includes('data-isles-hud-paused="true"'));
});

test("the HUD settings are native, labelled controls", () => {
  const html = renderToStaticMarkup(createElement(H.IslesHudSettingsV1));
  assert.match(html, /<fieldset[^>]*data-isles-hud-settings/);
  assert.match(html, /<legend>Interface en chasse<\/legend>/);
  assert.equal((html.match(/type="radio"/g) ?? []).length, 4, "two choices of layout (ISLES-HUD-BIOMASK-V2) and two of visibility");
  assert.match(html, /name="isles-hud-layout" value="full"/);
  assert.match(html, /<select[^>]*>.*100 %.*<\/select>/s);
  assert.match(html, /type="checkbox"/);
});

test("the shared tokens live in one block and the HUD respects reduced motion", async () => {
  const play = await readFile("app/game/IslesModeV1.module.css", "utf8");
  const hud = await readFile("app/game/isles/hud/IslesBiomaskHudV1.module.css", "utf8");
  const settings = await readFile("app/game/isles/hud/IslesHudSettingsV1.module.css", "utf8");
  const declared = new Set([...play.matchAll(/(--ih-[a-z0-9-]+):/g)].map(match => match[1]));
  for (const css of [hud, settings]) {
    for (const [, name] of css.matchAll(/var\((--ih-[a-z0-9-]+)/g)) assert.ok(declared.has(name) || name === "--ih-scale" || name === "--ih-medal", name + " is declared");
    assert.ok(!/#[0-9a-f]{3,8}\b/i.test(css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/mask-image:[^;]+;/g, "")), "colours come from tokens");
  }
  assert.match(hud, /prefers-reduced-motion:reduce/);
  assert.match(play, /prefers-reduced-motion:reduce\)\{\.hub,\.play\{--ih-dur-fast:1ms/);
});
