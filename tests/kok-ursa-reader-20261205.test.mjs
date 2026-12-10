import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Script } from "node:vm";
import { adaptFilmVisuals, FILM_READER_PORTRAITS, FILM_STATIC_PORTRAITS_20261204 } from "../scripts/lib/archive-film-visuals-20261204.mjs";
import { KOK_URSA_READER_PORTRAIT_20261205 as portrait } from "../scripts/lib/kok-ursa-profile-20261205.mjs";
import { buildArchiveDlcFiles } from "../scripts/prepare-archive-dlc-runtime.mjs";

const digest = value => createHash("sha256").update(value).digest("hex");
const root = new URL("../", import.meta.url);
const read = file => readFile(new URL(file, root));
const json = async file => JSON.parse(await read(file));
const kok = async () => (await json("app/game/data/archiveDlcCatalogue.json")).find(pack => pack.id === "killer-of-killers");

test("Ursa uses the already integrated native candidate and exactly its two existing references", async () => {
  const manifest = await json("app/game/data/kokUrsaPortraitRecovery20261205.json"), source = manifest.assets[0];
  for (const key of ["src", "width", "height", "sha256", "sourceStatus", "provenancePath"]) assert.equal(portrait[key], source[key], key);
  assert.equal(portrait.provenanceCommit, "c452d231de2a7b9f6fc230d3723c43e55bad164e");
  assert.equal(digest(await read("public" + portrait.src)), portrait.sha256);
  assert.equal(digest(await read(source.sourcePath)), portrait.sha256);
  assert.deepEqual(portrait.sourceReferences.map(item => item.src), source.sourceReferences.map(item => item.src));
  for (const [index, reference] of portrait.sourceReferences.entries()) {
    for (const key of ["sha256", "width", "height"]) assert.equal(reference[key], source.sourceReferences[index][key], key);
    assert.equal(digest(await read("public" + reference.src)), reference.sha256);
  }
  assert.equal(source.humanArtValidated, false); assert.equal(source.canonCertified, false);
  assert.equal(source.fullBody, false); assert.equal(source.animationReady, false); assert.equal(source.gameplayIntegrated, false);
  assert.match(portrait.label, /candidat/); assert.match(portrait.description, /validation artistique humaine ouvertes/);
});

test("Oni and Warlord keep the exact historical descriptors, pixels and provenance fallback", async () => {
  assert.deepEqual(FILM_STATIC_PORTRAITS_20261204.map(item => item.id), ["city-hunter", "oni", "warlord"]);
  assert.deepEqual(FILM_READER_PORTRAITS.slice(0, 3), FILM_STATIC_PORTRAITS_20261204);
  const expected = {
    oni: ["/game/sprites/v5/film-plates/kok-oni.png", "968d395dbb32031759e656a2cef99e159bea67086100244a3da0772079bacb55", 923, 1532],
    warlord: ["/game/sprites/v5/film-plates/kok-warlord.png", "5c9c973184e52fe425c5548ab1e93a0d83a685ba19440449bb3da2b519d92e8d", 1102, 1219],
  };
  for (const id of Object.keys(expected)) {
    const item = FILM_STATIC_PORTRAITS_20261204.find(item => item.id === id);
    assert.deepEqual([item.src, item.sha256, item.width, item.height], expected[id]);
    assert.equal(digest(await read("public" + item.src)), item.sha256);
    assert.equal(item.provenancePath, "public/game/sprites/v5/film-plates/manifest.json");
    assert.equal(item.provenanceCommit, undefined);
  }
  assert.deepEqual(FILM_READER_PORTRAITS.filter(item => item.packId === "killer-of-killers").map(item => item.id), ["oni", "warlord", "ursa"]);
});

test("the prepared KOK reader preserves every native animation and the delivered source script", async () => {
  const pack = await kok(), originalPath = pack.sourceRoot + "/src/game-v050.js", original = await read(originalPath);
  const before = digest(original), files = await buildArchiveDlcFiles(pack);
  const source = original.toString("utf8"), adapted = adaptFilmVisuals(source, pack.id);
  assert.ok(adapted.startsWith(source)); new Script(adapted);
  const animations = [...files].filter(([name]) => name.startsWith("assets/animations/") && name.endsWith(".png"));
  assert.ok(animations.length >= 49);
  for (const [name, bytes] of animations) assert.equal(digest(bytes), digest(await read(pack.sourceRoot + "/" + name)), name);
  assert.equal(digest(files.get("assets/sprites/ursa.png")), digest(await read(pack.sourceRoot + "/assets/sprites/ursa.png")));
  assert.equal(digest(await read(originalPath)), before);
  assert.ok(String(files.get("src/game-v050.js")).includes(portrait.src));
  assert.equal([...files.keys()].some(path => path.includes("ursa-portrait-three-quarter-candidate")), false, "Reuse the public source; do not make a new copy");
});

test("the Ursa adapter is scoped to the authored KOK profile contract and fails on a changed contract", async () => {
  const pack = await kok(), source = (await read(pack.sourceRoot + "/src/game-v050.js")).toString("utf8");
  assert.equal(adaptFilmVisuals(source, "jim-hopper"), source);
  assert.throws(() => adaptFilmVisuals(source.replace("function renderIntel()", "function replacedIntel()"), pack.id), /Killer of Killers visual source changed/);
  assert.throws(() => adaptFilmVisuals(source.replace("function actorSlug()", "function replacedActorSlug()"), pack.id), /Killer of Killers visual source changed/);
  assert.equal(adaptFilmVisuals("const unrelated = true;", pack.id), "const unrelated = true;");
});
