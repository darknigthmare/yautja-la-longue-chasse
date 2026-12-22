/** Real Chromium control of lot 5 of PR #323 : costumes of Kost and Hale, ceilings of the places below, touch commands.
 *   node scripts/qa-isles-fps-boss-vault-20261222.mjs [--save <dir>] [--only boss,vault,hud] [--compare] [--bench]
 * Bosses and places: the production scene (islesSceneV1) with the unmodified Three/WebGL2, the native fight and the native
 * generators; only the eye is placed. Touch commands: the whole IslesModeV1, driven by real touches. No profile is used.
 * --compare: the view from above and the open ground, byte for byte, against the revision before this lot (--baseline). --bench: times of one frame,
 * software raster, only comparable with each other. */
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdir, mkdtemp, readFile, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const option = name => process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null;
const baseline = option("--baseline") ?? "6c3c7c52f8", bench = process.argv.includes("--bench");
const only = (option("--only") ?? "boss,vault,hud").split(",");
const out = option("--save") ? path.resolve(option("--save")) : await mkdtemp(path.join(tmpdir(), "isles-boss-vault-"));
await mkdir(out, {recursive: true});
console.log("Captures", out);
const git = (...args) => execFileSync("git", ["-c", "gc.auto=0", ...args], {cwd: root, maxBuffer: 40 * 1024 * 1024});
const views = {bureau: {width: 1280, height: 720}, portrait: {width: 390, height: 844}};

const stage = String.raw`
import {createIslesSceneV1} from "./app/game/isles/islesSceneV1";
import {createIslesBossV1, stepIslesBossV1} from "./app/game/isles/islesBossV1";
import {islesBossFightPoseV1, islesBossRulesWithTacticsV1} from "./app/game/isles/islesBossTacticsV1";
import {createIslesBossObserverV1} from "./app/game/isles/islesBossAppearanceV1";
import {islesUndergroundCavesTileV1} from "./app/game/isles/islesUndergroundCavesV1";
import {islesUndergroundMetroTileV1} from "./app/game/isles/islesUndergroundMetroV1";
import {islesUndergroundInteriorsTileV1} from "./app/game/isles/islesUndergroundInteriorsV1";
import {ISLES_UNDERGROUND_ROCK_V1} from "./app/game/isles/islesUndergroundV1";
import bosses from "./app/game/data/islesBossesV1.json";
import caves from "./app/game/data/islesUndergroundCavesV1.json";
import metro from "./app/game/data/islesUndergroundMetroV1.json";
import interiors from "./app/game/data/islesUndergroundInteriorsV1.json";
const rules = islesBossRulesWithTacticsV1(bosses);
const tuning = {pitchDegrees: 35, distance: 100, cutawayRadius: 2, cutawayMinDepth: 1, cutawayFeetMargin: .1};
let canvas = document.querySelector("canvas");
let scene, place;
// The first scene waits for the two photographic plates of the ground; the browser keeps them for the next ones.
let warm = false;
const settle = () => { const ms = warm ? 250 : 2500; warm = true; return new Promise(done => setTimeout(done, ms)); };
let opened;
// Each scene compiles its own shaders: the fights share one. A new scene takes a new canvas, for a new renderer on a used context
// would inherit the blending left by the former one.
function open(map, options) { if (map === opened) return; opened = map; scene?.dispose();
  const fresh = canvas.cloneNode(); canvas.replaceWith(fresh); canvas = fresh; scene = createIslesSceneV1(canvas, map, tuning, options); scene.resize(innerWidth, innerHeight, 1); }
function shot() { return canvas.toDataURL("image/png"); }
function timed(state, count = 24) {
  const gl = canvas.getContext("webgl2"), pixel = new Uint8Array(4), times = [];
  for (let i = 0; i < count; i++) { const t = performance.now(); scene.render(state); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); times.push(performance.now() - t); }
  return times.slice(4);
}
// The arena: a paved court under a grey sky, a wall behind. The hunter stands three metres from the boss.
const court = {id: "boss-court", name: "court", width: 32, depth: 32, tileMeters: 1, kinds: [], heights: new Float32Array(), markers: {},
  sample(x, z) { return z === 18 ? {kind: "wall", height: 5} : (x + z * 3) % 13 === 0 ? {kind: "ruin", height: .2} : {kind: "road", height: 0}; }};
const forward = {x: 8.5, y: 0, z: 9.7}, at = {x: 8.5, y: 0, z: 12.6};
let b, observer, events;
function tick(dt, hits = []) {
  const before = JSON.stringify(b);
  const step = stepIslesBossV1(rules, b, {hunter: forward, cloaked: false, moving: false, canStand: () => false, hits, lineOfSight: true}, dt);
  const after = JSON.stringify(step);
  observer.observe(b, step, forward);
  if (before !== JSON.stringify(b) || after !== JSON.stringify(step)) throw Error("the observer changed the fight");
  b = step.state; events.push(...step.events.map(e => e.type));
}
const blade = (damage, target) => [{weapon: "blade", damage, target}];
const fights = {
  "kost-thermique": ["kost", () => { tick(0); tick(.95); }],
  "kost-gaz": ["kost", () => { tick(0); tick(.1, blade(200)); tick(.6); }],
  "kost-couteau": ["kost", () => { tick(0); tick(.1, blade(200)); tick(.1, blade(120)); tick(.6); }],
  "kost-vaincue": ["kost", () => { tick(0); tick(.1, blade(200)); tick(.1, blade(120)); tick(.1, blade(140)); }],
  "hale-chasseur": ["hale", () => { tick(0); tick(2.2); }],
  "hale-armure-brisee": ["hale", () => { tick(0); tick(.1, blade(160, "shoulderGun")); tick(.6); }],
  "hale-vieil-homme": ["hale", () => { tick(0); tick(.1, blade(160, "shoulderGun")); tick(.1, blade(600)); tick(1.2); }],
};
function bossState(iso, telegraph) {
  const eye = forward, yaw = Math.atan2(at.x - eye.x, at.z - eye.z), kneeling = b.status !== "fighting";
  const entity = {id: "boss:" + b.boss, kind: "human", x: b.x, y: b.y, z: b.z, facing: Math.atan2(eye.x - b.x, eye.z - b.z), downed: kneeling, alive: b.health > 0,
    bossAppearance: observer.frame(rules, b), pose: islesBossFightPoseV1(b), telegraph,
    color: b.boss === "hale" ? "#c9b27a" : "#7a2630", scale: b.boss === "hale" && b.phase < 2 ? 1.25 : 1, moving: !kneeling};
  return {feet: eye, target: at, yaw: iso ? .75 : yaw, zoomHalfHeight: 4, thermal: false, vision: "normal", seconds: 40 + b.seconds, entities: [entity],
    firstPerson: iso ? undefined : {yaw, pitch: kneeling ? -.34 : -.19, fovDegrees: innerWidth < innerHeight ? 68 : 58}};
}
window.boss = async (name, iso) => {
  open(court, {streamRadius: 0}); observer = createIslesBossObserverV1(); events = [];
  const [id, play] = fights[name]; b = createIslesBossV1(rules, id, at, 7312); play();
  scene.render({...bossState(iso), entities: []});
  const state = bossState(iso, name === "hale-chasseur" ? .8 : undefined), source = JSON.stringify(state);
  scene.render(state); await settle();
  // The eased fall and pose reach their end within the same second of the fight.
  for (let i = 1; i <= 6; i++) scene.render({...state, seconds: state.seconds + i * .25});
  const png = shot();
  if (JSON.stringify(state) !== source) throw Error("the scene changed an entity");
  return {png, phase: state.entities[0].bossAppearance?.phase, events, calls: scene.stats().drawCalls, triangles: scene.stats().renderTriangles};
};
const rooms = {grotte: ["cave", caves.places[1], islesUndergroundCavesTileV1, 58, 108, 2.1], lave: ["lava", caves.places[0], islesUndergroundCavesTileV1, 211, 268, 4],
  metro: ["metro", metro.places[0], islesUndergroundMetroTileV1, 98, 31, 1.32], interieur: ["interior", interiors.places[1], islesUndergroundInteriorsTileV1, 40, 46, 3.33]};
async function openRoom(name, pitch = .09) {
  const [kind, spot, tile, x, z, yaw] = rooms[name];
  const sample = (u, v) => tile(spot, u, v, 1234) ?? ISLES_UNDERGROUND_ROCK_V1, floor = sample(x, z).height;
  if (floor >= 40) throw Error(name + " starts in the rock");
  open({id: spot.id, name, width: spot.size[0], depth: spot.size[1], tileMeters: 2, kinds: [], heights: new Float32Array(), markers: {}, sample}, {streamRadius: 1, undergroundStartTz: 0});
  const feet = {x: (x + .5) * 2, y: floor, z: (z + .5) * 2};
  place = {target: feet, feet, yaw, zoomHalfHeight: 12, entities: [], vision: "normal", thermal: false, seconds: 10, underground: {kind, floor},
    firstPerson: {yaw, pitch, fovDegrees: innerWidth < innerHeight ? 88 : 74}};
  scene.render(place); await settle(); scene.render(place);
  return spot.id;
}
window.room = async (name, iso) => {
  const id = await openRoom(name);
  if (iso) { place.firstPerson = undefined; scene.render(place); return {png: shot(), place: id}; }
  const png = shot(); scene.render({...place, seconds: 30});
  if (png !== shot()) throw Error("the ceiling moves on its own");
  scene.render({...place, vision: "thermal"}); const thermal = shot();
  return {png, thermal, place: id, calls: scene.stats().drawCalls};
};
function openGround() {
    open({id: "ground", name: "ground", width: 64, depth: 64, tileMeters: 2, kinds: [], heights: new Float32Array(), markers: {},
      sample: (x, z) => (x * 7 + z * 11) % 17 === 1 ? {kind: "bush", height: 1.2, ground: "jungle", base: 0} : {kind: x === 31 || x === 32 ? "road" : "jungle", height: 0}}, {streamRadius: 1});
    const feet = {x: 64, y: 0, z: 40}; return {target: feet, feet, yaw: .1, zoomHalfHeight: 12, entities: [], vision: "normal", thermal: false, seconds: 10, firstPerson: {yaw: .1, pitch: 0, fovDegrees: 74}};
}
window.outside = async () => { const state = openGround(); scene.render(state); await settle(); scene.render(state); return {png: shot()}; };
window.bench = async name => {
  if (rooms[name]) { await openRoom(name); return timed(place); }
  if (name === "surface") { const state = openGround(); scene.render(state); await settle(); return timed(state); }
  await window.boss(name, false); return timed(bossState(false));
};
window.release = () => { scene.dispose(); return scene.stats().resources.resources; };
window.ready = true;
`;
const exchanged = ["islesSceneV1", "islesFpsSurfaceV1", "islesAntiTilingV1"].map(name => `app/game/isles/${name}.ts`);
const bundleStage = async legacy => (await build({stdin: {contents: stage, loader: "ts", resolveDir: root}, bundle: true, write: false, platform: "browser", format: "esm",
  target: "es2022", logLevel: "silent", define: {"process.env.NODE_ENV": '"production"', "process.env": "{}"}, plugins: legacy ? [{name: "before", setup(builder) {
    builder.onLoad({filter: /\.ts$/}, ({path: file}) => { const name = path.relative(root, file);
      return exchanged.includes(name) ? {contents: git("show", baseline + ":" + name).toString(), loader: "ts"} : undefined; });
  }}] : []})).outputFiles[0].contents;
const started = Date.now(), hosts = new Map();
if (only.includes("boss") || only.includes("vault")) for (const [name, legacy] of [["/apres.js", false], ["/avant.js", true]]) hosts.set(name, Buffer.from(await bundleStage(legacy)));
if (only.includes("hud")) {
  const built = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false, format: "esm", platform: "browser",
    target: "es2022", outdir: "/qa", logLevel: "silent", external: ["/game/*", "/audio/*", "/sprites/*", "/fonts/*"], jsx: "automatic", loader: {".module.css": "local-css"},
    define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}});
  for (const file of built.outputFiles) hosts.set("/mode" + path.extname(file.path), Buffer.from(file.contents));
}

const origin = "http://127.0.0.1:9517", files = new Map(), errors = [], report = {};
const mime = {".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav",
  ".json": "application/json", ".glb": "model/gltf-binary", ".js": "text/javascript", ".css": "text/css"};
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"]});
async function open(view, body, touch = false) {
  const context = await browser.newContext({viewport: views[view], deviceScaleFactor: 1, hasTouch: touch, isMobile: touch});
  const page = await context.newPage(); page.setDefaultTimeout(90000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" || /WebGLProgram|shader/i.test(message.text())) errors.push(message.text().slice(0, 600)); });
  await page.route("**/*", async route => {
    const url = new URL(route.request().url()), name = decodeURIComponent(url.pathname);
    if (url.origin !== origin) return route.abort();
    if (name === "/") return route.fulfill({contentType: "text/html;charset=utf-8", body: '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,">' + body});
    if (hosts.has(name)) return route.fulfill({contentType: mime[path.extname(name)], body: hosts.get(name)});
    try {
      assert.ok(/^\/(game|audio|sprites|fonts)\/[a-zA-Z0-9._/-]+$/.test(name) && !name.includes(".."), name);
      if (!files.has(name)) files.set(name, await readFile(path.join(root, "public", name)).catch(() => git("show", "HEAD:public" + name)));
      return route.fulfill({contentType: mime[path.extname(name)] ?? "application/octet-stream", body: files.get(name)});
    } catch (error) { errors.push(name + " " + String(error).slice(0, 120)); return route.abort(); }
  });
  await page.goto(origin + "/");
  return {page, context};
}
const jpeg = async (page, name) => { const bytes = await page.screenshot({type: "jpeg", quality: 72}); await writeFile(path.join(out, name + ".jpg"), bytes); return bytes.length; };
const bodyOf = script => `<style>html,body{margin:0;background:#000;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas><script type="module" src="${script}"></script>`;
try {
  if (!bench && (only.includes("boss") || only.includes("vault"))) for (const view of Object.keys(views)) {
    const now = await open(view, bodyOf("/apres.js")); await now.page.waitForFunction(() => window.ready);
    const show = async (call, name, ...args) => {
      const {png, thermal, ...info} = await now.page.evaluate(([call, args]) => window[call](...args), [call, args]);
      // The evidence is the native canvas, recompressed by the browser to stay light.
      const light = await now.page.evaluate(async src => { const image = new Image(); image.src = src; await image.decode(); const c = document.createElement("canvas");
        c.width = image.width; c.height = image.height; c.getContext("2d").drawImage(image, 0, 0); return c.toDataURL("image/jpeg", .8).split(",")[1]; }, png);
      await writeFile(path.join(out, name + "-" + view + ".jpg"), Buffer.from(light, "base64"));
      console.log(name, view, JSON.stringify(info)); return {png, thermal, ...info};
    };
    const seen = new Set();
    if (only.includes("boss")) {
      const phases = {"kost-thermique": "thermal", "kost-gaz": "gas", "kost-couteau": "knife", "kost-vaincue": "knife", "hale-chasseur": "hunter", "hale-armure-brisee": "broken", "hale-vieil-homme": "old-man"};
      for (const name of view === "bureau" ? Object.keys(phases) : ["kost-thermique", "hale-chasseur"]) {
        const got = await show("boss", name, name, false);
        assert.equal(got.phase, phases[name]); assert.ok(!seen.has(got.png)); seen.add(got.png);
      }
    }
    if (only.includes("vault")) for (const name of ["grotte", "lave", "metro", "interieur"]) {
      const got = await show("room", "voute-" + name, name, false);
      assert.ok(!seen.has(got.png)); seen.add(got.png); assert.notEqual(got.thermal, got.png);
    }
    if (view === "bureau" && process.argv.includes("--compare")) {
      // The view from above, before and after: the very same pixels.
      const before = await open(view, bodyOf("/avant.js")); await before.page.waitForFunction(() => window.ready);
      const subjects = [...(only.includes("boss") ? ["kost-thermique", "kost-vaincue", "hale-chasseur", "hale-vieil-homme"].map(n => ["boss", n]) : []),
        ...(only.includes("vault") ? [["outside", "terrain en vue subjective"], ...["grotte", "lave", "metro", "interieur"].map(n => ["room", n])] : [])];
      for (const [call, name] of subjects) {
        const [a, b] = await Promise.all([before, now].map(h => h.page.evaluate(([call, name]) => window[call](name, true).then(r => r.png), [call, name])));
        assert.equal(a, b, name + " changed"); console.log("inchangé, vue de dessus ou extérieur :", name);
      }
      if (only.includes("vault")) for (const name of ["grotte", "lave", "metro", "interieur"]) {
        const old = await before.page.evaluate(name => window.room(name, false).then(r => r), name), fresh = await now.page.evaluate(name => window.room(name, false), name);
        assert.notEqual(old.png, fresh.png); assert.equal(old.thermal, fresh.thermal, name + " changed in thermal vision");
        if (process.argv.includes("--keep")) await writeFile(path.join(out, "avant-" + name + ".png"), Buffer.from(old.png.split(",")[1], "base64"));
      }
      await before.context.close();
    }
    assert.equal(await now.page.evaluate(() => window.release()), 0, "every GPU resource is released");
    await now.context.close();
  }
  if (bench) {
    const pages = {avant: await open("bureau", bodyOf("/avant.js")), apres: await open("bureau", bodyOf("/apres.js"))};
    for (const h of Object.values(pages)) await h.page.waitForFunction(() => window.ready);
    for (const name of ["surface", "grotte", "metro", "kost-thermique", "hale-chasseur"]) {
      const runs = {avant: [], apres: []};
      for (let round = 0; round < 4; round++) for (const key of round % 2 ? ["apres", "avant"] : ["avant", "apres"]) runs[key].push(...await pages[key].page.evaluate(n => window.bench(n), name));
      const q = (list, p) => Number([...list].sort((a, b) => a - b)[Math.floor((list.length - 1) * p)].toFixed(1));
      report[name] = Object.fromEntries(Object.entries(runs).map(([key, list]) => [key, {n: list.length, mediane: q(list, .5), p95: q(list, .95)}]));
      console.log(name, JSON.stringify(report[name]));
    }
  }
  if (!bench && only.includes("hud")) for (const view of Object.keys(views)) {
    const {page, context} = await open(view, '<link rel="stylesheet" href="/mode.css"><style>html,body{margin:0;background:#07110e;color:#eef6ef;font:15px system-ui}*{box-sizing:border-box}</style><div id="root"></div><script type="module" src="/mode.js"></script>', true);
    await page.locator("[data-isles-start=view]").tap();
    await page.waitForFunction(() => window.__islesV1?.firstPerson && document.querySelector("[data-isles-hud-v1]"));
    await page.locator("[data-isles-pause]").tap();
    await page.getByRole("button", {name: "FPS mobile", exact: true}).tap();
    await page.getByRole("button", {name: "Reprendre la chasse", exact: true}).tap();
    await page.waitForTimeout(2500);
    console.log("tactile", view, await jpeg(page, "tactile-" + view));
    if (process.argv.includes("--survey")) { await context.close(); continue; }
    const keys = () => page.evaluate(() => { const f = window.__islesV1.firstPerson(); return {yaw: f.yaw, pitch: f.pitch, zoom: f.zoom, x: window.__islesV1.actor().x, z: window.__islesV1.actor().z}; });
    const cdp = await context.newCDPSession(page);
    const hold = async (selector, ms) => { const box = await page.locator(selector).boundingBox(); assert.ok(box && box.width >= 40 && box.height >= 40, selector + " " + JSON.stringify(box));
      const before = await keys();
      await cdp.send("Input.dispatchTouchEvent", {type: "touchStart", touchPoints: [{x: box.x + box.width / 2, y: box.y + box.height / 2}]}); await page.waitForTimeout(ms);
      await cdp.send("Input.dispatchTouchEvent", {type: "touchEnd", touchPoints: []}); await page.waitForTimeout(500);
      const after = await keys(); await page.waitForTimeout(500); return {before, after, rest: await keys()}; };
    for (const [code, axis] of [["ArrowLeft", "yaw"], ["ArrowRight", "yaw"], ["ArrowUp", "pitch"], ["ArrowDown", "pitch"]].slice(view === "bureau" ? 0 : 2)) {
      const {before, after, rest} = await hold(`[data-isles-look=${code}]`, 400);
      assert.notEqual(after[axis], before[axis], code); assert.equal(rest[axis], after[axis], code + " is released");
    }
    const zoomed = await hold("[data-isles-zoom]", 80); assert.equal(zoomed.before.zoom, 1); assert.equal(zoomed.after.zoom, 2);
    // Every command of the subjective view stays inside the screen and none covers another.
    const overlap = await page.evaluate(() => { const list = [...document.querySelectorAll("[data-isles-look],[data-isles-zoom],[data-isles-pause],[data-isles-hud-drawer-toggle],[aria-label='Déplacement tactile'] button,[aria-label='Objet tenu en FPS']")]
      .map(el => ({name: el.getAttribute("aria-label") ?? el.textContent, r: el.getBoundingClientRect()})).filter(i => i.r.width);
      const bad = list.filter(({r}) => r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight).map(i => i.name);
      list.forEach((a, i) => list.slice(i + 1).forEach(b => { if (a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1) bad.push(a.name + " / " + b.name); })); return bad; });
    assert.deepEqual(overlap, []);
    // The held object names the weapon and its reserve, on the first HUD that follows the change; the focus goes back to the hunt.
    const select = page.getByRole("combobox", {name: "Objet tenu en FPS", exact: true}), text = () => select.evaluate(el => [...el.options].map(o => o.textContent));
    const first = await text(); await page.locator("[data-isles-action=KeyU]").tap();
    await page.waitForFunction(old => document.querySelector("[aria-label='Objet tenu en FPS']").options[0].textContent !== old, first[0]);
    console.log("objet tenu", view, JSON.stringify([first, await text()]));
    await select.selectOption("0"); await page.waitForTimeout(700);
    assert.equal(await page.evaluate(() => document.activeElement?.tagName), "CANVAS");
    console.log("équipement en main", view, await jpeg(page, "tactile-equipement-" + view));
    if (view !== "bureau") { await context.close(); continue; }
    await select.selectOption("weapon");
    // A look key held from the keyboard is released when its button loses the focus.
    const look = page.locator("[data-isles-look=ArrowRight]"); await look.focus(); await page.keyboard.down("Enter"); const turning = (await keys()).yaw;
    await page.waitForFunction(yaw => window.__islesV1.firstPerson().yaw !== yaw, turning);
    await page.locator("[data-isles-look=ArrowUp]").focus(); await page.waitForTimeout(500);
    const still = await keys(); await page.waitForTimeout(500); assert.equal((await keys()).yaw, still.yaw, "released with the focus"); await page.keyboard.up("Enter");
    // The first key hides the bar of the touch layout: ² held shows it again.
    const aim = page.locator("[data-isles-action=KeyK]"); await page.keyboard.down("Backquote"); await aim.waitFor({state: "visible"});
    await aim.focus(); await page.keyboard.down("Enter"); 
    const aimed = value => page.waitForFunction(value => window.__islesV1.firstPerson().laser?.active === value, value, {timeout: 8000});
    await aimed(true); await look.focus(); await aimed(false);
    await page.keyboard.up("Enter"); await page.keyboard.up("Backquote");
    await context.close();
  }
  console.log("durée", ((Date.now() - started) / 1000).toFixed(1) + " s", "erreurs", errors.length);
  if (errors.length) console.log("ERREURS", [...new Set(errors)]);
  process.exitCode = errors.length ? 1 : 0;
} finally { await browser.close(); }
