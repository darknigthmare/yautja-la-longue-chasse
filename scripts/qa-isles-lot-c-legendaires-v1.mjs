#!/usr/bin/env node
/** Story ISLES-LOT-C — browser check of the conduct and the memory of the legendaries on the real Isles renderer
 * (createIslesSceneV1, locked three) driven by the real fauna AI (stepIslesFaunaV1 + islesFaunaWithBehaviourV1) and the
 * director of islesLegendaryMindV1, on a flat test ground. The same scripted approach of the hunter is played for each case.
 * Labels (name, phase, temper) are drawn on a 2D layer over the WebGL canvas, at the projected position of each animal.
 * Usage: node scripts/qa-isles-lot-c-legendaires-v1.mjs [--output dir]  (Chromium: CHROMIUM_PATH, default /opt/pw-browsers/chromium).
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
const out = path.resolve(root, at < 0 ? "production/qa/evidence/isles-lot-c-20261215" : args[at + 1]);

const fixture = `
import {createIslesSceneV1} from "./app/game/isles/islesSceneV1";
import {islesAnimalPoseV1} from "./app/game/isles/islesActorPoseV1";
import {islesBossFightPoseV1} from "./app/game/isles/islesBossTacticsV1";
import {createIslesLookCacheV1} from "./app/game/isles/islesLivingLookV1";
import {createIslesFaunaV1, islesFaunaSpawnLegendaryV1, stepIslesFaunaV1, damageIslesFaunaV1} from "./app/game/isles/islesFaunaV1";
import {islesFaunaWithBehaviourV1} from "./app/game/isles/islesFaunaTacticsV1";
import {stepIslesLegendaryMindV1, islesLegendaryIslandFaunaV1} from "./app/game/isles/islesLegendaryMindV1";
import tuning from "./app/game/data/islesTuningV1.json";
import lookJson from "./app/game/data/islesLivingLookV1.json";
import living from "./app/game/data/islesLivingWorldV1.json";
import legendJson from "./app/game/data/islesLegendaryV1.json";

const W = 300, TILE = 2;
const map = {id: "lot-c", name: "Lot C", width: W, depth: W, tileMeters: TILE, kinds: new Array(W * W).fill("grass"), heights: new Float32Array(W * W), markers: {}};
const world = {map, sites: [], placeAt: () => ({islandId: "qa"}), tileAt: () => ({kind: "grass", height: 0, base: 0})};
const rules = islesFaunaWithBehaviourV1({...living, islands: {}});
const legends = [...living.legendaries, ...islesLegendaryIslandFaunaV1(legendJson)];
const looks = createIslesLookCacheV1(lookJson);
const canvas = document.querySelector("#gl"), layer = document.querySelector("#labels"), g = layer.getContext("2d");
const scene = createIslesSceneV1(canvas, map, {...tuning.camera, pitchDegrees: 38, distance: 70}, {streamRadius: 0});
scene.resize(960, 540, 1);
const CLEAR = living.weatherTypes.clair, STEP = 0.1;

/** One legendary at (x, z), the hunter walking toward it from 'from' metres along +z down to 'stop' metres; a blow of 'blow'
 * of its health at 'blowAt' seconds. Returns the animal, the hunter, the plan and the director after 'seconds'. */
function play(id, x, z, memory, seconds, {from = 60, stop = 8, speed = 12, blow = 0, blowAt = 0} = {}) {
  const legend = legends.find(item => item.id === id);
  let fauna = createIslesFaunaV1(11);
  fauna = islesFaunaSpawnLegendaryV1(fauna, rules, world, legend, {x, z});
  fauna = {...fauna, scanTimer: 1e9, scanCell: "qa"};
  const start = fauna.animals[0];
  let state = {}, plan = null, notes = [], hunter = null;
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    const t = i * STEP, dist = Math.max(stop, from - t * speed);
    hunter = {x: start.x, y: 0, z: start.z + dist, cloaked: false, moving: dist > stop};
    if (blow && Math.abs(t - blowAt) < STEP / 2) fauna = damageIslesFaunaV1(fauna, start.id, start.maxHealth * blow).state;
    fauna = {...stepIslesFaunaV1(fauna, rules, world, hunter, {hour: 22, day: 0}, CLEAR, STEP).state, scanTimer: 1e9, scanCell: "qa"};
    const mind = stepIslesLegendaryMindV1({fauna, hunter, memory, state, day: 0, dt: STEP});
    fauna = mind.fauna; state = mind.state; memory = mind.memory; plan = mind.plans[id]; notes.push(...mind.notes);
  }
  return {animal: fauna.animals[0], hunter, plan, entry: state[id], memory, notes};
}
const beast = (a) => {
  const coat = looks.animal(a.species, a.id);
  return {id: a.id + ":" + a.x.toFixed(1), kind: "animal", x: a.x, y: 0, z: a.z, facing: a.yaw, tint: coat.tint, shape: coat.shape, scale: coat.scale * 1.15,
    pose: islesAnimalPoseV1(a), moving: a.state !== "idle" && a.state !== "rest", running: a.state === "flee" || a.state === "hunt" || a.state === "charge", alive: !a.dead};
};
const hunterEntity = (h, key) => ({id: "hunter:" + key, kind: "human", x: h.x, y: 0, z: h.z, facing: Math.PI, color: "#6f7c55", scale: 1.1,
  pose: islesBossFightPoseV1({status: "fighting", seconds: 1, windup: null, moving: false})});
function label(x, z, lines, color) {
  const p = scene.project(x, 2.6, z); if (!p.visible) return;
  g.font = "bold 13px sans-serif"; g.textAlign = "center";
  lines.forEach((line, i) => { const y = p.y - 14 * (lines.length - i); const w = g.measureText(line).width + 8;
    g.fillStyle = "rgba(10,12,10,0.72)"; g.fillRect(p.x - w / 2, y - 11, w, 15); g.fillStyle = i === 0 ? color : "#e8e4d0"; g.fillText(line, p.x, y); });
}
function ring(x, z, text) {
  const p = scene.project(x, 0, z); if (!p.visible) return;
  g.strokeStyle = "#e0b040"; g.lineWidth = 2; g.beginPath(); g.ellipse(p.x, p.y, 22, 9, 0, 0, Math.PI * 2); g.stroke();
  g.font = "12px sans-serif"; g.fillStyle = "#e0b040"; g.textAlign = "center"; g.fillText(text, p.x, p.y + 22);
}
function title(text, sub) {
  g.fillStyle = "rgba(10,12,10,0.8)"; g.fillRect(0, 0, 960, 44); g.textAlign = "left";
  g.font = "bold 16px sans-serif"; g.fillStyle = "#f0e6c8"; g.fillText(text, 12, 19); g.font = "12px sans-serif"; g.fillStyle = "#c8c4b0"; g.fillText(sub, 12, 37);
}
function draw(entities, target, half) {
  for (let i = 0; i < 20; i++) scene.render({target, feet: {...target, y: 0}, yaw: 0, zoomHalfHeight: half, entities, thermal: false, seconds: 1 + i / 30});
  g.clearRect(0, 0, 960, 540);
}
const tag = r => [r.animal.label, "phase " + r.plan.phase + " · " + r.animal.temper, "à " + Math.hypot(r.animal.x - r.hunter.x, r.animal.z - r.hunter.z).toFixed(0) + " m du chasseur"];
const VET = id => ({[id]: {met: 3, wounded: 2, escaped: 0, zone: "", day: 0}});

window.qa = {
  run(name) {
    if (name === "conduites") {
      const ids = ["roi-de-verdant", "hales-pride", "seize-cors", "solitaire-des-garrigues", "molosse-de-l-abattoir"];
      const runs = ids.map((id, i) => play(id, 276 + i * 12, 250, null, 4.2, {from: 60, stop: 9}));
      draw([...runs.map(r => beast(r.animal)), ...runs.map((r, i) => hunterEntity(r.hunter, i))], {x: 300, y: 0, z: 262}, 24);
      runs.forEach(r => label(r.animal.x, r.animal.z, tag(r), "#ffd27a"));
      title("Lot C · même approche, cinq conduites", "Le chasseur (silhouette verte) avance de 60 m à 9 m face à chaque légendaire ; 4,2 s plus tard, chacun réagit selon sa conduite.");
      return {name, rows: runs.map(r => ({id: r.animal.legendary, phase: r.plan.phase, temper: r.animal.temper, state: r.animal.state,
        distance: +Math.hypot(r.animal.x - r.hunter.x, r.animal.z - r.hunter.z).toFixed(1)}))};
    }
    if (name === "memoire") {
      const fresh = play("roi-de-verdant", 288, 250, null, 3.2, {from: 60, stop: 40, speed: 10});
      const vet = play("roi-de-verdant", 312, 250, VET("roi-de-verdant"), 3.2, {from: 60, stop: 40, speed: 10});
      draw([beast(fresh.animal), beast(vet.animal), hunterEntity(fresh.hunter, "a"), hunterEntity(vet.hunter, "b")], {x: 300, y: 0, z: 268}, 26);
      label(fresh.animal.x, fresh.animal.z, ["Première rencontre", ...tag(fresh).slice(1)], "#ffd27a");
      label(vet.animal.x, vet.animal.z, ["Il se souvient (3 rencontres)", ...tag(vet).slice(1)], "#ff9a6a");
      if (vet.entry?.trap) ring(vet.entry.trap.x, vet.entry.trap.z, "son piège : sur ta ligne d’approche");
      title("Lot C · le Roi-de-Verdant se souvient", "À gauche il ne connaît pas le chasseur : il reste à l’affût. À droite il l’a déjà vu trois fois : il quitte son gîte pour l’attendre sur son chemin.");
      return {name, fresh: {phase: fresh.plan.phase, temper: fresh.animal.temper}, veteran: {phase: vet.plan.phase, temper: vet.animal.temper, trap: vet.entry?.trap ?? null},
        notes: vet.notes};
    }
    const fresh = play("solitaire-des-garrigues", 290, 250, null, 2.5, {from: 10, stop: 6, blow: 0.55, blowAt: 0.5});
    const vet = play("solitaire-des-garrigues", 310, 250, VET("solitaire-des-garrigues"), 2.5, {from: 10, stop: 6, blow: 0.55, blowAt: 0.5});
    draw([beast(fresh.animal), beast(vet.animal), hunterEntity(fresh.hunter, "a"), hunterEntity(vet.hunter, "b")], {x: 300, y: 0, z: 254}, 16);
    label(fresh.animal.x, fresh.animal.z, ["Première rencontre", ...tag(fresh).slice(1)], "#ffd27a");
    label(vet.animal.x, vet.animal.z, ["Il se souvient (2 blessures)", ...tag(vet).slice(1)], "#ff9a6a");
    title("Lot C · le Solitaire des Garrigues après un coup (55 % de sa santé)", "Capture 2 s après le coup. À gauche, première rencontre : il charge au contact. À droite, vétéran : il rompt le combat et s’éloigne.");
    return {name, fresh: {phase: fresh.plan.phase, temper: fresh.animal.temper, distance: +Math.hypot(fresh.animal.x - fresh.hunter.x, fresh.animal.z - fresh.hunter.z).toFixed(1)},
      veteran: {phase: vet.plan.phase, temper: vet.animal.temper, distance: +Math.hypot(vet.animal.x - vet.hunter.x, vet.animal.z - vet.hunter.z).toFixed(1)}};
  },
};
window.qaReady = true;
`;
const bundle = await build({stdin: {contents: fixture, resolveDir: root, loader: "js"}, bundle: true, write: false, format: "esm",
  platform: "browser", target: "es2022", external: ["/game/*"], logLevel: "silent", loader: {".json": "json"}});
const js = bundle.outputFiles[0].contents;
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Isles — lot C, légendaires</title>
<style>html,body{margin:0;background:#111}canvas{display:block;position:absolute;left:0;top:0}</style>
<canvas id="gl" width="960" height="540"></canvas><canvas id="labels" width="960" height="540"></canvas>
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
const report = {story: "ISLES-LOT-C", date: "2026-12-15", scenes: [], errors: [], note: "Terrain d’essai plat, rendu SwiftShader ; IA réelle de la faune et du lot C."};
let browser;
try {
  browser = await chromium.launch({executablePath: executable, headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  const page = await browser.newPage({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(String(error.message)));
  page.on("console", message => { if (message.type() === "error" && !/status of 404/.test(message.text())) report.errors.push(message.text()); });
  await page.goto(origin); await page.waitForFunction(() => window.qaReady, null, {timeout: 60000});
  for (const name of ["conduites", "memoire", "rupture"]) {
    const result = await page.evaluate(name => window.qa.run(name), name);
    await page.screenshot({path: path.join(out, `${name}.jpg`), type: "jpeg", quality: 80});
    report.scenes.push(result); console.log(JSON.stringify(result));
  }
} finally {
  await browser?.close(); server.close();
}
await writeFile(path.join(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
console.log(report.errors.length ? "ERRORS " + report.errors.join(" | ") : "OK no page error");
