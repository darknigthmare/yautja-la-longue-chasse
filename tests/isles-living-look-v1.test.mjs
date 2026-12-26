// Looks of the animals and the people of the archipelago (app/game/isles/islesLivingLookV1.ts).
// Design: docs/ISLES_FAUNE_HUMAINS_DIVERSITE_20261212.md.
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {build} from "esbuild";

const root = new URL("../", import.meta.url);
const json = async file => JSON.parse(await readFile(new URL(file, root), "utf8"));
const looks = await json("app/game/data/islesLivingLookV1.json"), living = await json("app/game/data/islesLivingWorldV1.json");
const models = await json("app/game/data/islesModelsV1.json");
const bundle = await build({absWorkingDir: new URL(".", root).pathname, entryPoints: ["app/game/isles/islesLivingLookV1.ts"], bundle: true, write: false,
  platform: "node", format: "cjs", logLevel: "silent"});
const mod = {exports: {}};
new Function("module", "exports", "require", bundle.outputFiles[0].text)(mod, mod.exports, createRequire(import.meta.url));
const {islesAnimalLookV1, islesPersonLookV1, islesLookHashV1, createIslesLookCacheV1} = mod.exports;

const HEX = /^#[0-9a-f]{6}$/, SHAPES = ["bird", "serpent", "seal", "flat", "small", "horse", "cattle", "quadruped", "lizard", "primate", "turtle", "crab", "ray"];
const ids = Array.from({length: 240}, (_, i) => "p" + i + ":" + (i * 7919 % 97));

test("the hash is stable, inside 0–1 and spread over its range", () => {
  assert.equal(islesLookHashV1("person-12", 3), islesLookHashV1("person-12", 3));
  assert.notEqual(islesLookHashV1("person-12", 3), islesLookHashV1("person-12", 4));
  const values = ids.map(id => islesLookHashV1(id, 1));
  assert.ok(values.every(v => v >= 0 && v < 1));
  for (let bucket = 0; bucket < 4; bucket++) assert.ok(values.filter(v => Math.floor(v * 4) === bucket).length > ids.length / 8, "bucket " + bucket);
});

test("every species of the living world has a look, and the data names no unknown species", () => {
  const species = Object.keys(living.species), known = Object.keys(looks.animals.species);
  assert.deepEqual(species.filter(id => !known.includes(id)), []);
  assert.deepEqual(known.filter(id => !species.includes(id)), []);
});

test("a species is drawn by a loaded model or by a silhouette, never by the boar volume of another animal", () => {
  for (const [id, spec] of Object.entries(looks.animals.species)) {
    const look = islesAnimalLookV1(id, id + "-1", looks);
    if (spec.shape) {
      assert.ok(SHAPES.includes(look.shape.kind), id); assert.ok(look.shape.length > 0, id); assert.match(look.shape.color, HEX, id);
    } else {
      const model = living.speciesModels.models[id];
      assert.ok(model && models.models[model], id + " has a runtime model");
      if (look.tint) assert.match(look.tint, HEX, id);
    }
    assert.ok(look.scale > 0.3 && look.scale < 1.7, id);
  }
});

test("species that borrow the same model are told apart by coat or size", () => {
  const byModel = new Map();
  for (const [id, model] of Object.entries(living.speciesModels.models)) {
    const spec = looks.animals.species[id];
    if (spec.shape) continue;
    byModel.set(model, [...(byModel.get(model) ?? []), [id, (spec.tint ?? (spec.tints ?? []).join("+")) + "@" + (spec.scale ?? 1)]]);
  }
  for (const [model, list] of byModel) assert.equal(new Set(list.map(([, key]) => key)).size, list.length, model + ": " + JSON.stringify(list));
});

test("animals of one species differ a little in size, within the declared spread", () => {
  const scales = ids.map(id => islesAnimalLookV1("loup", id, looks).scale), spread = looks.animals.vary;
  assert.ok(Math.min(...scales) >= 1 - spread - 1e-9 && Math.max(...scales) <= 1 + spread + 1e-9);
  assert.ok(Math.max(...scales) - Math.min(...scales) > spread);
  assert.deepEqual(islesAnimalLookV1("loup", "a", looks), islesAnimalLookV1("loup", "a", looks));
  assert.ok(new Set(ids.map(id => islesAnimalLookV1("chien-errant", id, looks).tint)).size > 2, "several coats in a pack");
});

test("every type of person has clothes, and the data names no unknown type", () => {
  const types = Object.keys(living.people.types).filter(type => type !== "chien"), known = Object.keys(looks.people.types);
  assert.deepEqual(types.filter(id => !known.includes(id)), []);
  assert.deepEqual(known.filter(id => !types.includes(id)), []);
  for (const type of types) for (const id of ids.slice(0, 20)) {
    const look = islesPersonLookV1(type, id, living.people.types[type].armed, looks);
    for (const field of ["coat", "legs", "skin", "hair"]) assert.match(look[field], HEX, type + " " + field);
    if (look.hat) assert.match(look.hat, HEX);
    // A Yautja (the Bad Blood) stands taller than any human.
    // A child (types marked `child`) stands lower than any adult.
    assert.ok(look.scale >= (living.people.types[type].child ? 0.5 : 0.8) && look.scale <= (look.hunter ? 1.25 : 1.1) && look.build >= 0.85 && look.build <= 1.2, type);
    assert.equal(!!look.hunter, type === "bad-blood", type);
  }
});

test("a crowd is varied: skins, sizes and clothes differ between citizens, and a uniform stays a uniform", () => {
  const crowd = ids.map(id => islesPersonLookV1("citadin", id, false, looks));
  assert.ok(new Set(crowd.map(p => p.coat)).size >= 6); assert.equal(new Set(crowd.map(p => p.skin)).size, looks.people.skins.length);
  assert.ok(Math.max(...crowd.map(p => p.scale)) - Math.min(...crowd.map(p => p.scale)) > 0.12);
  const police = ids.map(id => islesPersonLookV1("policier", id, true, looks));
  assert.equal(new Set(police.map(p => p.coat)).size, 1); assert.ok(police.every(p => p.hat));
  assert.ok(new Set(police.map(p => p.skin)).size > 3, "a uniform does not make the same person");
  const teens = ids.map(id => islesPersonLookV1("lyceen", id, false, looks).scale);
  assert.ok(Math.max(...teens) < 0.95, "pupils are smaller than adults");
});

test("unknown ids fall back without throwing, and the cache returns the same look", () => {
  assert.deepEqual(Object.keys(islesAnimalLookV1("espece-inconnue", "x", looks)), ["scale", "vary"]);
  assert.match(islesPersonLookV1("type-inconnu", "x", true, looks).coat, HEX);
  const cache = createIslesLookCacheV1(looks, 4);
  const first = cache.person("citadin", "a", false);
  assert.equal(cache.person("citadin", "a", false), first);
  for (const id of ["b", "c", "d", "e", "f"]) cache.person("citadin", id, false);
  assert.deepEqual(cache.person("citadin", "a", false), first, "a look rebuilt after the cache emptied is identical");
  assert.deepEqual(cache.animal("perroquet", "z"), islesAnimalLookV1("perroquet", "z", looks));
});
