import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Script, createContext } from "node:vm";
import test from "node:test";
import {
  FILM_STATIC_PORTRAITS_20261204, FILM_STATIC_CANDIDATES_20261205, FILM_READER_PORTRAITS,
  adaptFilmVisuals, appendFilmStaticPortraits,
} from "../scripts/lib/archive-film-visuals-20261204.mjs";
import { KOK_URSA_READER_PORTRAIT_20261205 } from "../scripts/lib/kok-ursa-profile-20261205.mjs";
import { PREDATOR2_HARRIGAN_READER_PORTRAIT_20261205 } from "../scripts/lib/predator2-harrigan-portrait-20261205.mjs";
import { buildArchiveDlcFiles } from "../scripts/prepare-archive-dlc-runtime.mjs";

const digest = value => createHash("sha256").update(value).digest("hex");
const readJson = async path => JSON.parse(await readFile(path, "utf8"));
const sources = [
  {
    id: "fugitive-candidate-20261205", packId: "the-predator-2018",
    manifest: "app/game/data/predator2018SourceRecovery20261205.json",
    commit: "d26f5cfdf66f7c7846e42fbeb671b3dfc3990d37",
    sha256: "7ab87692785b9df2360ab13fdd2e6993ea0d9a776e9ef2c7b5a03d8eb01b6b1f",
  },
];
const predator2018Path = "dlc/the-predator-2018/web/game.js";
const insertionMarker = "/* archive-film-candidates-20261205 */";

test("the five published portrait records retain their values and order without duplicating Ursa or Harrigan", () => {
  assert.equal(digest(JSON.stringify(FILM_STATIC_PORTRAITS_20261204)), "642961919b7ba71a92eb42021640e0efd48db9e37ad7459d2941fe792d2bad19");
  assert.deepEqual(FILM_STATIC_PORTRAITS_20261204.map(portrait => portrait.id), ["city-hunter", "oni", "warlord"]);
  assert.deepEqual(FILM_READER_PORTRAITS.slice(0, 5), [...FILM_STATIC_PORTRAITS_20261204, KOK_URSA_READER_PORTRAIT_20261205, PREDATOR2_HARRIGAN_READER_PORTRAIT_20261205]);
  assert.equal(digest(JSON.stringify(FILM_READER_PORTRAITS.slice(0, 5))), "4c8c51dfa215ebb8c71c437d3711b26f6749f384d477c7dc9368e0f09fc71eef");
  assert.deepEqual(FILM_READER_PORTRAITS.map(portrait => portrait.id), ["city-hunter", "oni", "warlord", "ursa", "harrigan", "fugitive-candidate-20261205"]);
});

test("the new Fugitive consultation reuses its current manifest identity, exact PNG and published provenance", async () => {
  assert.equal(FILM_STATIC_CANDIDATES_20261205.length, 1);
  for (const expected of sources) {
    const catalogue = await readJson(expected.manifest), source = catalogue.assets[0];
    assert.equal(catalogue.assets.length, 1);
    const portrait = FILM_STATIC_CANDIDATES_20261205.find(item => item.id === expected.id);
    assert(portrait); assert.equal(portrait.packId, expected.packId);
    assert.equal(portrait.sourceIdentityId, source.identityId);
    assert.equal(portrait.src, source.src); assert.equal(portrait.label, source.label);
    assert.equal(portrait.description, source.sourceNote);
    assert.deepEqual(portrait.limits, source.sourceLimits);
    assert.deepEqual(portrait.sourceReferences, source.sourceReferences);
    const bytes = await readFile("public" + portrait.src);
    assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(digest(bytes), expected.sha256);
    assert.equal(portrait.sha256, expected.sha256); assert.equal(source.sha256, expected.sha256);
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [source.width, source.height]);
    assert.deepEqual([portrait.width, portrait.height], [source.width, source.height]);
    assert.equal(portrait.provenanceUrl, `https://github.com/darknigthmare/yautja-la-longue-chasse/blob/${expected.commit}/${source.provenancePath}`);
    assert.equal(portrait.provenanceCommit, expected.commit);
    assert.equal(portrait.reviewUrl, `https://github.com/darknigthmare/yautja-la-longue-chasse/blob/${expected.commit}/${source.qaPath}`);
    assert.equal(portrait.sourceManifestUrl, `https://github.com/darknigthmare/yautja-la-longue-chasse/blob/${expected.commit}/${expected.manifest}`);
    assert.equal(portrait.sourceStatus, "generated-reconstruction-candidate");
    assert.match(portrait.statusLabel, /générée.*candidat statique non validé/);
    for (const flag of ["humanArtValidated", "canonCertified", "animationReady", "rigReady", "gameplayIntegrated"]) assert.equal(portrait[flag], false);
    assert.equal(Object.hasOwn(portrait, "validated"), false);
  }
});

test("the 2018 adapter inserts only a DOM consultation in its newly attached native Codex box", async () => {
  const native = await readFile(predator2018Path, "utf8"), adapted = adaptFilmVisuals(native, "the-predator-2018");
  const end = "app.append(box);$('#back').onclick=()=>{box.remove();state.screen='menu'}}";
  const originalIndex = native.indexOf(end, native.indexOf("function showCodex(){")) + "app.append(box);".length;
  assert(originalIndex > 0);
  const suffix = native.slice(originalIndex);
  assert(adapted.startsWith(native.slice(0, originalIndex)));
  assert(adapted.endsWith(suffix));
  const insertion = adapted.slice(originalIndex, adapted.length - suffix.length);
  assert(insertion.startsWith(insertionMarker));
  assert.equal(adapted.split(insertionMarker).length, 2);
  assert.equal(adapted.split("function showCodex(){").length, 2);
  new Script(adapted, { filename: "prepared-the-predator-2018-game.js" });
  const lookups = [];
  const context = createContext({
    box: { querySelector(selector) { lookups.push(selector); return null; } },
    state: Object.freeze({ hp: 100, campaign: "unchanged", screen: "codex" }),
  });
  new Script('"use strict";' + insertion).runInContext(context);
  assert.deepEqual(lookups, [".panel"], "Use the new Codex panel, not the underlying menu panel");
  assert.deepEqual(JSON.parse(JSON.stringify(context.state)), { hp: 100, campaign: "unchanged", screen: "codex" });
});

test("the 2018 adapter rejects changed or duplicate native insertion points", async () => {
  const native = await readFile(predator2018Path, "utf8");
  for (const changed of [
    native.replace("function showCodex(){", "function showCodexRenamed(){"),
    native.replace("const D=window.TP_DATA;", "const D=window.OTHER_DATA;"),
    native.replace("app.append(box);$('#back').onclick=()=>{box.remove();state.screen='menu'}}", "app.append(box);}"),
    native + "\nfunction showCodex(){}",
    adaptFilmVisuals(native, "the-predator-2018"),
  ]) assert.throws(() => adaptFilmVisuals(changed, "the-predator-2018"), /codex insertion point changed/);
  assert.equal(adaptFilmVisuals("window.TP_DATA={};", "the-predator-2018"), "window.TP_DATA={};");
});

test("prepared readers receive only their own candidates without copying portraits or altering native sources", async () => {
  const catalogue = await readJson("app/game/data/archiveDlcCatalogue.json");
  for (const id of ["predator-2-1990", "killer-of-killers", "the-predator-2018"]) {
    const pack = catalogue.find(item => item.id === id);
    const nativeGame = id === "the-predator-2018" ? predator2018Path : id === "killer-of-killers"
      ? pack.sourceRoot + "/src/game-v050.js" : pack.sourceRoot + "/" + pack.entry;
    const before = await readFile(nativeGame), files = await buildArchiveDlcFiles(pack);
    const scripts = [...files].filter(([name]) => name.endsWith(".js")).map(([, bytes]) => String(bytes)).join("\n");
    for (const portrait of FILM_READER_PORTRAITS) {
      assert.equal(scripts.includes(portrait.src), portrait.packId === id, `${id}: ${portrait.id}`);
      assert.equal(files.has(portrait.src.slice(1)), false, "Reuse the published public source instead of duplicating it");
    }
    assert.equal(digest(await readFile(nativeGame)), digest(before));
    if (id === "the-predator-2018") {
      assert.equal(scripts.split(insertionMarker).length, 2);
      assert.equal(scripts.includes("upgrade-armored-three-quarter-right-initial.png"), false);
    }
  }
});

test("the shared consultation helper leaves absent or already illustrated panels alone", () => {
  appendFilmStaticPortraits(null, FILM_STATIC_CANDIDATES_20261205);
  const selectors = [];
  appendFilmStaticPortraits({ querySelector(selector) { selectors.push(selector); return {}; } }, FILM_STATIC_CANDIDATES_20261205);
  assert.deepEqual(selectors, ["[data-archive-film-portraits]"]);
});
