import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

// Exercise the same campaign import, write, reconciliation and reload entry points as the client.
const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({
  stdin: {
    contents: 'export * from "./app/game/save.ts"; export * from "./app/game/systems/lastLooks.ts";',
    resolveDir: root,
  },
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent",
});
const {
  advanceLook, defaultSave, endingIndex, exportSave, importSaveWithStatus,
  loadSaveWithStatus, lookDecision, parseSaveImport, reconcileSaveWrite, writeSaveWithStatus,
} = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);
const quests = JSON.parse(await readFile(new URL("../app/game/data/lastLooks.json", import.meta.url), "utf8"));
const first = quests.find(quest => quest.id === "regard-01");
const last = quests.find(quest => quest.id === "regard-40");
const key = "last-looks-campaign";
const owner = "2026-12-02T10:00:00.000Z";

function tab(bytes = new Map()) {
  return {
    bytes,
    getItem: name => bytes.get(name) ?? null,
    setItem: (name, value) => bytes.set(name, value),
    removeItem: name => bytes.delete(name),
  };
}

function applyAction(storage, current, change) {
  const lastLooks = advanceLook(current.lastLooks, change);
  assert.ok(lastLooks, JSON.stringify(change));
  const written = writeSaveWithStatus({ ...current, lastLooks }, storage, key);
  assert.equal(written.persisted, true, written.failure);
  return written.save;
}

function reachVerdict(storage, current, quest) {
  for (const to of ["held", "first-frame", "second-frame", "third-frame", "lead"]) {
    current = applyAction(storage, current, { id: quest.id, from: current.lastLooks?.records[quest.id], to });
  }
  for (const [i, phase] of ["lead", "trail", "proof"].entries()) {
    const { correct } = quest.steps[i];
    assert.equal(lookDecision(quest, phase, (correct + 1) % 3), null);
    current = applyAction(storage, current, lookDecision(quest, phase, correct));
  }
  assert.equal(current.lastLooks.records[quest.id], "verdict");
  return current;
}

test("une ancienne campagne conserve son propriétaire, son honneur et ses enquêtes encore inconnues", () => {
  const legacy = { ...defaultSave(owner), version: 1 };
  legacy.profile.hunterName = "Vieille Griffe";
  legacy.profile.honor = 82;
  delete legacy.lastLooks;
  const raw = JSON.stringify(legacy);
  const storage = tab(new Map([[key, raw]]));
  const loaded = loadSaveWithStatus(storage, key);
  assert.equal(loaded.loaded, true, loaded.failure);
  assert.equal(loaded.save.createdAt, owner);
  assert.equal(loaded.save.profile.honor, 82);
  assert.equal(Object.hasOwn(loaded.save, "lastLooks"), false);
  assert.equal(storage.getItem(key), raw);
  const imported = parseSaveImport(exportSave(loaded.save)).save;
  assert.equal(imported.profile.hunterName, "Vieille Griffe");
  assert.equal(Object.hasOwn(imported, "lastLooks"), false);
  const started = applyAction(storage, loaded.save, { id: first.id, to: "held" });
  assert.deepEqual(started.lastLooks.records, { [first.id]: "held" });
  assert.deepEqual(started.profile, loaded.save.profile);
});

test("les deux verdicts d'enquêtes distinctes survivent à l'export, à l'import et au redémarrage", () => {
  const storage = tab();
  let current = defaultSave(owner);
  const inventory = structuredClone(current.inventory);
  for (const [quest, choice] of [[first, 1], [last, 0]]) {
    current = reachVerdict(storage, current, quest);
    const to = choice === 0 ? "first-ending" : "second-ending";
    current = applyAction(storage, current, { id: quest.id, from: "verdict", to });
    assert.equal(endingIndex(current.lastLooks.records[quest.id]), choice);
    assert.equal(advanceLook(current.lastLooks, { id: quest.id, from: to, to: "held" }), null);
  }
  const destination = tab();
  const imported = importSaveWithStatus(exportSave(current), destination, key);
  assert.equal(imported.persisted, true, imported.failure);
  const loaded = loadSaveWithStatus(destination, key);
  assert.equal(loaded.loaded, true, loaded.failure);
  assert.equal(loaded.save.createdAt, owner);
  assert.deepEqual(loaded.save.lastLooks.records, { [first.id]: "second-ending", [last.id]: "first-ending" });
  assert.deepEqual(loaded.save.inventory, inventory);
  assert.equal(loaded.save.profile.honor, current.profile.honor);
});

test("un second onglet ne peut ni remplacer un verdict confirmé ni faire disparaître la première enquête", () => {
  const active = tab();
  const waiting = reachVerdict(active, defaultSave(owner), first);
  const other = tab(active.bytes);
  const stale = loadSaveWithStatus(other, key).save;
  const winner = applyAction(active, waiting, { id: first.id, from: "verdict", to: "second-ending" });
  const alternate = advanceLook(stale.lastLooks, { id: first.id, from: "verdict", to: "first-ending" });
  assert.ok(alternate);
  const before = [...active.bytes];
  assert.equal(writeSaveWithStatus({ ...stale, lastLooks: alternate }, other, key).failure, "save-conflict");
  const refreshed = loadSaveWithStatus(other, key).save;
  assert.deepEqual(refreshed.lastLooks, winner.lastLooks);
  for (const wrong of [alternate, { version: 1, records: { [last.id]: "held" } }]) {
    assert.equal(writeSaveWithStatus({ ...refreshed, lastLooks: wrong }, other, key).failure, "save-conflict");
  }
  assert.deepEqual([...active.bytes], before);
  const next = applyAction(other, refreshed, { id: last.id, to: "held" });
  assert.deepEqual(next.lastLooks.records, { [first.id]: "second-ending", [last.id]: "held" });
});

test("une erreur d'écriture conserve le plan relisible et le même geste peut être repris", () => {
  const storage = tab();
  const held = applyAction(storage, defaultSave(owner), { id: first.id, to: "held" });
  const change = { id: first.id, from: "held", to: "first-frame" };
  const requested = { ...held, lastLooks: advanceLook(held.lastLooks, change) };
  const before = [...storage.bytes];
  const normalWrite = storage.setItem;
  storage.setItem = () => { throw new Error("Stockage plein"); };
  const failed = writeSaveWithStatus(requested, storage, key);
  assert.equal(failed.persisted, false);
  assert.equal(failed.failure, "write-failed");
  assert.deepEqual([...storage.bytes], before);
  storage.setItem = normalWrite;
  const durable = loadSaveWithStatus(storage, key).save;
  assert.deepEqual(durable.lastLooks, held.lastLooks);
  assert.equal(applyAction(storage, durable, change).lastLooks.records[first.id], "first-frame");
});

test("une relecture interrompue se réconcilie sans rejouer le verdict", () => {
  const storage = tab();
  const waiting = reachVerdict(storage, defaultSave(owner), first);
  const lastLooks = advanceLook(waiting.lastLooks, { id: first.id, from: "verdict", to: "first-ending" });
  const get = storage.getItem;
  const set = storage.setItem;
  let primaryWritten = false;
  storage.setItem = (name, value) => { set(name, value); if (name === key) primaryWritten = true; };
  storage.getItem = name => {
    if (name === key && primaryWritten) { primaryWritten = false; throw Error("Relecture suspendue"); }
    return get(name);
  };
  const uncertain = writeSaveWithStatus({ ...waiting, lastLooks }, storage, key);
  assert.equal(uncertain.persisted, false);
  assert.equal(uncertain.failure, "write-failed");
  const bytes = [...storage.bytes];
  const recovered = reconcileSaveWrite(uncertain, owner, storage, key);
  assert.equal(recovered.status, "confirmed", recovered.failure);
  assert.deepEqual(recovered.save.lastLooks, lastLooks);
  assert.deepEqual([...storage.bytes], bytes);
  assert.equal(advanceLook(recovered.save.lastLooks, { id: first.id, from: "verdict", to: "first-ending" }), null);
});

test("un journal illisible ou plus récent ne remplace jamais la campagne à l'import", () => {
  const storage = tab();
  const active = applyAction(storage, defaultSave(owner), { id: first.id, to: "held" });
  const before = [...storage.bytes];
  for (const [invalid, failure] of [
    [{ version: 2, records: {} }, "future-version"],
    [{ version: 1, records: { "regard-41": "held" } }, "invalid-save"],
    [{ version: 1, records: { [first.id]: "unknown" } }, "invalid-save"],
    [{ version: 1, records: [] }, "invalid-save"],
  ]) {
    const result = importSaveWithStatus(JSON.stringify({ ...active, lastLooks: invalid }), storage, key);
    assert.equal(result.persisted, false);
    assert.equal(result.failure, failure);
    assert.deepEqual([...storage.bytes], before);
  }
});

test("la chronique garde l’édition de chaque rencontre au retour, à l’import et entre deux onglets", () => {
  const old = { ...defaultSave(owner), lastLooks: { version: 1, records: { "regard-11": "trail", "regard-36": "second-ending" } } };
  const storage = tab();
  const imported = importSaveWithStatus(exportSave(old), storage, key);
  assert.equal(imported.persisted, true);
  const resumed = applyAction(storage, imported.save, { id: "regard-11", from: "trail", to: "proof" });
  const started = applyAction(storage, resumed, { id: "regard-12", to: "held" });
  const later = applyAction(storage, started, { id: "regard-12", from: "held", to: "first-frame" });
  const saved = loadSaveWithStatus(storage, key).save;
  assert.deepEqual(saved.lastLooks, later.lastLooks);
  assert.deepEqual(parseSaveImport(exportSave(saved)).save.lastLooks.editions, { "regard-12": 2 });
  for (const editions of [undefined, { "regard-11": 2, "regard-12": 2 }]) {
    const forged = { ...saved, lastLooks: { version: 1, records: saved.lastLooks.records, ...(editions && { editions }) } };
    assert.equal(writeSaveWithStatus(forged, storage, key).failure, "save-conflict");
  }
  for (const editions of [{ "regard-12": 3 }, { "regard-10": 2 }, { "regard-33": 2 }]) {
    const forged = { ...saved, lastLooks: { ...saved.lastLooks, editions } };
    assert.equal(parseSaveImport(JSON.stringify(forged)).failure, "invalid-save");
  }
  assert.deepEqual(loadSaveWithStatus(storage, key).save.lastLooks, saved.lastLooks);
});
