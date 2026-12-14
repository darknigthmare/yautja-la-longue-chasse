#!/usr/bin/env node
/** Story ISLES-IA-ANIM-2 — browser check of the second pass: new animal silhouettes, the telegraph ring of the bosses,
 * cover that takes part of a blow and the sectors of a search team on the real Isles renderer (createIslesSceneV1, locked three),
 * and the hunter's gait from the real movement module under scripted keys (Shift: run), drawn from the shared rig.
 * Usage: node scripts/qa-isles-ia-anim-v2.mjs [--output dir]  (Chromium: CHROMIUM_PATH, default /opt/pw-browsers/chromium).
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
const out = path.resolve(root, at < 0 ? "production/qa/evidence/isles-ia-anim-20261213-v2" : args[at + 1]);

const fixture = `
import {createIslesSceneV1} from "./app/game/isles/islesSceneV1";
import {islesAnimalPoseV1, islesPersonPoseV1} from "./app/game/isles/islesActorPoseV1";
import {islesBossFightPoseV1} from "./app/game/isles/islesBossTacticsV1";
import {createIslesLookCacheV1} from "./app/game/isles/islesLivingLookV1";
import {createIslesPeopleV1, stepIslesPeopleV1, islesPeopleViewV1, damageIslesPeopleV1} from "./app/game/isles/islesPeopleV1";
import {islesPeopleWithReactionsV2, islesBossTelegraphV2} from "./app/game/isles/islesActorSensesV2";
import {createIslesActorV1, stepIslesActorV1} from "./app/game/isles/islesMovementV1";
import {createIslesHunterMotionV1, stepIslesHunterMotionV1, islesHunterRigFrameV1} from "./app/game/isles/islesHunterMotionV1";
import tuning from "./app/game/data/islesTuningV1.json";
import lookJson from "./app/game/data/islesLivingLookV1.json";
import living from "./app/game/data/islesLivingWorldV1.json";

const W = 200, TILE = 2;
const kinds = new Array(W * W).fill("grass"), heights = new Float32Array(W * W);
for (let tx = 50; tx < 60; tx++) { kinds[80 * W + tx] = "wall"; heights[80 * W + tx] = 1.6; }
const map = {id: "ia-anim-2", name: "IA anim 2", width: W, depth: W, tileMeters: TILE, kinds, heights, markers: {}};
const looks = createIslesLookCacheV1(lookJson);
const canvas = document.querySelector("#gl"), sheet = document.querySelector("#rig");
const scene = createIslesSceneV1(canvas, map, {...tuning.camera, pitchDegrees: 32, distance: 60}, {streamRadius: 0});
scene.resize(960, 540, 1);
const npc = (id, type, x, z, facing, pose, extra = {}) => {
  const worn = looks.person(type, id, !!extra.armed);
  return {id, kind: "npc", x, y: 0, z, facing, person: worn, scale: worn.scale, color: worn.coat, pose, moving: !!extra.moving,
    running: !!extra.running, downed: !!extra.downed, alive: !extra.downed, surrendered: !extra.armed};
};
const beast = (id, species, x, z, facing, pose, extra = {}) => {
  const coat = looks.animal(species, id);
  return {id, kind: "animal", x, y: 0, z, facing, tint: coat.tint, shape: coat.shape, scale: coat.scale, pose, moving: !!extra.moving, running: !!extra.running, alive: true};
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
const A = islesAnimalPoseV1;
const rules = islesPeopleWithReactionsV2({...living.people, islands: {}});
function person(id, type, x, z, more = {}) {
  const kind = living.people.types[type];
  return {id, group: "qa", type, label: kind.label, model: type, role: kind.armed ? "armed" : "civil", armed: !!kind.armed, responder: false, period: null,
    x, y: 0, z, yaw: 0, homeX: x, homeZ: z, goalX: x, goalZ: z, lastX: x, lastZ: z, health: kind.health, maxHealth: kind.health, state: "idle", dead: false,
    serial: 0, bodySeen: 0, struck: false, seeing: false, seen: 0, unseen: 0, timer: 5, mind: 0, fireTimer: 0, reportTimer: 0, lookTimer: 0, turn: 1,
    aboard: null, seatAlong: 0, seatAcross: 0, aboardOpen: false, driver: false, provoked: null, ...more};
}
const scenes = {
  silhouettes: () => {
    const list = [["renard", "trot"], ["renard-arctique", "flaire"], ["chat", "piste"], ["rat", "trot"], ["ragondin", "repos"], ["ecureuil", "trot"],
      ["lapin", "flaire"], ["tatou", "trot"], ["salamandre", "trot"], ["iguane", "repos"], ["singe", "trot"], ["tortue", "trot"], ["crabe", "repos"], ["raie", "repos"]];
    const pose = act => act === "trot" ? A({state: "wander", dead: false, airborne: false}) : act === "flaire" ? A({state: "alert", dead: false, airborne: false, act: "sniff"})
      : act === "piste" ? A({state: "wander", dead: false, airborne: false, act: "track"}) : A({state: "idle", dead: false, airborne: false});
    const entities = list.map(([species, act], i) => beast("s-" + species, species, 92 + (i % 7) * 2.2, 100 + Math.floor(i / 7) * 2.6, Math.PI / 2, pose(act), {moving: act === "trot" || act === "piste"}));
    return {target: {x: 98.6, y: 0.4, z: 101.3}, half: 5, entities, labels: list.map(([s, a]) => s + ":" + a + ":" + looks.animal(s, "s-" + s).shape?.kind)};
  },
  telegraphe: () => {
    const kost = {status: "fighting", seconds: 10, windup: "slam", moving: false}, z = 120;
    const entities = [
      {id: "boss:kost", kind: "human", x: 94, y: 0, z, facing: Math.PI / 2, color: "#7a2630", pose: islesBossFightPoseV1(kost), telegraph: islesBossTelegraphV2("slam", 0.4, 0.55)},
      {id: "boss:hale", kind: "human", x: 104, y: 0, z, facing: Math.PI / 2, color: "#c9b27a", scale: 1.25, pose: islesBossFightPoseV1({...kost}), telegraph: islesBossTelegraphV2("crush", 0.02, 0.7)},
      {id: "hunter-marker", kind: "marker", x: 99, y: 0, z: z + 8, facing: 0}];
    return {target: {x: 99, y: 1, z: z + 2}, half: 7, entities, labels: entities.slice(0, 2).map(e => e.id + ":telegraph=" + e.telegraph.toFixed(2))};
  },
  couvert: () => {
    const world = {map, sites: [], placeAt: () => ({islandId: "nowhere", island: "nowhere", zone: null})};
    let state = {...createIslesPeopleV1(11), settled: true, people: [
      person("agent-cache", "policier", 120, 150, {react: "hide", yaw: Math.PI}), person("agent-decouvert", "policier", 126, 150, {yaw: Math.PI}),
      person("s1", "swat", 104, 140, {state: "search", mind: 30, timer: 0, lastX: 104, lastZ: 140, yaw: Math.PI}),
      person("s2", "swat", 105, 140, {state: "search", mind: 30, timer: 0, lastX: 104, lastZ: 140, yaw: Math.PI}),
      person("s3", "swat", 104, 141, {state: "search", mind: 30, timer: 0, lastX: 104, lastZ: 140, yaw: Math.PI}),
      person("eleve", "lyceen", 116, 146)]};
    const before = Object.fromEntries(state.people.map(p => [p.id, p.health]));
    state = damageIslesPeopleV1(state, rules, "agent-cache", 20).state;
    state = damageIslesPeopleV1(state, rules, "agent-decouvert", 20).state;
    const minor = damageIslesPeopleV1(state, rules, "eleve", 999);
    state = minor.state;
    const damage = Object.fromEntries(["agent-cache", "agent-decouvert", "eleve"].map(id => [id, before[id] - state.people.find(p => p.id === id).health]));
    for (let i = 0; i < 30; i++) state = stepIslesPeopleV1(state, rules, world, {x: 112, y: 0, z: 175, cloaked: true, moving: false}, {hour: 12, day: 0}, {humanSight: 1, noiseCover: 0}, 0.1).state;
    const views = islesPeopleViewV1(state, {poses: true, rules});
    const entities = views.map(p => npc("live-" + p.id, p.type, p.x, p.z, p.yaw, p.pose, {armed: p.armed, moving: p.state !== "idle", downed: p.dead}));
    const goals = state.people.filter(p => p.id.startsWith("s")).map(p => ({id: p.id, angleDeg: Math.round((Math.atan2(p.goalX - 104, p.goalZ - 140) * 180 / Math.PI + 360) % 360)}));
    for (const g of goals) { const p = state.people.find(q => q.id === g.id); entities.push({id: "goal-" + g.id, kind: "marker", x: p.goalX, y: 0, z: p.goalZ, facing: 0, color: "#ffd24a"}); }
    return {target: {x: 113, y: 1, z: 146}, half: 12, entities, labels: views.map(p => p.id + ":" + p.state + ":" + (p.react ?? "-")),
      log: {damage, minorKilled: minor.killed, searchGoals: goals}};
  },
};
/** Hunter: the real movement (stepIslesActorV1, islesTuningV1.json) under scripted keys, then the motion module and the rig. */
function hunterRun() {
  const m = tuning.movement, cloak = tuning.cloak;
  let actor = createIslesActorV1(map, 100, 100, cloak), motion = createIslesHunterMotionV1();
  const phases = [["repos", 0.6, {}], ["marche", 1.2, {moveZ: 1}], ["course-maj", 1.4, {moveZ: 1, run: true}], ["relache-maj", 0.8, {moveZ: 1}],
    ["saut", 0.12, {moveZ: 1, jump: true}], ["vol", 0.9, {moveZ: 1}], ["arret", 0.8, {}]];
  const samples = [], dt = 1 / 30;
  for (const [label, seconds, keys] of phases) {
    for (let t = 0; t < seconds; t += dt) {
      const input = {moveX: 0, moveZ: 0, run: false, jump: false, cloak: false, ...keys};
      actor = stepIslesActorV1(actor, input, map, m, cloak, dt).actor;
      const speed = Math.hypot(actor.vx, actor.vz), grounded = !!(actor.grounded ?? actor.onGround ?? actor.y <= 0.001);
      motion = stepIslesHunterMotionV1(motion, {speed, vy: actor.vy, grounded, climbing: !!actor.climbing}, dt);
      samples.push({label, speed: +speed.toFixed(2), pose: motion.pose, phase: motion.phase, land: motion.landLeft > 0, y: +actor.y.toFixed(2), vy: actor.vy});
    }
  }
  // Blade attack in three beats on a standing hunter.
  for (const [phase, label] of [["startup", "melee-preparation"], ["active", "melee-coup"], ["recovery", "melee-recuperation"]])
    samples.push({label, speed: 0, pose: "idle", phase: motion.phase, melee: phase});
  return samples;
}
function drawSheet(samples) {
  const g = sheet.getContext("2d"), pick = [];
  const want = ["repos", "marche", "course-maj", "relache-maj", "saut", "vol", "arret", "melee-preparation", "melee-coup", "melee-recuperation"];
  for (const label of want) { const list = samples.filter(s => s.label === label); const s = list.find(x => x.land) ?? list[Math.floor(list.length * 0.6)]; if (s) pick.push(s); }
  // Two more of the run, a quarter and a half stride later, to show the legs moving.
  const run = samples.filter(s => s.label === "course-maj"); pick.splice(3, 0, run[run.length - 4], run[run.length - 1]);
  g.fillStyle = "#151714"; g.fillRect(0, 0, sheet.width, sheet.height);
  const pairs = [["pelvis", "torso"], ["torso", "head"], ["torso", "armFrontUpper"], ["armFrontUpper", "armFrontLower"], ["armFrontLower", "handFront"],
    ["torso", "armBackUpper"], ["armBackUpper", "armBackLower"], ["armBackLower", "handBack"], ["pelvis", "legFrontUpper"], ["legFrontUpper", "legFrontLower"],
    ["legFrontLower", "footFront"], ["pelvis", "legBackUpper"], ["legBackUpper", "legBackLower"], ["legBackLower", "footBack"]];
  pick.forEach((s, i) => {
    const frame = islesHunterRigFrameV1({pose: s.pose, phase: s.phase, grounded: true, fallSpeed: 0, landLeft: s.land ? 0.2 : 0, landDepth: s.land ? 0.8 : 0, hurtLeft: 0},
      {facing: 1, speed: s.speed * 20, verticalVelocity: -(s.vy ?? 0) * 40}, s.melee ? {melee: {phase: s.melee, remaining: 0.1, combo: 0}} : {});
    const col = i % 6, row = Math.floor(i / 6), ox = col * 160, oy = row * 270, k = 0.62;
    g.save(); g.translate(ox + 80 - 128 * k, oy + 20); g.scale(k, k);
    g.strokeStyle = "#3a3d36"; g.beginPath(); g.moveTo(0, frame.canvas.groundY); g.lineTo(256, frame.canvas.groundY); g.stroke();
    g.lineCap = "round";
    for (const [a, b] of pairs) {
      const p = frame.bones[a], q = frame.bones[b]; if (!p || !q) continue;
      g.strokeStyle = a.includes("Back") || b.includes("Back") ? "#7d8a5a" : "#d6dcb0"; g.lineWidth = 9;
      g.beginPath(); g.moveTo(p.e, p.f); g.lineTo(q.e, q.f); g.stroke();
    }
    g.restore();
    g.fillStyle = "#e8e4d0"; g.font = "13px sans-serif";
    g.fillText(s.label + " · " + s.pose + (s.land ? " · réception" : ""), ox + 6, oy + 252); g.fillText(s.speed + " m/s", ox + 6, oy + 266);
  });
  return pick.map(s => s.label + ":" + s.pose);
}
window.qa = {
  run(name) {
    if (name === "chasseur") {
      canvas.style.display = "none"; sheet.style.display = "block";
      const samples = hunterRun(), shown = drawSheet(samples);
      const byLabel = {};
      for (const s of samples) (byLabel[s.label] ??= new Set()).add(s.pose);
      return {name, labels: shown, log: {poses: Object.fromEntries(Object.entries(byLabel).map(([k, v]) => [k, [...v]])),
        maxSpeed: Math.max(...samples.map(s => s.speed)), landings: samples.filter(s => s.land).length}};
    }
    canvas.style.display = "block"; sheet.style.display = "none";
    const setup = scenes[name]();
    const times = frames(setup.entities, setup.target, setup.half, 1, 45);
    const sorted = [...times].sort((a, b) => a - b);
    return {name, labels: setup.labels, log: setup.log ?? null, stats: scene.stats().drawCalls, medianFrameMsSwiftShader: +sorted[sorted.length >> 1].toFixed(1)};
  },
};
window.qaReady = true;
`;
const bundle = await build({stdin: {contents: fixture, resolveDir: root, loader: "js"}, bundle: true, write: false, format: "esm",
  platform: "browser", target: "es2022", external: ["/game/*"], logLevel: "silent", loader: {".json": "json"}});
const js = bundle.outputFiles[0].contents;
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Isles — IA et animations, lot 2</title>
<style>html,body{margin:0;background:#111}canvas{display:block}</style><canvas id="gl" width="960" height="540"></canvas><canvas id="rig" width="960" height="540" style="display:none"></canvas>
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
const report = {story: "ISLES-IA-ANIM-2", date: "2026-12-13", scenes: [], errors: [], note: "SwiftShader (software) frame times: not player performance."};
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
  for (const name of ["silhouettes", "telegraphe", "couvert", "chasseur"]) {
    const result = await page.evaluate(name => window.qa.run(name), name);
    await page.screenshot({path: path.join(out, `${name}.png`)});
    report.scenes.push(result); console.log(JSON.stringify(result));
  }
} finally {
  await browser?.close(); server.close();
}
await writeFile(path.join(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
console.log(report.errors.length ? "ERRORS " + report.errors.join(" | ") : "OK no page error");
