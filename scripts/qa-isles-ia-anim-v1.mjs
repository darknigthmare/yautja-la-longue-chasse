#!/usr/bin/env node
/** Story ISLES-IA-ANIM — browser check of the poses of the people, the animals and the bosses on the real Isles renderer
 * (createIslesSceneV1, locked three), plus a live step of the people with their reactions near a cloaked hunter.
 * Usage: node scripts/qa-isles-ia-anim-v1.mjs [--output dir]  (Chromium: CHROMIUM_PATH, default /opt/pw-browsers/chromium).
 * SwiftShader timings are not player performance. */
import {createServer} from "node:http";
import {mkdir, writeFile} from "node:fs/promises";
import {existsSync} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root = path.resolve(fileURLToPath(new URL("../", import.meta.url)));
const args = process.argv.slice(2), at = args.indexOf("--output");
const out = path.resolve(root, at < 0 ? "production/qa/evidence/isles-ia-anim-20261213" : args[at + 1]);

const fixture = `
import {createIslesSceneV1} from "./app/game/isles/islesSceneV1";
import {islesPersonPoseV1, islesAnimalPoseV1} from "./app/game/isles/islesActorPoseV1";
import {islesBossFightPoseV1} from "./app/game/isles/islesBossTacticsV1";
import {createIslesLookCacheV1} from "./app/game/isles/islesLivingLookV1";
import {createIslesPeopleV1, stepIslesPeopleV1, islesPeopleViewV1, damageIslesPeopleV1} from "./app/game/isles/islesPeopleV1";
import {islesPeopleWithReactionsV1} from "./app/game/isles/islesPeopleTacticsV1";
import tuning from "./app/game/data/islesTuningV1.json";
import lookJson from "./app/game/data/islesLivingLookV1.json";
import living from "./app/game/data/islesLivingWorldV1.json";

const W = 200, TILE = 2;
const kinds = new Array(W * W).fill("grass"), heights = new Float32Array(W * W);
for (let tx = 50; tx < 60; tx++) { kinds[80 * W + tx] = "wall"; heights[80 * W + tx] = 1.6; }
const map = {id: "ia-anim-meadow", name: "IA anim", width: W, depth: W, tileMeters: TILE, kinds, heights, markers: {}};
const looks = createIslesLookCacheV1(lookJson);
const canvas = document.querySelector("canvas");
const scene = createIslesSceneV1(canvas, map, {...tuning.camera, pitchDegrees: 32, distance: 60}, {streamRadius: 0});
scene.resize(960, 540, 1);

const npc = (id, type, x, z, facing, pose, extra = {}) => {
  const worn = looks.person(type, id, !!extra.armed);
  return {id, kind: "npc", x, y: 0, z, facing, person: worn, scale: worn.scale, color: worn.coat, pose, moving: !!extra.moving,
    running: !!extra.running, downed: !!extra.downed, alive: !extra.downed, surrendered: !extra.armed};
};
const beast = (id, species, x, z, facing, pose, extra = {}) => {
  const coat = looks.animal(species, id);
  return {id, kind: "animal", x, y: 0, z, facing, tint: coat.tint, shape: coat.shape, scale: coat.scale, pose,
    moving: !!extra.moving, running: !!extra.running, downed: !!extra.downed, alive: !extra.downed};
};
function frames(entities, target, half, from, count) {
  const times = [];
  for (let i = 0; i < count; i++) {
    const t0 = performance.now();
    scene.render({target, feet: {...target, y: 0}, yaw: Math.PI / 4, zoomHalfHeight: half, entities, thermal: false, seconds: from + i / 30});
    times.push(performance.now() - t0);
  }
  return times;
}
const P = islesPersonPoseV1;
const lineups = {
  humains: () => {
    const z = 100, x0 = 90, side = Math.PI / 2;
    const list = [
      ["marche", "employe", P({state: "walk", armed: false, dead: false}), {moving: true}],
      ["fuite", "touriste", P({state: "flee", armed: false, dead: false}), {moving: true, running: true}],
      ["recroqueville", "serveur", P({state: "flee", armed: false, dead: false, react: "cower"}), {}],
      ["recul-effraye", "ouvrier", P({state: "alert", armed: false, dead: false, react: "spooked"}), {moving: true}],
      ["sursaut", "employe", P({state: "alert", armed: false, dead: false, flinch: .4, react: "flinch"}), {}],
      ["couvert", "policier", P({state: "combat", armed: true, dead: false, react: "hide"}), {armed: true}],
      ["coup-d-oeil", "policier", P({state: "combat", armed: true, dead: false, react: "peek", shotAgo: .05}), {armed: true}],
      ["tir", "militaire", P({state: "combat", armed: true, dead: false, shotAgo: .05}), {armed: true}],
      ["esquive", "bad-blood", P({state: "combat", armed: true, dead: false, react: "dodge"}), {armed: true, moving: true}],
      ["fouille", "swat", P({state: "search", armed: true, dead: false, react: "scan", look: .9}), {armed: true}],
      ["chute", "policier", P({state: "dead", armed: true, dead: true, diedAgo: .3}), {armed: true}],
      ["a-terre", "employe", P({state: "dead", armed: false, dead: true, diedAgo: 3}), {downed: true}],
    ];
    return {target: {x: x0 + 11, y: 1, z}, half: 7.5,
      entities: list.map(([label, type, pose, extra], i) => npc("h-" + label, type, x0 + i * 2, z, side, pose, extra)), labels: list.map(l => l[0])};
  },
  faune: () => {
    const z = 120, x0 = 88, side = Math.PI / 2, A = islesAnimalPoseV1;
    const list = [
      ["loup-trot", "loup", A({state: "wander", dead: false, airborne: false}), {moving: true}],
      ["loup-affut", "loup", A({state: "hunt", dead: false, airborne: false, act: "stalk"}), {moving: true}],
      ["loup-bond", "loup", A({state: "hunt", dead: false, airborne: true, act: "pounce"}), {moving: true, running: true}],
      ["ours-menace", "ours-brun", A({state: "charge", dead: false, airborne: false, act: "threat"}), {}],
      ["puma-morsure", "puma", A({state: "hunt", dead: false, airborne: false, biteAgo: .1}), {}],
      ["cerf-fuite", "cerf", A({state: "flee", dead: false, airborne: false}), {moving: true, running: true}],
      ["cerf-sursaut", "cerf", A({state: "flee", dead: false, airborne: false, act: "flinch"}), {}],
      ["sanglier-mort", "sanglier", A({state: "dead", dead: true, airborne: false, diedAgo: 3}), {downed: true}],
    ];
    const entities = list.map(([label, species, pose, extra], i) => beast("a-" + label, species, x0 + i * 3.2, z, side, pose, extra));
    // Two bosses: Kost staggered by a heavy blow, Hale's armour in the roar of a new phase.
    entities.push({id: "boss:kost", kind: "human", x: x0 + 6, y: 0, z: z + 5, facing: side, color: "#7a2630", moving: true,
      pose: islesBossFightPoseV1({status: "fighting", seconds: 10, stagger: .5})});
    entities.push({id: "boss:hale", kind: "human", x: x0 + 16, y: 0, z: z + 5, facing: side, color: "#c9b27a", scale: 1.25, moving: true,
      pose: islesBossFightPoseV1({status: "fighting", seconds: 10, roar: 1})});
    return {target: {x: x0 + 12, y: 1, z: z + 2}, half: 9, entities, labels: [...list.map(l => l[0]), "kost-titube", "hale-rugit"]};
  },
};
const rules = islesPeopleWithReactionsV1({...living.people, islands: {}});
function person(id, type, x, z, more = {}) {
  const kind = living.people.types[type];
  return {id, group: "qa", type, label: kind.label, model: type, role: kind.armed ? "armed" : "civil", armed: kind.armed, responder: false, period: null,
    x, y: 0, z, yaw: 0, homeX: x, homeZ: z, goalX: x, goalZ: z, lastX: x, lastZ: z, health: kind.health, maxHealth: kind.health, state: "idle", dead: false,
    serial: 0, bodySeen: 0, struck: false, seeing: false, seen: 0, unseen: 0, timer: 5, mind: 0, fireTimer: 0, reportTimer: 0, lookTimer: 0, turn: 1,
    aboard: null, seatAlong: 0, seatAcross: 0, aboardOpen: false, driver: false, provoked: null, ...more};
}
function live() {
  const world = {map, sites: [], placeAt: () => ({islandId: "nowhere", island: "nowhere", zone: null})};
  let state = {...createIslesPeopleV1(11), settled: true, people: [
    person("passant", "employe", 128, 150), person("ouvrier", "ouvrier", 133, 147), person("eleve", "lyceen", 122, 151),
    person("agent", "policier", 124, 156), person("vigile", "vigile", 96, 158)]};
  const log = [];
  for (let i = 0; i < 60; i++) {
    // Cloaked for two seconds, then visible past the end of the wall; at 3 s the agent is struck (the cover reaction).
    const hunter = {x: 134 - i * .08, y: 0, z: 172 - i * .1, cloaked: i < 20, moving: true};
    if (i === 30) state = damageIslesPeopleV1(state, rules, "agent", 5).state;
    const step = stepIslesPeopleV1(state, rules, world, hunter, {hour: 12, day: 0}, {humanSight: 1, noiseCover: 0}, .1);
    state = step.state;
    if (i % 10 === 9) log.push({t: +((i + 1) / 10).toFixed(1), people: state.people.map(p => ({id: p.id, state: p.state, react: p.react ?? null}))});
  }
  const views = islesPeopleViewV1(state, {poses: true, rules});
  const entities = views.map(p => npc("live-" + p.id, p.type, p.x, p.z, p.yaw, p.pose,
    {armed: p.armed, moving: p.state !== "idle", running: p.state === "flee" || p.state === "combat", downed: p.dead}));
  entities.push({id: "hunter-marker", kind: "marker", x: 129.3, y: 0, z: 166.1, facing: 0});
  return {target: {x: 122, y: 1, z: 158}, half: 13, entities, labels: views.map(p => p.id + ":" + p.state + (p.pose ? "" : "(sans pose)")),
    log, minors: views.filter(p => p.minor).map(p => ({id: p.id, state: p.state, dead: p.dead}))};
}
window.qa = {
  run(name) {
    const setup = name === "simulation" ? live() : lineups[name]();
    const times = frames(setup.entities, setup.target, setup.half, 1, 45);
    const sorted = [...times].sort((a, b) => a - b);
    return {name, labels: setup.labels, log: setup.log ?? null, minors: setup.minors ?? null, stats: scene.stats().drawCalls,
      medianFrameMsSwiftShader: +sorted[sorted.length >> 1].toFixed(1)};
  },
};
window.qaReady = true;
`;

const bundle = await build({stdin: {contents: fixture, resolveDir: root, loader: "js"}, bundle: true, write: false, format: "esm",
  platform: "browser", target: "es2022", external: ["/game/*"], logLevel: "silent", loader: {".json": "json"}});
const js = bundle.outputFiles[0].contents;
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Isles — IA et animations</title>
<style>html,body{margin:0;background:#111}canvas{display:block}</style><canvas width="960" height="540"></canvas>
<script type="module" src="/fixture.js"></script></html>`;
const server = createServer((req, res) => {
  const route = (req.url ?? "/").split("?")[0];
  if (route === "/fixture.js") { res.writeHead(200, {"content-type": "text/javascript"}); res.end(js); return; }
  if (route === "/") { res.writeHead(200, {"content-type": "text/html;charset=utf-8"}); res.end(html); return; }
  res.writeHead(404); res.end();
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
await mkdir(out, {recursive: true});
const executable = process.env.CHROMIUM_PATH ?? ["/opt/pw-browsers/chromium", "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"].find(file => existsSync(file));
const report = {story: "ISLES-IA-ANIM", date: "2026-12-13", scenes: [], errors: [], note: "SwiftShader (software) frame times: not player performance."};
let browser;
try {
  browser = await chromium.launch({executablePath: executable, headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  const page = await browser.newPage({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(String(error.message)));
  page.on("console", message => { if (message.type() === "error" && !/status of 404/.test(message.text())) report.errors.push(message.text()); });
  page.on("requestfailed", request => report.errors.push("request failed " + request.url()));
  page.on("response", response => { if (response.status() >= 400 && !response.url().endsWith("/favicon.ico")) report.errors.push(response.status() + " " + response.url()); });
  await page.goto(origin); await page.waitForFunction(() => window.qaReady, null, {timeout: 60000});
  for (const name of ["humains", "faune", "simulation"]) {
    const result = await page.evaluate(name => window.qa.run(name), name);
    await page.screenshot({path: path.join(out, `${name}.png`)});
    report.scenes.push(result); console.log(JSON.stringify(result));
  }
} finally {
  await browser?.close(); server.close();
}
await writeFile(path.join(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
console.log(report.errors.length ? "ERRORS " + report.errors.join(" | ") : "OK no page error");
