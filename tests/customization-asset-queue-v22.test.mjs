import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const audit = qa.load("app/game/systems/customizationAssetQueueV22.ts");
const companions = qa.load("app/game/systems/knownYoungBloodCompanionsV1.ts");
const sourceArt = qa.load("app/game/systems/knownYoungBloodModularArtV1.ts");

test("V22 builds a reproducible eight-domain queue with unique production identities", () => {
  const first = audit.customizationAssetQueueV22();
  const next = audit.customizationAssetQueueV22();
  const summary = audit.customizationArtQueueSummaryV22(first);
  assert.ok(first.length > 2000, "source-derived tasks must be granular, not a few generic cards");
  assert.deepEqual(next, first, "inventory must not depend on save/load or current time");
  assert.equal(new Set(first.map(item => item.id)).size, first.length);
  assert.equal(summary.tickets, first.length);
  assert.equal(summary.owners, new Set(first.map(item => item.kind + ":" + item.ownerId)).size);
  assert.deepEqual(Object.keys(summary.byKind).sort(), [
    "acolyte", "clan-ship", "companion", "hound", "house",
    "mount", "personal-ship", "vehicle",
  ].sort());
  assert.ok(Object.values(summary.byKind).every(count => count > 0));
  assert.equal(summary.certified1to1, 0,
    "planning records must never be treated as certified art");
  assert.ok(first.every(item => item.certified1to1 === false &&
    ["P0","P1","P2"].includes(item.priority) &&
    ["source-review","sprite-production","technical-review"].includes(item.status)));
});

test("V22 preserves each famous hunter, heirs, 6 rig morphologies, all required views and distinct maskless look", () => {
  const all = audit.customizationAssetQueueV22();
  for (const id of ["phg-exalted-guest", "avp-dark-guest", "avpr-wolf-pre2004",
    "pred-jungle-pre1987", "pred-jungle-memory", "avp-scar-memory",
    "pred-berserker-memory"]) {
    const jobs = all.filter(item => item.ownerId === id);
    assert.ok(jobs.length > 40, id);
    for (const view of audit.CUSTOMIZATION_VIEWS_V22)
      assert.ok(jobs.some(item => item.view === view && item.stage === "piece"), id + ":" + view);
    for (const morph of audit.CUSTOMIZATION_MORPHS_V22)
      assert.ok(jobs.some(item => item.view === morph && item.stage === "rig"), id + ":" + morph);
    assert.ok(jobs.some(item => item.stage === "animation"), id);
    assert.ok(jobs.every(item => item.kind === "companion"), id);
  }
  assert.ok(!all.some(item => item.ownerId === "avp-scar-memory" && item.task.includes("transfer-owned")));
});

test("V22 tracks every existing original successor without borrowing a historical actor's identity or art certification", () => {
  const all = audit.customizationAssetQueueV22();
  const originals = companions.KNOWN_YOUNG_BLOOD_COMPANIONS_V1.filter(actor => actor.sourceStatus.startsWith("original-memorial"));
  assert.ok(originals.length >= 5);
  for (const actor of originals) {
    const jobs = all.filter(job => job.ownerId === actor.id);
    assert.ok(jobs.some(job => job.stage === "identity" && job.status === "source-review"), actor.id);
    assert.ok(jobs.every(job => job.ownerName === actor.name && job.kind === "companion"));
    assert.ok(jobs.every(job => job.source.startsWith("Original memorial character /")));
    assert.ok(jobs.every(job => job.sourceAsset === null && job.certified1to1 === false));
    const ownBlueprint = sourceArt.KNOWN_HUNTER_MODULAR_ART_V1.find(pack => pack.actorId === actor.id);
    for (const part of ownBlueprint?.parts ?? [])
      assert.ok(jobs.some(job => job.task.startsWith("Separate part: " + part.id + " /")), "an existing original blueprint must retain its own parts");
    for (const view of audit.CUSTOMIZATION_VIEWS_V22)
      assert.ok(jobs.some(job => job.stage === "piece" && job.view === view), actor.id + ":" + view);
  }
});

test("V22 original cadets and uncommon companions are distinct without spawning new NPCs", () => {
  const all = audit.customizationAssetQueueV22();
  const cadets = all.filter(item => item.kind === "acolyte");
  assert.deepEqual([...new Set(cadets.map(item => item.ownerId))].sort(),
    ["cadet-cendre", "cadet-sable"]);
  assert.ok(cadets.some(item => item.task.includes("mandible-left")));
  assert.ok(cadets.some(item => item.view === "back" && item.task.includes("Action")));
  assert.ok(all.some(item => item.ownerId === "serpent-vanguard"));
  assert.ok(all.some(item => item.ownerId === "cinder-warden"));
});

test("V22 accounts for real hound, mount, chassis, ship and house catalogs without granting ownership", () => {
  const all = audit.customizationAssetQueueV22();
  for (const category of ["hound","mount","vehicle","personal-ship","clan-ship","house"])
    assert.ok(all.some(item => item.kind === category), category);
  assert.ok(all.some(item => item.kind === "hound" && item.task.includes("harness")));
  assert.ok(all.some(item => item.kind === "mount" && item.task.includes("saddle")));
  assert.ok(all.some(item => item.kind === "vehicle" && item.task.includes("cooling")));
  assert.ok(all.some(item => item.kind === "personal-ship" && item.task.includes("airlock")));
  assert.ok(all.some(item => item.kind === "clan-ship" && item.stage === "integration"));
  assert.ok(all.some(item => item.kind === "house" && item.stage === "integration"));
  assert.ok(!all.some(item => item.status === "certified"));
});

test("V22 filters correctly and integrates an actual interactive Dev viewer with full CSV export", () => {
  const all = audit.customizationAssetQueueV22();
  const shortlist = audit.findCustomizationAssetTasksV22(all, {
    kind:"acolyte", stage:"piece", query:"mandible-left",
  });
  assert.equal(shortlist.length, 2 * audit.CUSTOMIZATION_VIEWS_V22.length);
  assert.ok(shortlist.every(item => item.kind === "acolyte" &&
    item.stage === "piece" && item.task.includes("mandible-left")));
  assert.equal(audit.findCustomizationAssetTasksV22(all, {query:"nonexistent-zzzz"}).length, 0);

  const page = readFileSync(new URL("../app/dev/lore-inventory.tsx", import.meta.url), "utf8");
  const board = readFileSync(new URL("../app/dev/customization-production-v22.tsx", import.meta.url), "utf8");
  assert.match(page, /CustomizationProductionBoardV22/);
  assert.match(board, /data-dev-customization-art-queue-v22/);
  assert.match(board, /data-asset-export-csv-v22/);
  assert.match(board, /filtered\.slice\(0, 120\)/);
  assert.match(board, /customizationArtQueueCsvV22\(filtered\)/);
  assert.doesNotMatch(board, /1:1 certifié.*oui/i);
});
