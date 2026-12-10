import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { buildAudioManifest, expectedAudioSlots, watchAudioManifest } from "../scripts/build-audio-manifest.mjs";

const slots = [{ category: "sfx", id: "plasma" }, { category: "music", id: "menu" }];
async function fixture(fn) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "yautja-audio-test-"));
  try { await fn(root); } finally { await fs.rm(root, { recursive: true, force: true }); }
}
test("inventory covers every declared effect, biome and music context without requiring audio", async () => {
  const expected = await expectedAudioSlots();
  assert.deepEqual(expected.filter(slot => slot.category === "sfx").map(slot => slot.id).sort(), [
    "ui", "select", "jump", "footstep", "slash", "plasma", "scan", "cloak-on", "cloak-off",
    "pod-arm", "pod-cancel", "pod-detonate", "mask-on", "mask-off", "weapon-switch", "medicomp", "armor-repair",
    "netgun", "snare", "enemy-alert", "objective", "ceremony-rack", "ceremony-cohort-response", "hit", "trophy", "field-work", "field-secure",
    "canopy-grab", "canopy-release", "victory", "defeat",
    "vacuum-step", "vacuum-impact", "vacuum-energy",
    "vacuum-field-warning", "vacuum-field-active", "vacuum-field-clear",
    "mask-flash", "yautja-click", "yautja-growl", "yautja-roar", "yautja-pain", "yautja-breath",
    ...["click", "growl", "roar", "pain", "breath"].flatMap(cue => ["01", "02", "03"].map(take => `yautja-${cue}-${take}`)),
    "mimicry-congo-releve", "mimicry-congo-pirogue", "mimicry-congo-guetteur",
  ].sort(), "the declared optional slots retain every native effect, including pod, field, canopy and vacuum events");
  assert.equal(expected.filter(slot => slot.category === "ambience").length, 11);
  assert.equal(expected.filter(slot => slot.category === "music").length, 9);
  await fixture(async root => {
    const result = await buildAudioManifest({ root: path.join(root, "absent"), slots, write: false });
    assert.equal(result.manifest.entries.length, 2);
    assert.ok(result.manifest.entries.every(entry => !entry.sources.length));
  });
});
test("a real file wins over the missing marker, empty audio is excluded and URL names are escaped", async () => fixture(async root => {
  const folder = path.join(root, "sfx/plasma"); await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, "missing.txt"), "not an audio gate");
  await fs.writeFile(path.join(folder, "vide.wav"), "");
  await fs.writeFile(path.join(folder, "tir chargé.mp3"), "test bytes, not a production recording");
  const result = await buildAudioManifest({ root, slots });
  const effect = result.manifest.entries[0];
  assert.equal(effect.sources.length, 1); assert.match(effect.sources[0].url, /^\/audio\/sfx\/plasma\/tir%20charg%C3%A9\.mp3\?v=[a-f0-9]+$/);
  assert.equal(result.ignored[0].reason, "empty-file");
  assert.equal((await fs.readFile(path.join(folder, "missing.txt"), "utf8")), "not an audio gate");
}));
test("format ordering, deterministic output and content fingerprints survive adds, replacement and removal", async () => fixture(async root => {
  const folder = path.join(root, "sfx/plasma"); await fs.mkdir(folder, { recursive: true });
  for (const name of ["b.wav", "z.mp3", "a.mp3", "c.ogg"]) await fs.writeFile(path.join(folder, name), name);
  const first = await buildAudioManifest({ root, slots });
  const second = await buildAudioManifest({ root, slots }); assert.equal(second.changed, false);
  assert.equal(first.manifest.version, second.manifest.version);
  assert.deepEqual(first.manifest.entries[0].sources.map(source => source.mime), ["audio/ogg", "audio/mpeg", "audio/mpeg", "audio/wav"]);
  await fs.writeFile(path.join(folder, "a.mp3"), "changed bytes");
  const changed = await buildAudioManifest({ root, slots }); assert.notEqual(changed.manifest.version, first.manifest.version);
  await fs.unlink(path.join(folder, "a.mp3"));
  assert.equal((await buildAudioManifest({ root, slots })).manifest.entries[0].sources.length, 3);
}));
test("a configurable local public prefix is supported and unsafe prefixes are rejected", async () => fixture(async root => {
  await fs.mkdir(path.join(root, "music/menu"), { recursive: true }); await fs.writeFile(path.join(root, "music/menu/score.m4a"), "fixture");
  const result = await buildAudioManifest({ root, slots, publicBase: "/assets/sound" });
  assert.match(result.manifest.entries[1].sources[0].url, /^\/assets\/sound\//);
  await assert.rejects(buildAudioManifest({ root, slots, publicBase: "//example.com" }));
}));
test("development watcher updates added and deleted audio without rewriting its own manifest forever", async () => fixture(async root => {
  await fs.mkdir(path.join(root, "sfx/plasma"), { recursive: true });
  const close = await watchAudioManifest({ root, slots });
  const read = async () => JSON.parse(await fs.readFile(path.join(root, "manifest.json"), "utf8"));
  const until = async predicate => { for (let i = 0; i < 30; i++) { if (await predicate()) return; await new Promise(resolve => setTimeout(resolve, 50)); } assert.fail("watcher did not converge"); };
  try {
    await fs.writeFile(path.join(root, "sfx/plasma/new.wav"), "fixture");
    await until(async () => (await read()).entries[0].sources.length === 1);
    await fs.unlink(path.join(root, "sfx/plasma/new.wav"));
    await until(async () => (await read()).entries[0].sources.length === 0);
    const stat = await fs.stat(path.join(root, "manifest.json")); await new Promise(resolve => setTimeout(resolve, 400));
    assert.equal((await fs.stat(path.join(root, "manifest.json"))).mtimeMs, stat.mtimeMs);
  } finally { close(); }
}));


test("atomic manifest publication preserves a complete snapshot during a paused partial write", async () => fixture(async root => {
  const folder = path.join(root, "sfx/plasma"); await fs.mkdir(folder, { recursive: true });
  const first = await buildAudioManifest({ root, slots });
  const output = path.join(root, "manifest.json");
  const previous = await fs.readFile(output, "utf8");
  await fs.writeFile(path.join(folder, "new.wav"), "fixture");

  const originalWrite = fs.writeFile;
  let partialWritten, releaseWrite;
  const partial = new Promise(resolve => { partialWritten = resolve; });
  const release = new Promise(resolve => { releaseWrite = resolve; });
  let intercepted = false, writeTarget = null;
  fs.writeFile = async (file, text, options) => {
    if (intercepted || path.dirname(String(file)) !== root) return originalWrite(file, text, options);
    intercepted = true; writeTarget = String(file);
    assert.equal(typeof text, "string");
    const split = Math.floor(text.length / 2);
    await originalWrite(file, text.slice(0, split), options);
    partialWritten();
    await release;
    await fs.appendFile(file, text.slice(split));
  };
  const publishing = buildAudioManifest({ root, slots });
  let published;
  try {
    await Promise.race([
      partial,
      publishing.then(() => { throw new Error("Publication completed without reaching the partial-write barrier"); }),
    ]);
    const during = await fs.readFile(output, "utf8");
    assert.deepEqual(JSON.parse(during), first.manifest, "a reader must never observe a partial next version");
    assert.equal(during, previous, "the published bytes remain unchanged before publication");
  } finally {
    releaseWrite();
    fs.writeFile = originalWrite;
    published = await publishing;
  }
  assert.equal(published.changed, true);
  const after = await fs.readFile(output, "utf8");
  assert.deepEqual(JSON.parse(after), published.manifest);
  assert.equal(after, JSON.stringify(published.manifest, null, 2) + "\n");
  assert.equal(published.manifest.entries[0].sources.length, 1);
  assert.notEqual(after, previous);
  assert.equal(path.dirname(writeTarget), root);
  assert.match(path.basename(writeTarget), /\.tmp$/);
  assert.notEqual(writeTarget, output);
  assert.equal((await fs.readdir(root)).some(name => name.endsWith(".tmp")), false);
}));

test("atomic manifest publication keeps the old file and removes temporary bytes when rename fails", async () => fixture(async root => {
  const folder = path.join(root, "sfx/plasma"); await fs.mkdir(folder, { recursive: true });
  await buildAudioManifest({ root, slots });
  const output = path.join(root, "manifest.json");
  const previous = await fs.readFile(output, "utf8");
  const previousStat = await fs.stat(output);
  await fs.writeFile(path.join(folder, "new.wav"), "fixture");
  const previousEntries = (await fs.readdir(root)).sort();
  const originalRename = fs.rename;
  const denied = Object.assign(new Error("publication refused by the controlled filesystem boundary"), { code: "EACCES" });
  let attempts = 0;
  fs.rename = async (from, to) => {
    if (String(to) !== output) return originalRename(from, to);
    attempts++;
    assert.equal(path.dirname(String(from)), root);
    assert.match(path.basename(String(from)), /\.tmp$/);
    throw denied;
  };
  try {
    await assert.rejects(buildAudioManifest({ root, slots }), error => error === denied);
  } finally {
    fs.rename = originalRename;
  }
  assert.equal(attempts, 1);
  assert.equal(await fs.readFile(output, "utf8"), previous);
  assert.equal((await fs.stat(output)).mtimeMs, previousStat.mtimeMs);
  assert.deepEqual((await fs.readdir(root)).sort(), previousEntries, "failed publication must leave no temporary file");
}));
