/** Chromium controls for passages and underground exits. Draw the native worlds
 * without actors, hands or objectives to isolate the terrain. No profile writes.
 * node scripts/qa-fps-passages-20261227.mjs [output-directory] */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdir, readFile, writeFile} from "node:fs/promises";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const dir = resolve(process.argv[2] ?? "production/fps-chasses-20261227/terrain");
await mkdir(dir, {recursive: true});
const stage = String.raw`
import {createAmengiNativeHuntV1} from "./app/game/systems/amengiNativeHuntV1";
import {createQueenDescentActionV1} from "./app/game/systems/queenDescentActionV1";
import {worldBlueprintFor} from "./app/game/systems/worldBlueprints";
import {MISSION_BY_ID} from "./app/game/data";
import {BIOME_BACKGROUND_PATHS, backgroundSourceRectForBiome, getWorldScreenAtX} from "./app/game/worldScreens";
import {environmentDecorPlacementsForMission, ENVIRONMENT_PROP_AVAILABLE_RUNTIME_ASSETS} from "./app/game/environmentPropRegistry";
import {drawHuntFirstPersonV1, huntFirstPersonCameraV1} from "./app/game/fps/huntFirstPersonV1";
import {loadHuntFpsReliefV1} from "./app/game/fps/huntPassageReliefV1";
import {huntMarginSitesV1} from "./app/game/fps/huntPassageDepthV1";
import {createIslesSceneV1} from "./app/game/isles/islesSceneV1";
import {islesUndergroundCavesTileV1} from "./app/game/isles/islesUndergroundCavesV1";
import {islesUndergroundMetroTileV1} from "./app/game/isles/islesUndergroundMetroV1";
import {islesUndergroundInteriorsTileV1} from "./app/game/isles/islesUndergroundInteriorsV1";
import {ISLES_UNDERGROUND_ROCK_V1} from "./app/game/isles/islesUndergroundV1";
import caves from "./app/game/data/islesUndergroundCavesV1.json";
import metro from "./app/game/data/islesUndergroundMetroV1.json";
import interiors from "./app/game/data/islesUndergroundInteriorsV1.json";
const assets = new Map();
const image = url => {
  if (!assets.has(url)) {
    const element = new Image(); element.src = url;
    assets.set(url, element.decode().then(() => element));
  }
  return assets.get(url);
};
const canvas = () => Object.assign(document.createElement("canvas"), {width: innerWidth, height: innerHeight});
const shot = el => el.toDataURL("image/webp", .94);
window.hunt = async (id, x, mode) => {
  const {mission, level} = id === "queen" ? createQueenDescentActionV1({seed: 7}) :
    id.startsWith("AME-") ? createAmengiNativeHuntV1(id) : {mission: MISSION_BY_ID[id]};
  const world = level?.world ?? worldBlueprintFor(id);
  const el = canvas(), ctx = el.getContext("2d");
  const camera = huntFirstPersonCameraV1({x: x - 36, y: world.floorY - 116, width: 72, height: 116, facing: 1}, el.width, el.height);
  const jungle = !level && mission.biome === "jungle";
  const relief = loadHuntFpsReliefV1(level?.materials, ENVIRONMENT_PROP_AVAILABLE_RUNTIME_ASSETS, image,
    !level && mission.biome === "volcano", {biome: mission.biome, levelId: level?.id});
  const placements = level ? [] : ["world-back", "actor-occluder"].map(pass => environmentDecorPlacementsForMission(id, pass));
  const images = {};
  await Promise.all(placements.flat().map(async prop => {const url = prop.asset.runtimeUrl; images[url] = await image(url);}));
  const prop = key => image("/game/props/v4/" + key + ".png");
  const scenery = {placements, images, pits: world.pits, ferns: jungle && await prop("foreground-ferns"), trunks: jungle && await prop("tree-trunk"),
    backdropBand: jungle ? backgroundSourceRectForBiome(mission.biome, getWorldScreenAtX(id, x).layers.background.band) : undefined,
    root: await prop("root-platform"), stone: await prop("ruin-platform"), metal: await prop("expedition-platform")};
  const frame = {camera, seconds: 2, relief, scenery, materials: level?.materials, palette: mission.palette,
    passageWidth: world.width, floorY: world.floorY, platforms: world.platforms, backdropParallax: level?.backdrop?.imageParallax ?? .06,
    groundTexture: await image("/game/assets/fps/terrain-v1/surface.png"),
    backdrop: await image(level?.backdrop?.image ?? BIOME_BACKGROUND_PATHS[mission.biome]),
    actors: [], projectiles: [], markers: [], drawHands(){}, health: 100, maxHealth: 100, mode, maskOn: false,
    aim: {x: el.width * .5, y: camera.horizon}};
  await Promise.all(assets.values());
  const count = huntMarginSitesV1(frame).filter(site => site.trim).length;
  if (relief.habitat && !count) throw Error("No authored relief " + id);
  const render = data => {drawHuntFirstPersonV1(ctx, data); return shot(el);};
  const pixels = render(frame);
  if (render({...frame, seconds: 20}) !== pixels) throw Error("moving banks " + id);
  if (render({...frame, camera: {...camera, x: x + 64}}) === pixels) throw Error("no motion " + id);
  return {pixels, world: level?.id ?? id, x, mode, habitat: relief.habitat ?? "basalt", sites: count};
};
const places = {
  grotte: ["cave", caves.places[1], islesUndergroundCavesTileV1],
  lave: ["lava", caves.places[0], islesUndergroundCavesTileV1],
  metro: ["metro", metro.places[0], islesUndergroundMetroTileV1],
  interieur: ["interior", interiors.places[1], islesUndergroundInteriorsTileV1],
};
window.place = async name => {
  const [kind, spot, tile] = places[name], seed = 1234;
  const sample = (u, v) => tile(spot, u, v, seed) ?? ISLES_UNDERGROUND_ROCK_V1;
  const [sx, sz] = spot.spawn;
  const exit = {x: (sx + .5) * 2, z: (sz + .5) * 2};
  const floor = sample(sx, sz).height;
  if (floor >= 40) throw Error(name + " starts in rock");
  const map = {id: spot.id, name, width: spot.size[0], depth: spot.size[1], tileMeters: 2, kinds: [], heights: new Float32Array(), markers: {}, sample};
  const tuning = {pitchDegrees: 35, distance: 100, cutawayRadius: 2, cutawayMinDepth: 1, cutawayFeetMargin: .1};
  const el = canvas(), scene = createIslesSceneV1(el, map, tuning, {streamRadius: 1, undergroundStartTz: 0});
  try {
    scene.resize(innerWidth, innerHeight, 1);
    // Pick a short, level, unobstructed approach along the real entrance tunnel.
    let dx = 0, dz = 0, steps = 0;
    for (const [a, b] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      for (let i = 1; i <= 3; i++) {
        const cell = sample(sx + a * i, sz + b * i);
        if (Math.abs(cell.height - floor) > .25 || cell.kind === "lava") break;
        if (i > steps) {dx = a; dz = b; steps = i;}
      }
    }
    const distance = Math.min(steps * 2, 4.65);
    const feet = {x: exit.x + dx * distance, y: floor, z: exit.z + dz * distance};
    const yaw = Math.atan2(-dx, -dz);
    const state = {target: feet, feet, yaw, zoomHalfHeight: 12, entities: [], vision: "normal", thermal: false, seconds: 10,
      underground: {kind, floor, exit}, firstPerson: {yaw, pitch: steps ? .1 : .72, fovDegrees: 74}};
    const gl = el.getContext("webgl2");
    const render = data => {
      scene.render(data);
      const rgba = new Uint8Array(el.width * el.height * 4);
      gl.readPixels(0, 0, el.width, el.height, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
      return rgba;
    };
    // Read linear frame differences before the lossy WebP compression.
    const delta = (a,b) => {
      let sum = 0;
      for(let i=0;i<a.length;i+=4) for(let j=0;j<3;j++) sum += Math.abs(a[i+j]-b[i+j]);
      return sum * 4 / (a.length * 3);
    };
    scene.render(state); await new Promise(done => setTimeout(done, 350));
    for(let i=0;i<3;i++) scene.render(state);
    const original = render(state);
    const calls = scene.stats().drawCalls;
    const unlit = render({...state, underground: {kind, floor}});
    if (scene.stats().drawCalls !== calls) throw Error("extra draw calls");
    const restored = render(state);
    const change = delta(restored, unlit), drift = delta(restored, original);
    if (drift > .35 || change < drift * 5 + .05) throw Error("unstable or invisible exit " + name + " " + drift + "/" + change);
    return {pixels:shot(el), world: spot.id, exit, feet, calls, meanChannelDelta: {change,drift}};
  } finally {scene.dispose();}
};
`;
const bundle = await build({stdin: {contents: stage, resolveDir: root}, bundle: true, write: false, platform: "browser", logLevel: "silent", define: {"process.env": "{}", "process.env.NODE_ENV": JSON.stringify("production")}});
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader"]});
try {
  const page = await browser.newPage({viewport: {width: 960, height: 540}});
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => {if (m.type() === "error") errors.push(m.text());});
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.pathname === "/") return route.fulfill({contentType: "text/html", body: "<!doctype html><meta charset=utf-8>"});
    assert.equal(url.origin, "http://terrain.test");
    assert.ok(url.pathname.startsWith("/game/"), url.pathname);
    const source = resolve(root, "public", "." + url.pathname);
    return route.fulfill({body: await readFile(source), contentType: source.endsWith(".webp") ? "image/webp" : "image/png"});
  });
  await page.goto("http://terrain.test/");
  await page.addScriptTag({content: bundle.outputFiles[0].text});
  const results = [];
  const save = async (name, {pixels, ...result}) => {
    const data = Buffer.from(pixels.split(",")[1], "base64");
    assert.ok(data.length > 5000 && pixels.startsWith("data:image/webp"));
    await writeFile(resolve(dir, name + ".webp"), data);
    results.push({file: name + ".webp", sha256: createHash("sha256").update(data).digest("hex"), ...result});
    console.log(name, result);
  };
  for (const [name, ...args] of [["galerie", "AME-P-M05", 140, "mobile"], ["forge", "AME-P-M08", 144, "mobile"],
    ["canopee", "jungle-vey", 200, "fixed"], ["descente", "queen", 170, "fixed"], ["cinder", "volcano-bad-blood", 190, "mobile"]]) {
    await save(name, await page.evaluate(params => window.hunt(...params), args));
  }
  for (const name of ["grotte", "lave", "metro", "interieur"]) await save(name, await page.evaluate(id => window.place(id), name));
  assert.deepEqual(errors, []);
  await writeFile(resolve(dir, "report.json"), JSON.stringify({chromium: browser.version(), width: 960, height: 540,
    scope: "Décors seuls, sans acteurs, mains ni marqueurs. Caméra positionnée pour le contrôle.", results}, null, 2) + "\n");
} finally {await browser.close();}
