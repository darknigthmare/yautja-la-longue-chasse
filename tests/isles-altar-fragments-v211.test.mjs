import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {build} from "esbuild";

const code = await build({stdin: {contents: `
  export * from "./app/game/isles/islesAltarFragmentsV211";
  export * from "./app/game/isles/islesArchipelagoGenV1";
  export * from "./app/game/isles/islesMapV1";
  export * from "./app/game/isles/islesSaveV1";
`, resolveDir: process.cwd()}, platform: "node", bundle: true, format: "esm", write: false});
const game = await import("data:text/javascript;base64," + Buffer.from(code.outputFiles[0].text).toString("base64"));
const readData = async name => JSON.parse(await readFile("app/game/data/" + name + ".json", "utf8"));

test("the fifty numbered engravings have distinct inscriptions and illustrated WebPs", async () => {
  const {altarFragments: fragments} = game;
  assert.deepEqual(fragments.map(f => f.id), Array.from({length: 50}, (_, i) => "F" + String(i + 1).padStart(2, "0")));
  assert.equal(new Set(fragments.map(f => f.text)).size, 50);
  assert.equal(new Set(fragments.map(f => f.title)).size, 50);
  const verdant = await readData("islesFreeHuntV1");
  assert.deepEqual(fragments.slice(0, 5).map(({id, text}) => ({id, text})), verdant.fragments);
  const art = new Set();
  for (const f of fragments) {
    const image = await readFile("public" + game.altarFragmentArt(f.id));
    assert.equal(image.toString("ascii", 8, 12), "WEBP");
    art.add(createHash("sha256").update(image).digest("hex"));
  }
  assert.equal(art.size, 50);
});

test("every fragment stands on accessible ground in its assigned island and zone", async () => {
  const world = game.createArchipelagoWorldV1(await readData("islesArchipelagoV1"), 900, await readData("islesLivingWorldV1"));
  for (const f of game.altarFragments) {
    const place = world.placeAt(f.x, f.z);
    assert.equal(place?.island, f.island, f.id);
    if (place.zone) assert.equal(place.zone.split(" ")[0], f.zone, f.id);
    const [tx, tz] = game.tileAtV1(world.map, f.x, f.z);
    assert.ok(game.isWalkableV1(world.map, tx, tz), f.id);
    assert.equal(game.isWetV1(world.tileAt(tx, tz).kind), false, f.id);
    assert.deepEqual(game.nearbyAltarFragments([], f, 4).map(candidate => candidate.id), [f.id]);
  }
});

test("the same pickup in either Verdant cannot duplicate a codex entry or advance the counter twice", () => {
  const profile = game.migrateIslesProfileV1({fragments: ["F01", "unknown"]});
  for (const fragment of game.altarFragments) {
    assert.equal(game.recordAltarFragment(profile, fragment), fragment.id !== "F01");
    assert.equal(game.recordAltarFragment(profile, fragment), false);
    assert.deepEqual(game.nearbyAltarFragments(profile.fragments, fragment, 4), []);
  }
  const reloaded = game.migrateIslesProfileV1(JSON.parse(JSON.stringify(profile)));
  assert.equal(game.recoveredAltarCount(reloaded.fragments), 50);
  assert.equal(reloaded.codex.length, 50);
  assert.deepEqual(reloaded.codex, profile.codex);
});
