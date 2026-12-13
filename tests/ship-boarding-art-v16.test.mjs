import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const built = await build({ stdin: { contents: `
  export * from './app/game/shipBoardingArtV16';
  export * from './app/game/systems/shipBoardingV1';
  export * from './app/game/systems/shipBoardingResolutionV2';
  export * from './app/game/systems/shipBoardingReturnPhysicsV7';
`, resolveDir: root }, bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const r = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
const ship = r.createShipBoardingV1({ direction: "attack", shipClassId: "barge-ecorcheuse", seed: 19, approach: "stealth" });
const actor = () => ({ ...ship.captivesV10[0], x: 220, y: 530, grounded: true, status: "freed" });
const scene = (person = actor()) => ({ world: ship.level.world, elapsed: 0, cameraX: 0,
  player: { x: 400, y: 504, width: 64, height: 120, facing: 1 }, insertion: { origin: { x: 210 } },
  boardingCaptivesV10: [person] });
const imageBank = () => Object.fromEntries(r.BOARDING_ART_SPRITES_V16.map(sprite => [sprite.runtimeUrl,
  { naturalWidth: sprite.width, naturalHeight: sprite.height, src: sprite.runtimeUrl }]));
function contextRecorder() {
  const calls = [];
  const context = new Proxy({}, { get: (target, key) => key in target ? target[key]
    : (...args) => { calls.push([key, ...args]); }, set: (target, key, value) => { target[key] = value; return true; } });
  return { context, calls };
}
function passengerScene(status, person = actor()) {
  const value = scene(person);
  value.boardingReturnV13 = { escape: { captivesV10: [{ id: person.id, status }] } };
  return value;
}

test("V16 the delivered raster catalogue has real visible alpha, uncut edges and measured bounds", async () => {
  const catalogue = JSON.parse(await readFile(new URL("../app/game/data/shipBoardingArtV16.json", import.meta.url), "utf8"));
  assert.equal(catalogue.origin, "project-original");
  assert.equal(catalogue.artisticApproval, "pending-human-review");
  assert.deepEqual(catalogue.assets.map(item => item.id).sort(), ["airlock-frame", "airlock-leaf", "captive-idle",
    "captive-restrained", "captive-walk-01", "captive-walk-02", "captive-walk-03", "captive-walk-04",
    "captive-climb-01", "captive-climb-02", "captive-downed", "captive-carried", "reactor-console", "pressure-valve"].sort(),
  "every authored pose and mechanism must actually be delivered");
  assert.equal(new Set(catalogue.assets.map(item => item.id)).size, catalogue.assets.length);
  assert.equal(new Set(catalogue.assets.map(item => item.runtimeUrl)).size, catalogue.assets.length);
  for (const asset of catalogue.assets) {
    assert.match(asset.runtimeUrl, /^\/game\/[\w/.-]+\.(png|webp)$/);
    const bytes = await readFile(new URL("../public" + asset.runtimeUrl, import.meta.url));
    const metadata = await sharp(bytes).metadata();
    assert.deepEqual([metadata.width, metadata.height, metadata.hasAlpha], [asset.width, asset.height, true], asset.id);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let left = info.width, top = info.height, right = 0, bottom = 0, visible = 0, transparent = 0, border = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      const alpha = data[(y * info.width + x) * 4 + 3];
      if (alpha === 0) transparent++;
      if (alpha > (catalogue.alphaBoundsThreshold ?? 8)) {
        visible++; left = Math.min(left, x); top = Math.min(top, y);
        right = Math.max(right, x + 1); bottom = Math.max(bottom, y + 1);
        if (x === 0 || y === 0 || x === info.width - 1 || y === info.height - 1) border++;
      }
    }
    assert.ok(visible > 100 && transparent > 100, asset.id + " must be a visible cutout");
    assert.equal(border, 0, asset.id + " must not cut a body or mechanism at the canvas edge");
    assert.deepEqual([left, top, right, bottom], asset.alphaBounds, asset.id + " measured source rectangle");
    assert.ok(asset.pivot.length === 2 && asset.pivot.every(n => n >= 0 && n <= 1));
    assert.ok(asset.facing === 1 || asset.facing === -1);
  }
});

test("V16 actual status and motion select four walk phases without mutating a native actor", () => {
  const person = actor(), value = scene(person), before = JSON.stringify(value);
  assert.equal(r.boardingCaptivePoseV16(person, value).spriteId, "captive-idle");
  assert.equal(JSON.stringify(value), before);
  person.status = "restrained";
  assert.equal(r.boardingCaptivePoseV16(person, value).spriteId, "captive-restrained");
  person.status = "freed"; person.velocityX = 115;
  const frames = Array.from({ length: 4 }, (_, n) => r.boardingCaptivePoseV16(person, { ...value, elapsed: n / 8 }).spriteId);
  assert.deepEqual(frames, ["captive-walk-01", "captive-walk-02", "captive-walk-03", "captive-walk-04"]);
  assert.equal(r.boardingCaptivePoseV16(person, value, true).spriteId, "captive-idle");
  person.velocityX = -115;
  assert.equal(r.boardingCaptivePoseV16(person, value).facing, -1);
  assert.equal(r.boardingCaptivePoseV16({ ...person, id: "unknown-person" }, value), null);
});

test("V16 ladder poses follow the same native grip inference as navigation, not a nearby fall", () => {
  const ladder = ship.level.world.climbables.find(item => ["ladder", "chain"].includes(item.kind));
  assert.ok(ladder);
  const person = { ...actor(), x: ladder.x + ladder.width / 2 - 24,
    y: ladder.y + ladder.height / 2 - 94, grounded: false, velocityY: -r.BOARDING_RETURN_CLIMB_SPEED_V7.up };
  const value = scene(person);
  assert.equal(r.boardingCaptivePoseV16(person, value).spriteId, "captive-climb-01");
  const firstPose = r.boardingCaptivePoseV16(person, value);
  const firstSprite = r.BOARDING_ART_SPRITES_V16.find(item => item.id === firstPose.spriteId);
  assert.ok(Math.abs(firstPose.extent * firstSprite.bodyHeightReference /
    (firstSprite.alphaBounds[3] - firstSprite.alphaBounds[1]) - person.height) < 1e-8,
  "raising a hand above the head must not shrink the body");
  assert.equal(r.boardingCaptivePoseV16(person, { ...value, elapsed: 1 / 8 }).spriteId, "captive-climb-02");
  assert.equal(r.boardingCaptivePoseV16(person, { ...value, elapsed: 1 / 8 }, true).spriteId, "captive-climb-01");
  person.velocityY = 480;
  assert.equal(r.boardingCaptivePoseV16(person, value).spriteId, "captive-idle");
  person.velocityY = r.BOARDING_RETURN_CLIMB_SPEED_V7.down;
  assert.equal(r.boardingCaptivePoseV16(person, value).spriteId, "captive-climb-01");
  assert.equal(r.boardingCaptivePoseV16(person, { ...value, world: { ...value.world, climbables: [] } }).spriteId, "captive-idle");
});

test("V16 downed and carried poses preserve original hitboxes; actual embarkation removes the passenger", () => {
  const person = { ...actor(), status: "downed", health: 0 }, before = JSON.stringify(person);
  assert.equal(r.boardingCaptivePoseV16(person, scene(person)).spriteId, "captive-downed");
  const carrying = passengerScene("carried", person), pose = r.boardingCaptivePoseV16(person, carrying);
  assert.equal(pose.spriteId, "captive-carried");
  assert.equal(pose.carried, true);
  assert.equal(pose.x, carrying.player.x + carrying.player.width / 2);
  assert.equal(pose.y, carrying.player.y + carrying.player.height * .3);
  assert.equal(JSON.stringify(person), before);
  assert.equal(r.boardingCaptivePoseV16(person, passengerScene("embarked", person)), null);
});

test("V16 drawing crops measured alpha and preserves aspect, pivots, facing and Canvas state", () => {
  const person = actor(), value = scene(person), recorder = contextRecorder();
  const sprite = r.BOARDING_ART_SPRITES_V16.find(item => item.id === "captive-idle");
  r.drawBoardingCaptivesV16(recorder.context, value, imageBank(), "ground");
  const draws = recorder.calls.filter(call => call[0] === "drawImage");
  assert.equal(draws.length, 1);
  const [, image, left, top, sourceWidth, sourceHeight, x, y, width, height] = draws[0];
  assert.equal(image.src, sprite.runtimeUrl);
  assert.deepEqual([left, top, sourceWidth, sourceHeight], [sprite.alphaBounds[0], sprite.alphaBounds[1],
    sprite.alphaBounds[2] - sprite.alphaBounds[0], sprite.alphaBounds[3] - sprite.alphaBounds[1]]);
  assert.equal(height, person.height);
  assert.ok(Math.abs(width / height - sourceWidth / sourceHeight) < 1e-10);
  assert.deepEqual([x, y], [-width * sprite.pivot[0], -height * sprite.pivot[1]]);
  assert.equal(recorder.calls.filter(call => call[0] === "save").length,
    recorder.calls.filter(call => call[0] === "restore").length);
});

test("V16 failed or mismatched textures keep the actor visible, and carried art is drawn exactly once", () => {
  const person = actor(), value = scene(person), recorder = contextRecorder();
  r.drawBoardingCaptivesV16(recorder.context, value, {}, "ground");
  assert.equal(recorder.calls.filter(call => call[0] === "drawImage").length, 0);
  assert.equal(recorder.calls.filter(call => call[0] === "ellipse").length, 1);
  const bank = imageBank(), idle = r.BOARDING_ART_SPRITES_V16.find(item => item.id === "captive-idle");
  bank[idle.runtimeUrl].naturalWidth++;
  const mismatch = contextRecorder();
  r.drawBoardingCaptivesV16(mismatch.context, value, bank, "ground");
  assert.equal(mismatch.calls.filter(call => call[0] === "ellipse").length, 1);
  const carried = passengerScene("carried", person), both = contextRecorder();
  r.drawBoardingCaptivesV16(both.context, carried, imageBank(), "ground");
  r.drawBoardingCaptivesV16(both.context, carried, imageBank(), "carried");
  assert.equal(both.calls.filter(call => call[0] === "drawImage").length, 1);
  const carriedSprite = r.BOARDING_ART_SPRITES_V16.find(item => item.id === "captive-carried");
  const wrongCarried = imageBank(); wrongCarried[carriedSprite.runtimeUrl].naturalHeight++;
  for (const unavailable of [{}, wrongCarried]) {
    const foreground = contextRecorder();
    r.drawBoardingCaptivesV16(foreground.context, carried, unavailable, "ground");
    assert.equal(foreground.calls.length, 0, "a carried body must not disappear behind the hunter");
    r.drawBoardingCaptivesV16(foreground.context, carried, unavailable, "carried");
    assert.equal(foreground.calls.filter(call => call[0] === "ellipse").length, 1);
  }
  const embarked = contextRecorder();
  for (const pass of ["ground", "carried"]) r.drawBoardingCaptivesV16(embarked.context, passengerScene("embarked", person), imageBank(), pass);
  assert.equal(embarked.calls.length, 0);
});

test("V16 the captive prompt names the interaction shared by keyboard, gamepad and touch", () => {
  const recorder = contextRecorder();
  r.drawBoardingCaptivesV16(recorder.context, scene({ ...actor(), status: "restrained" }), imageBank(), "ground");
  assert.ok(recorder.calls.some(([method, label]) => method === "fillText" && label === "INTERAGIR POUR LIBÉRER"));
});

test("V16 console and valve art align with actual reducer approach points and survive disarm", () => {
  const decks = [{ kind: "airlock", startX: 0, width: 701 }, { kind: "engine-room", startX: 701, width: 903 },
    { kind: "exit-airlock", startX: 1604, width: 705 }].map(item => ({ ...item, label: item.kind }));
  const escape = r.prepareBoardingEscapeV2(decks, 19, "overload", "stealth");
  const value = scene(); value.world = { ...value.world, width: escape.distance };
  value.boardingReturnV13 = { escape };
  const initial = r.boardingMechanismsV16(value, decks);
  assert.equal(initial.find(item => item.kind === "reactor").x, escape.distance - (escape.armingAt - 24));
  assert.equal(initial.find(item => item.kind === "hatch").x, value.insertion.origin.x);
  assert.equal(initial.filter(item => item.kind === "valve").length, 0);
  escape.sabotageArmed = true;
  assert.equal(r.boardingMechanismsV16(value, decks).find(item => item.kind === "valve").label,
    "ISOLER · MAINTENIR « INTERAGIR »");
  for (const breach of escape.breaches) {
    assert.ok(r.boardingMechanismsV16(value, decks).some(item => item.kind === "valve" && item.x === escape.distance - breach.from + 24));
  }
  escape.sabotageArmed = false; escape.reactorDisarmedV5 = true; escape.armingAt = 0;
  assert.equal(r.boardingMechanismsV16(value, decks).find(item => item.kind === "reactor").x,
    initial.find(item => item.kind === "reactor").x);
  escape.hatchSealed = true;
  assert.equal(r.boardingMechanismsV16(value, decks)[0].seal, 1);
});

test("V16 a hull without the authored person loads no captive textures", () => {
  assert.ok(r.boardingArtRuntimeUrlsV16(false).every(url => !url.includes("captive-")));
  assert.deepEqual(r.boardingArtRuntimeUrlsV16(true), r.BOARDING_ART_SPRITES_V16.map(sprite => sprite.runtimeUrl));
});
