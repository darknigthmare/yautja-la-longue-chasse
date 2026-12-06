import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, readFile, writeFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createKokVisuals, createPredator2Visuals, FILM_STATIC_PORTRAITS_20261204 } from "../scripts/lib/archive-film-visuals-20261204.mjs";
import { buildArchiveDlcFiles } from "../scripts/prepare-archive-dlc-runtime.mjs";

const digest = value => createHash("sha256").update(value).digest("hex");
const fakeImage = src => ({ src, complete: true, naturalWidth: 512 });
function canvasRecorder() {
  const calls = [];
  const ctx = new Proxy({ globalAlpha: 1 }, { get(target, key) { return key in target ? target[key] : (...args) => calls.push({ method: key, args }); } });
  return { ctx, calls, draws: () => calls.filter(call => call.method === "drawImage") };
}
function predatorScene() {
  const canvas = canvasRecorder(), state = { mode: "play", campaign: "human", chapter: { player: "Mike Harrigan", route: ["subway_car_a"] }, roomIndex: 0,
    player: { x: 100, lane: 1, hp: 100, cloak: false }, enemies: [] };
  const wounds = [], weapon = { id: "benelli" };
  const visual = createPredator2Visuals({ state, ctx: canvas.ctx, canvas: { clientHeight: 600 }, laneY: lane => 200 + lane * 80,
    playerWeapon: () => weapon, getV03: () => ({ wounds }), makeImage: () => fakeImage("") });
  return { ...canvas, state, wounds, weapon, visual };
}
function kokScene() {
  const canvas = canvasRecorder(), state = { time: 0, reducedMotion: false, enemies: [], companions: [] };
  const actors = ["ursa", "kenji", "torres", "grendel", "oni", "cyborg", "warlord"], support = ["anders", "kiyoshi", "backbiter", "naru", "harrigan", "dutch"];
  const images = Object.fromEntries(actors.map(id => [id, fakeImage("assets/sprites/" + id + ".png")]));
  const animImages = Object.fromEntries(actors.flatMap(id => ["idle", "walk", "attack", "hurt", "ko"].map(animation => [`${id}_${animation}`, fakeImage(`assets/animations/${id}_${animation}.png`)])));
  const supportImages = Object.fromEntries(support.map(id => [id, fakeImage("assets/support/" + id + ".png")]));
  const assets = { support: Object.fromEntries(support.flatMap(id => ["idle", "walk", "attack", "hurt"].map(animation => [`${id}_${animation}`, `assets/support/${id}_${animation}.png`]))),
    backgrounds: { japan_garden: "assets/backgrounds/japan_garden.svg", kawakami_day: "assets/backgrounds/kawakami_day.svg", zoran_fortress: "assets/backgrounds/zoran_fortress.svg" } };
  const bgImages = {}, room = { mode: "ground" };
  const visual = createKokVisuals({ state, ctx: canvas.ctx, assets, images, animImages, supportImages, bgImages,
    imgLoad: (id, path, bucket) => bucket[id] = fakeImage(path), getRoom: () => room, makeImage: () => fakeImage("") });
  return { ...canvas, state, visual, room, bgImages };
}
const enemy = (name, more = {}) => ({ name, x: 400, y: 520, w: 64, h: 90, hp: 160, max: 160, attack: 0, stun: 0, boss: true, aiState: "patrol", ...more });

test("the three fixed portraits reuse the exact current sources and preserve their existing provenance", async () => {
  const portraits = FILM_STATIC_PORTRAITS_20261204;
  assert.deepEqual(portraits.map(portrait => portrait.id), ["city-hunter", "oni", "warlord"]);
  const neca = JSON.parse(await readFile("production/lost-assets-recovery-20261204/neca-original61-reconciliation.json", "utf8"));
  const plates = JSON.parse(await readFile("public/game/sprites/v5/film-plates/manifest.json", "utf8"));
  const manifest = JSON.parse(await readFile("production/lost-assets-recovery-20261204/campaign-films/portrait-reuse.json", "utf8"));
  assert.equal(manifest.counts.newGenerations, 0); assert.equal(manifest.counts.newImageFiles, 0);
  for (const portrait of portraits) {
    const bytes = await readFile("public" + portrait.src);
    assert.equal(bytes.subarray(1, 4).toString(), "PNG");
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [portrait.width, portrait.height]);
    assert.equal(digest(bytes), portrait.sha256, portrait.id);
    assert.equal(manifest.portraits.find(item => item.id === portrait.id).sha256, portrait.sha256);
    assert.equal(Object.hasOwn(portrait, "validated"), false); assert.equal(Object.hasOwn(portrait, "humanApproval"), false);
    if (portrait.id === "city-hunter") {
      const current = neca.records.find(item => item.id === "city_hunter").currentSelection;
      assert.equal(portrait.src, current.src); assert.equal(portrait.sha256, current.sha256);
      assert.match(portrait.label, /NECA/); assert.match(portrait.referenceUrl, /^https:\/\/necaonline\.com\//);
    } else {
      const entry = plates.entries.find(item => item.id === "kok-" + portrait.id);
      assert.equal(portrait.src, entry.runtimeUrl); assert.equal(portrait.sha256, entry.metadata.sha256);
    }
  }
});

test("prepared readers receive only their own fixed portraits while every KOK animation retains its native bytes", async () => {
  const catalogue = JSON.parse(await readFile("app/game/data/archiveDlcCatalogue.json", "utf8"));
  for (const id of ["predator-2-1990", "killer-of-killers"]) {
    const pack = catalogue.find(pack => pack.id === id), files = await buildArchiveDlcFiles(pack);
    const scripts = [...files].filter(([name]) => name.endsWith(".js")).map(([, bytes]) => String(bytes)).join("\n");
    for (const portrait of FILM_STATIC_PORTRAITS_20261204) {
      assert.equal(scripts.includes(portrait.src), portrait.packId === id, `${id}: ${portrait.id}`);
      assert.equal(files.has(portrait.src.slice(1)), false, "Do not make another copy of an existing portrait");
    }
    if (id === "killer-of-killers") {
      const strips = [...files].filter(([name]) => name.startsWith("assets/animations/") && name.endsWith(".png"));
      assert.ok(strips.length >= 49);
      for (const [name, bytes] of strips) assert.equal(digest(bytes), digest(await readFile(pack.sourceRoot + "/" + name)), name);
    }
  }
});

test("Predator 2 restores all 28 omitted images byte-for-byte, overlays no old engine and retains all 18 V0.3 props", async () => {
  const provenance = JSON.parse(await readFile("dlc/predator-2-1990/recovered-art-v0.2.0/provenance.json", "utf8"));
  const packs = JSON.parse(await readFile("app/game/data/archiveDlcCatalogue.json", "utf8"));
  const pack = packs.find(pack => pack.id === "predator-2-1990"), original = await readFile(pack.sourceRoot + "/" + pack.entry);
  const files = await buildArchiveDlcFiles(pack);
  assert.equal(provenance.files.length, 28); assert.equal(pack.version, "0.3.0");
  for (const item of provenance.files) {
    const bytes = await readFile(item.path), runtimePath = item.archiveMember.replace("PREDATOR_2_DLC_V0_2/", "");
    assert.equal(digest(bytes), item.sha256, item.id); assert.equal(digest(files.get(runtimePath)), item.sha256, item.id);
  }
  assert.equal([...files.keys()].filter(name => name.startsWith("assets/environment/")).length, 18);
  assert.equal([...files.keys()].filter(name => name.endsWith(".html")).join(), "index.html");
  assert.equal(digest(await readFile(pack.sourceRoot + "/" + pack.entry)), digest(original));
});

test("image overlays cannot replace current art, introduce scripts, or follow a symlink", async () => {
  const root = await mkdtemp(join(tmpdir(), "film-art-overlay-"));
  try {
    await mkdir(join(root, "current/assets"), { recursive: true }); await mkdir(join(root, "recovered/assets"), { recursive: true });
    await writeFile(join(root, "current/index.html"), '<html><head></head><body><canvas></canvas></body></html>');
    await writeFile(join(root, "current/assets/actor.svg"), "current"); await writeFile(join(root, "recovered/assets/actor.svg"), "old");
    const pack = { id: "test", version: "3", sourceRoot: "current", entry: "index.html", include: ["assets"], assetOverlays: [{ sourceRoot: "recovered", include: ["assets"] }] };
    await assert.rejects(() => buildArchiveDlcFiles(pack, root), /cannot replace/);
    await rm(join(root, "recovered/assets/actor.svg")); await writeFile(join(root, "recovered/assets/engine.js"), "throw Error('must never run')");
    await assert.rejects(() => buildArchiveDlcFiles(pack, root), /only images/);
    await rm(join(root, "recovered/assets/engine.js")); await symlink(join(root, "current/assets/actor.svg"), join(root, "recovered/assets/link.svg"));
    await assert.rejects(() => buildArchiveDlcFiles(pack, root), /symlink/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("KOK recovers only the 56 selected sources and leaves newer creature, event and UI art authoritative", async () => {
  const provenance = JSON.parse(await readFile("dlc/killer-of-killers/recovered-art-through-v0.4.0/provenance.json", "utf8"));
  const packs = JSON.parse(await readFile("app/game/data/archiveDlcCatalogue.json", "utf8")), pack = packs.find(pack => pack.id === "killer-of-killers");
  const files = await buildArchiveDlcFiles(pack);
  assert.equal(provenance.files.length, 56); assert.equal(new Set(provenance.files.map(item => item.id)).size, 28);
  assert.equal(provenance.semanticReview.excludedFiles, 83);
  for (const item of provenance.files) {
    assert.equal(digest(await readFile(item.path)), item.sha256, item.id);
    assert.equal(digest(files.get(item.runtimePath)), item.sha256, item.id);
  }
  for (const old of ["assets/props-v020/back_biter.png", "assets/props-v020/carrier_deck.svg", "assets/sprites-v020/oni_chainwhip.svg", "assets/ui-v040/chapter_h01.png"]) assert.equal(files.has(old), false, old);
  for (const current of ["assets/support/backbiter.png", "assets/events/chain_whip.png", "assets/backgrounds/uss_ranger.svg", "assets/ui-v050/records.svg"]) {
    assert.equal(digest(files.get(current)), digest(await readFile(pack.sourceRoot + "/" + current)), current);
  }
});

test("Predator 2 shows recovered equipment as inventory cards without changing actors or simulation", () => {
  const scene = predatorScene(), before = JSON.stringify(scene.state);
  scene.visual.drawEquipment(1200, 600);
  assert.deepEqual(scene.draws().map(call => call.args[0].src), ["assets/props/harrigan-shotgun.svg"]);
  assert.equal(JSON.stringify(scene.state), before);
  assert.equal(scene.visual.drawActor, undefined); assert.equal(scene.visual.drawBackground, undefined);
  scene.weapon.id = "desert_eagle"; const count = scene.draws().length; scene.visual.drawEquipment(1200, 600);
  assert.equal(scene.draws().length, count, "Never substitute an unrelated weapon card");
  scene.weapon.id = "benelli"; scene.state.mode = "menu"; scene.visual.drawEquipment(1200, 600); assert.equal(scene.draws().length, count);
});

test("KOK draws only named enemies with existing art, retaining generic enemies and one shared canonical opponent", () => {
  const scene = kokScene();
  scene.state.enemies = [enemy("Grendel"), enemy("Back Biter"), enemy("Kenji + Kiyoshi", { protected: true }), enemy("samurai guard", { boss: false })];
  const before = JSON.stringify(scene.state); scene.visual.drawEnemies();
  assert.deepEqual(scene.draws().map(call => call.args[0].src), ["assets/animations/grendel_idle.png", "assets/support/backbiter_idle.png", "assets/animations/kenji_idle.png", "assets/support/kiyoshi_idle.png"]);
  assert.equal(JSON.stringify(scene.state), before, "Rendering never adds a second combat actor or changes health/protected state");
  assert.deepEqual(scene.visual.enemySlugs("samurai guard"), []);
  assert.ok(scene.calls.some(call => call.method === "fillRect" && call.args.join() === "400,430,64,90"), "Unknown combatants retain their existing drawing");
});

test("KOK uses native six-frame and four-frame bounds, action states, and reduced-motion stills", () => {
  const scene = kokScene(), actor = enemy("Grendel");
  scene.state.enemies = [actor]; scene.state.time = 35; scene.visual.drawEnemies();
  assert.deepEqual(scene.draws().at(-1).args.slice(1, 5), [960, 0, 192, 192]);
  actor.x += 8; scene.state.time++; scene.visual.drawEnemies();
  assert.match(scene.draws().at(-1).args[0].src, /grendel_walk/);
  actor.stun = 3; scene.state.time++; scene.visual.drawEnemies(); assert.match(scene.draws().at(-1).args[0].src, /grendel_hurt/);
  actor.stun = 0; actor.attack = 36; scene.state.time++; scene.visual.drawEnemies(); assert.match(scene.draws().at(-1).args[0].src, /grendel_attack/);
  scene.state.companions = [{ slug: "anders", x: 90, y: 520, hp: 80, max: 80, attack: 0 }]; scene.state.time = 21; scene.visual.drawCompanions();
  assert.deepEqual(scene.draws().at(-1).args.slice(1, 5), [384, 0, 128, 128]);
  scene.state.reducedMotion = true; scene.visual.drawCompanions(); assert.equal(scene.draws().at(-1).args[1], 0);
  scene.state.companions[0].flight = true; const count = scene.draws().length; scene.visual.drawCompanions(); assert.equal(scene.draws().length, count);
});

test("KOK uses still portraits in cryostasis and resolves the actual delivered room backgrounds", () => {
  const scene = kokScene(); scene.visual.drawCryo(1200, 700);
  assert.deepEqual(scene.draws().map(call => call.args[0].src), ["assets/support/naru.png", "assets/support/harrigan.png", "assets/support/dutch.png"]);
  assert.equal(Object.keys(scene.bgImages).length, 3);
  const old = () => "old-background";
  for (const [theme, expected] of [["snow_tower", "zoran_fortress"], ["japan_garden", "japan_garden"], ["japan_dawn", "kawakami_day"], ["yautja_cryo", "cryo_vault"], ["flight_atlantic", "old-background"]]) assert.equal(scene.visual.background(theme, old), expected);
});

test("the Back Biter's delivered side view faces its actual opponent on either side", () => {
  const scene = kokScene(); scene.state.enemies = [enemy("Back Biter")]; scene.state.player = { x: 100 };
  scene.visual.drawEnemies(); assert.ok(scene.calls.some(call => call.method === "scale" && call.args[0] === -1));
  scene.calls.length = 0; scene.state.player.x = 600; scene.visual.drawEnemies();
  assert.equal(scene.calls.some(call => call.method === "scale" && call.args[0] === -1), false);
});
